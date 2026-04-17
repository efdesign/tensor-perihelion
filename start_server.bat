@echo off
echo Starting Tensor Perihelion Server...
.venv\Scripts\python.exe -m uvicorn server:app --host 0.0.0.0 --port 12260
pause
