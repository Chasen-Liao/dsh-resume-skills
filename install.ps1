# install.ps1 — 一条命令安装 Resume Skills DSH 插件
#
# 用法（Windows PowerShell 5.1+ / PowerShell 7）：
#   irm https://raw.githubusercontent.com/Chasen-Liao/dsh-resume-skills/main/install.ps1 | iex
#   或： ./install.ps1
# 可选参数： -PresetName <name>（默认 resume-skills） -Force（覆盖已存在目录）
#
# 脚本行为：下载本仓库 main 分支 zip → 解压到 ~/.dsh/.agent-presets/<PresetName>/
#           → 在目标目录运行 npm install（安装 CLI 运行时依赖 parse5）。

param(
  [string]$PresetName = 'resume-skills',
  [switch]$Force
)

$ErrorActionPreference = 'Stop'

$repo  = 'Chasen-Liao/dsh-resume-skills'
$branch = 'main'
$dshHome = if ($env:DSH_HOME) { $env:DSH_HOME } else { Join-Path $HOME '.dsh' }
$presetRoot = Join-Path $dshHome '.agent-presets'
$target = Join-Path $presetRoot $PresetName

Write-Host "==> 下载 $repo (branch: $branch) ..."
$zip = Join-Path $env:TEMP "dsh-resume-skills-$([guid]::NewGuid().ToString('N')).zip"
$extract = Join-Path $env:TEMP "dsh-resume-skills-$([guid]::NewGuid().ToString('N'))"
try {
  Invoke-WebRequest -Uri "https://github.com/$repo/archive/refs/heads/$branch.zip" -OutFile $zip

  Write-Host '==> 解压 ...'
  Expand-Archive -Path $zip -DestinationPath $extract
  $src = Get-ChildItem -Path $extract -Directory | Select-Object -First 1
  if (-not $src) { throw '下载内容为空，请重试。' }

  if (Test-Path $target) {
    if (-not $Force) {
      throw "目标目录已存在：$target`n已安装时请先删除旧目录，或加 -Force 覆盖。"
    }
    Write-Host "==> 覆盖已有目录 $target ..."
    Remove-Item -Recurse -Force $target
  }

  New-Item -ItemType Directory -Force -Path $presetRoot | Out-Null
  Move-Item -Path $src.FullName -Destination $target

  Write-Host '==> 安装 CLI 运行时依赖 (npm install) ...'
  Push-Location $target
  try {
    npm install --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw "npm install 失败（退出码 $LASTEXITCODE）。" }
  } finally {
    Pop-Location
  }
} finally {
  Remove-Item -Recurse -Force $extract, $zip -ErrorAction SilentlyContinue
}

Write-Host ''
Write-Host "✔ 安装完成：$target"
Write-Host '  新建（或重开）一个 DSH 会话，在会话选择器中选择「简历技能」预设即可使用。'
