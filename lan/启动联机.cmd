@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node.exe >nul 2>nul
if errorlevel 1 (
 echo 请先在房主电脑安装 Node.js 20 或以上版本。
 pause
 exit /b 1
)
set JJFM_OPEN=1
node.exe server.cjs
pause
