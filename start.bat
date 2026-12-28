@echo off
setlocal
cd /d "%~dp0"
start "" http://localhost:5174/
node tools/serve.mjs

