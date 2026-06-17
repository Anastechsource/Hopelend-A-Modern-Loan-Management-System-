@echo off
echo ===================================================
echo     HopeLend Development Server
echo ===================================================
echo.
echo Starting Backend API...
echo.
echo NOTE: Keep this window OPEN while working on the site.
echo.

:: Check if python is available
where python >nul 2>nul
if %errorlevel% neq 0 (
    echo Error: Python is not installed or not in PATH.
    pause
    exit /b
)

:: Activate virtual environment if it exists (optional but recommended)
if exist venv\Scripts\activate.bat (
    call venv\Scripts\activate.bat
    echo Virtual environment activated.
)

:: Ensure we are in the project directory
cd /d "%~dp0"

:: Run the Flask app
python backend/app.py

:: Pause if it crashes immediately
if %errorlevel% neq 0 (
    echo.
    echo Backend process stopped with error code %errorlevel%.
    pause
)
