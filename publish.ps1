param(
  [string]$Repo = "",
  [string]$Branch = "main"
)

# 轻舟导航 · 把本站推送到 GitHub / GitLab（配合 Cloudflare Pages 的 Git 自动部署）
#
# 首次推送（先在 GitHub 或 GitLab 建一个空仓库，拿到仓库地址）：
#   .\publish.ps1 -Repo https://github.com/<你的用户名>/nav-site.git
#   .\publish.ps1 -Repo https://gitlab.com/<你的用户名>/nav-site.git
#
# 以后更新（origin 已经记住了）：
#   .\publish.ps1
#
# 说明：本机没有把 git 加进 PATH，脚本会自动按顺序查找：
#   1) PATH 里的 git
#   2) %LOCALAPPDATA%\Programs\MinGit\cmd\git.exe（本机已装好的便携版）
#   3) Program Files 下的 Git for Windows

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

function Find-Git {
  $cmd = Get-Command git -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidates = @(
    (Join-Path $env:LOCALAPPDATA "Programs\MinGit\cmd\git.exe"),
    (Join-Path $env:ProgramFiles "Git\cmd\git.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Git\cmd\git.exe")
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c)) { return $c }
  }
  return $null
}

$git = Find-Git
if (-not $git) {
  Write-Host "没有找到 git。请先安装 Git for Windows，或把便携版 MinGit 解压到 $env:LOCALAPPDATA\Programs\MinGit。" -ForegroundColor Red
  exit 1
}

if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot ".git"))) {
  Write-Host "当前目录还不是 Git 仓库。" -ForegroundColor Red
  exit 1
}

# 阶段一：先看工作区有没有未提交的改动，有就自动提交成一个 commit，省得手动 add/commit
$pending = & $git status --porcelain
if ($pending) {
  Write-Host "检测到未提交的改动，自动提交……" -ForegroundColor Yellow
  & $git add -A
  $stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
  & $git commit -m "更新内容 $stamp"
  if ($LASTEXITCODE -ne 0) { Write-Host "提交失败，已中止。" -ForegroundColor Red; exit 1 }
}

# 阶段二：设置或更新远端地址
$hasOrigin = $false
& $git remote get-url origin *> $null
if ($LASTEXITCODE -eq 0) { $hasOrigin = $true }

if ($Repo) {
  # 兼容直接粘贴 https://github.com/xxx/nav-site 或带 .git 后缀的地址
  $url = $Repo.Trim()
  if ($url -notmatch "\.git$" -and $url -match "^https?://") { $url = "$url.git" }
  if ($hasOrigin) {
    & $git remote set-url origin $url
  } else {
    & $git remote add origin $url
  }
  Write-Host "远端 origin -> $url" -ForegroundColor DarkGray
} elseif (-not $hasOrigin) {
  Write-Host "还没有配置远端仓库。首次推送请带上仓库地址：" -ForegroundColor Red
  Write-Host "  .\publish.ps1 -Repo https://github.com/<你的用户名>/nav-site.git" -ForegroundColor Yellow
  Write-Host "  .\publish.ps1 -Repo https://gitlab.com/<你的用户名>/nav-site.git" -ForegroundColor Yellow
  exit 1
}

# 阶段三：推送（第一次会弹出该平台的登录/授权窗口）
Write-Host "正在推送到 origin/$Branch ……" -ForegroundColor Cyan
& $git push -u origin $Branch
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "推送没有成功。常见原因：" -ForegroundColor Red
  Write-Host "  - 仓库还没建：先去 GitHub / GitLab 新建一个空仓库（不要勾选添加 README）"
  Write-Host "  - 地址或账号不对：检查 -Repo 地址、用户名密码 / 访问令牌"
  Write-Host "  - 网络连不上：GitHub 在本机可能不稳定，可换 GitLab，或给 git 配置代理"
  Write-Host "  - 远端已有内容：若是新建的空仓库，可执行 git push -u origin main --force 覆盖"
  exit 1
}

Write-Host ""
Write-Host "推送完成。接下来去 Cloudflare Pages 把仓库连上（只需做一次），之后每次 .\publish.ps1 都会自动触发部署。" -ForegroundColor Green