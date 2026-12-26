param(
  [string]$Project = "nav-site"
)

# 轻舟导航 · 一键发布到 Cloudflare Pages
# 用法：在 nav-site 目录打开 PowerShell，执行  .\deploy.ps1
#       或指定项目名： .\deploy.ps1 -Project my-nav

$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

Write-Host "准备发布到 Cloudflare Pages 项目：$Project" -ForegroundColor Cyan
Write-Host "首次执行会打开浏览器要求登录 Cloudflare 并授权。" -ForegroundColor DarkGray

npx wrangler pages deploy . --project-name=$Project

Write-Host ""
Write-Host "完成。如果上方输出了 https://$Project.pages.dev，就是你的线上地址。" -ForegroundColor Green