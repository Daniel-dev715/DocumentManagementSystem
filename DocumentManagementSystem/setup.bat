@echo off
REM Setup and Installation Script for Document Management System (Windows)
REM This script automates the complete setup process

echo ==========================================
echo Document Management System Setup
echo ==========================================
echo.

REM Check Node.js
echo Checking Node.js...
for /f "tokens=*" %%i in ('node -v 2^>nul') do set NODE_VERSION=%%i
if "%NODE_VERSION%"=="" (
    echo.
    echo ERROR: Node.js is not installed
    echo Please install Node.js 18+ from https://nodejs.org/
    pause
    exit /b 1
) else (
    echo Node.js %NODE_VERSION% found
)

REM Check npm
echo Checking npm...
for /f "tokens=*" %%i in ('npm -v 2^>nul') do set NPM_VERSION=%%i
if "%NPM_VERSION%"=="" (
    echo ERROR: npm is not installed
    pause
    exit /b 1
) else (
    echo npm %NPM_VERSION% found
)

echo.
echo Installing dependencies...
echo.

REM Install backend dependencies
echo Installing backend dependencies...
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install backend dependencies
    pause
    exit /b 1
)
echo Backend dependencies installed

REM Install frontend dependencies
echo Installing frontend dependencies...
cd frontend
call npm install
if errorlevel 1 (
    echo ERROR: Failed to install frontend dependencies
    cd ..
    pause
    exit /b 1
)
cd ..
echo Frontend dependencies installed

echo.
echo Setting up environment...
echo.

REM Create .env if doesn't exist
if not exist ".env" (
    copy .env.example .env
    echo Created .env file
) else (
    echo .env already exists (skipping)
)

REM Create frontend .env if doesn't exist
if not exist "frontend\.env" (
    copy frontend\.env.example frontend\.env
    echo Created frontend\.env file
) else (
    echo frontend\.env already exists (skipping)
)

echo.
echo ==========================================
echo Setup Complete!
echo ==========================================
echo.
echo Next steps:
echo.
echo Option 1: Run with Docker Compose (Recommended)
echo   docker-compose up
echo.
echo Option 2: Run locally with Node.js
echo   Terminal 1: npm run dev:backend
echo   Terminal 2: npm run dev:frontend
echo.
echo Option 3: Run full stack
echo   npm run dev:all
echo.
echo Run tests:
echo   npm test
echo.
echo For more information, see QUICKSTART.md or DEVELOPMENT.md
echo.
pause
