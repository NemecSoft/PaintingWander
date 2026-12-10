@echo off
rem 画中漫游的一键启动器。双击这个文件就能玩。
rem 它只做一件事：起一个本地静态服务器，然后让浏览器打开首页。
rem
rem 为什么不能直接双击 index.html：这是纯 ES module 的站点，
rem file:// 协议下浏览器会用 CORS 策略拦掉所有 import，白屏 + 控制台报错。
rem
rem 关掉这个黑窗口 = 停止服务。
chcp 65001
cd /d "%~dp0"

rem 已经起过就直接开浏览器
netstat -ano | findstr "127.0.0.1:8076" | findstr "LISTENING" >nul
if %errorlevel%==0 goto open

echo.
echo   画中漫游 PaintingWander  http://127.0.0.1:8076/
echo   玩的时候别关这个窗口，关掉就停了。
echo.

rem 先开浏览器（服务器还没起来，浏览器会自己重试一下）
start "" "http://127.0.0.1:8076/"

node serve.mjs 8076
if %errorlevel%==0 goto :eof

rem 没有 node 就退回 python
echo.
echo   没找到 node，改用 python...
python -m http.server 8076 --bind 127.0.0.1
goto :eof

:open
echo.
echo   服务器已经在跑了，直接开浏览器。
start "" "http://127.0.0.1:8076/"
timeout /t 2 /nobreak >nul
