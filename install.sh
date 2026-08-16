#!/usr/bin/env bash
# install.sh — 一条命令安装 Resume Skills DSH 插件（macOS / Linux）
#
# 用法：
#   curl -fsSL https://raw.githubusercontent.com/Chasen-Liao/dsh-resume-skills/main/install.sh | bash
#   或： ./install.sh
# 环境变量： PRESET_NAME（默认 resume-skills）、DSH_HOME（默认 ~/.dsh）
#
# 脚本行为：下载本仓库 main 分支 tarball → 解压到 $DSH_HOME/.agent-presets/<name>/
#           → 在目标目录运行 npm install（安装 CLI 运行时依赖 parse5）。

set -euo pipefail

REPO="Chasen-Liao/dsh-resume-skills"
BRANCH="main"
PRESET_NAME="${PRESET_NAME:-resume-skills}"
DSH_HOME="${DSH_HOME:-$HOME/.dsh}"
PRESET_ROOT="$DSH_HOME/.agent-presets"
TARGET="$PRESET_ROOT/$PRESET_NAME"

echo "==> 下载 $REPO (branch: $BRANCH) ..."
TMPDIR_="$(mktemp -d)"
trap 'rm -rf "$TMPDIR_"' EXIT
curl -fsSL "https://github.com/$REPO/archive/refs/heads/$BRANCH.tar.gz" | tar -xz -C "$TMPDIR_"

SRC="$TMPDIR_/$REPO-$BRANCH"
if [ ! -d "$SRC" ]; then
  echo "下载内容为空，请重试。" >&2
  exit 1
fi

if [ -e "$TARGET" ]; then
  echo "目标目录已存在：$TARGET" >&2
  echo "已安装时请先删除旧目录，或设置 PRESET_NAME 使用其他名称。" >&2
  exit 1
fi

mkdir -p "$PRESET_ROOT"
mv "$SRC" "$TARGET"

echo "==> 安装 CLI 运行时依赖 (npm install) ..."
( cd "$TARGET" && npm install --no-audit --no-fund )

echo ""
echo "✔ 安装完成：$TARGET"
echo "  新建（或重开）一个 DSH 会话，在会话选择器中选择「简历技能」预设即可使用。"
