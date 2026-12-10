@echo off
chcp 65001 >nul
cd /d "%~dp0"

rem 画中漫游 PaintingWander 的一键推送脚本。
rem 双击它，输入这次改了什么，回车，就会自动 add / commit / push 到 GitHub。
rem 推送地址：https://github.com/NemecSoft/PaintingWander.git
rem
rem 前提：本机 git 已缓存 GitHub 凭证（当前环境已缓存，首次推送已成功）。
rem 注意：.workbuddy 和 .codegraph 已在 .gitignore 里排除，不会被推上去。

echo.
echo   画中漫游 PaintingWander —— 推送到 GitHub
echo   https://github.com/NemecSoft/PaintingWander
echo.

where git >nul 2>nul
if errorlevel 1 (
  echo   没找到 git，先装一个再双击本文件。
  pause
  exit /b 1
)

rem 看看这次改了哪些文件
echo   本次改动：
git status --short
echo.

set "MSG="
set /p "MSG=提交说明（直接回车用默认）："
if "%MSG%"=="" set "MSG=更新画中漫游 %date% %time%"

echo.
echo   正在提交...
git add -A
git commit -m "%MSG%"
if errorlevel 1 (
  echo.
  echo   提交失败：可能没有改动，或者 git 报了别的错。
  echo   没有改动也没关系，下面继续尝试推送。
)

echo.
echo   正在推送...
git push origin main
if errorlevel 1 (
  echo.
  echo   推送失败。常见原因：
  echo   1. 本机没网或 GitHub 连不上；
  echo   2. 凭证过期 —— 弹窗里重新登录一次 GitHub 即可；
  echo   3. 远端有别人先推了 —— 先 git pull --rebase origin main 再推。
  pause
  exit /b 1
)

echo.
echo   推送完成。
git log -1 --oneline
echo.
pause
