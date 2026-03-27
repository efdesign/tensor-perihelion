@echo off
echo Stopping Tensor Perihelion Server running on port 8000...
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":8000"') do (
    if not "%%a"=="0" (
        echo Killing PID %%a
        taskkill /F /PID %%a
    )
)
echo Server stopped.
pause
