@echo off
echo ==============================================
echo   Starting Groq AI ChatBot (MERN Stack)
echo ==============================================
echo.
start "Backend Server (Express)" cmd /k "cd backend && npm run dev"
timeout /t 2 /nobreak >nul
start "Frontend App (Vite React)" cmd /k "cd frontend && npm run dev"
echo.
echo Servers are launching:
echo - Backend API: http://localhost:5000
echo - Frontend UI:  http://localhost:3000
echo.
