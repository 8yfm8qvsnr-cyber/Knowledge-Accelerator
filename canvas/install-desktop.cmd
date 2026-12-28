@echo off
setlocal
pushd "%~dp0"
call dsh plugin --profile desktop add "%~dp0Knowledge-Accelerator-0.4.0.tgz"
if errorlevel 1 (echo Install failed.) else (echo Knowledge Accelerator installed. Restart DeepSeek Harness.)
popd
pause
