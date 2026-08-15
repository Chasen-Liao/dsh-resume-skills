// Resume Skills 工具插件（自包含模块，仅依赖 Node 内建）。
// 注册 `resume_editor` 模型工具：以 --json --no-open 模式启动随 preset 携带的
// resume-skills CLI（本地 Canvas 编辑器 HTTP 服务），把启动消息解析为
// { url, port, sourcePath } 返回给模型；服务在子进程中长驻，插件卸载时回收。
//
// 注意：本模块位于用户 preset 目录，loader 按相对路径加载，无法向上解析
// node_modules 中的 @deepseek-ai/* 包，因此只使用 node: 内建模块，并手工
// 构造与 defineTool() 输出等价的工具定义对象。

import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const cliEntry = join(here, "..", "cli", "bin", "resume-skills.mjs");

/** 已启动的编辑器子进程，按 sourcePath 去重。 */
const running = new Map();

function killChild(child) {
  try {
    child.kill();
  } catch {
    /* already gone */
  }
}

/** 解析 CLI 的 JSON 启动消息（server_started）。 */
function parseStarted(line) {
  try {
    const message = JSON.parse(line);
    if (message && message.event === "server_started") return message;
  } catch {
    /* 非 JSON 行（日志等），继续等待 */
  }
  return undefined;
}

export const name = "tool-resume-editor";
export const inject = ["tools"];

export function apply(ctx) {
  const tools = ctx.get("tools");
  if (tools === undefined) return;

  ctx.effect(() => () => {
    for (const child of running.values()) killChild(child);
    running.clear();
  });

  tools.register({
    name: "resume_editor",
    description:
      "在本地启动 ResumeSkills Canvas 编辑器，对一份已生成的视觉简历 HTML 做最后的文字与排版微调。以 --json --no-open 模式启动随本 preset 携带的 resume-skills CLI（仅监听 127.0.0.1 的回环 HTTP 服务），返回用户可打开的地址。同一 HTML 已启动时直接返回已有地址。编辑器负责保存（原子写回 HTML 并使关联 manifest 失效）；文字事实修改仍需通过简历工作流确认并重新生成。",
    parameters: {
      type: "object",
      properties: {
        source_path: {
          type: "string",
          description: "要编辑的视觉简历 HTML 的绝对路径（必须带 Resume Skills 编辑协议的内置模板）。",
        },
        manifest_path: {
          type: "string",
          description: "可选：与该 HTML 关联的 *.resume-manifest.json 的绝对路径；省略时按 CLI 默认规则在 HTML 同目录查找。",
        },
        port: {
          type: "number",
          description: "可选：监听端口；省略或 0 时由系统分配随机可用端口。",
        },
      },
      required: ["source_path"],
    },
    output: {
      schema: {
        type: "object",
        properties: {
          url: { type: "string", description: "编辑器访问地址。" },
          port: { type: "number", description: "实际监听端口。" },
          source_path: { type: "string", description: "被编辑的 HTML 路径。" },
          already_running: { type: "boolean", description: "是否为复用已启动的实例。" },
        },
        required: ["url"],
      },
      render(_args, value) {
        return [
          {
            type: "text",
            text: value.already_running
              ? `Resume editor already running at ${value.url}`
              : `Resume editor is running at ${value.url}`,
          },
        ];
      },
    },
    async execute(args) {
      const sourcePath = String(args.source_path);
      const existing = running.get(sourcePath);
      if (existing) {
        return {
          url: existing.url,
          port: existing.port,
          source_path: sourcePath,
          already_running: true,
        };
      }

      const cliArgs = [cliEntry, "editor", sourcePath, "--json", "--no-open"];
      if (args.manifest_path) cliArgs.push("--manifest", String(args.manifest_path));
      if (args.port) cliArgs.push("--port", String(args.port));

      return await new Promise((resolve, reject) => {
        const child = spawn(process.execPath, cliArgs, {
          stdio: ["ignore", "pipe", "pipe"],
        });

        let stdout = "";
        let stderr = "";
        let settled = false;

        const timeout = setTimeout(() => {
          if (settled) return;
          settled = true;
          killChild(child);
          reject(new Error(`resume_editor: 编辑器在 15 秒内未就绪。${stderr ? `\n${stderr}` : ""}`));
        }, 15000);

        const finish = (error, value) => {
          if (settled) return;
          settled = true;
          clearTimeout(timeout);
          if (error) reject(error);
          else resolve(value);
        };

        child.stdout.on("data", (chunk) => {
          stdout += chunk;
          const lines = stdout.split("\n");
          stdout = lines.pop() ?? "";
          for (const line of lines) {
            const started = parseStarted(line);
            if (started) {
              running.set(sourcePath, { child, url: started.url, port: started.port });
              child.on("exit", () => {
                if (running.get(sourcePath)?.child === child) running.delete(sourcePath);
              });
              finish(undefined, {
                url: started.url,
                port: started.port,
                source_path: started.sourcePath ?? sourcePath,
                already_running: false,
              });
              return;
            }
          }
        });

        child.stderr.on("data", (chunk) => {
          stderr += chunk;
        });

        child.on("error", (error) => finish(error));

        child.on("exit", (code) => {
          if (settled) return;
          const detail = stderr.trim() || stdout.trim();
          finish(new Error(`resume_editor: CLI 以退出码 ${code ?? "?"} 结束。${detail ? `\n${detail}` : ""}`));
        });
      });
    },
  });
}
