@echo off
title FitForge — Local Server
color 0A

echo.
echo  ╔══════════════════════════════════╗
echo  ║   ⚡ FitForge Workout Tracker    ║
echo  ║   Iniciando servidor local...    ║
echo  ╚══════════════════════════════════╝
echo.

:: Check if Python is available
python --version >nul 2>&1
if %errorlevel% == 0 (
    echo  [OK] Python encontrado
    goto :start_python
)

python3 --version >nul 2>&1
if %errorlevel% == 0 (
    echo  [OK] Python3 encontrado
    goto :start_python3
)

:: Fallback: try Node.js http-server
npx --version >nul 2>&1
if %errorlevel% == 0 (
    echo  [OK] Node.js encontrado, usando npx serve
    goto :start_node
)

echo  [ERROR] No se encontro Python ni Node.js
echo  Instala Python desde https://python.org o Node.js desde https://nodejs.org
echo.
pause
exit /b 1

:start_python
echo  [INFO] Servidor en http://localhost:8080
echo  [INFO] Presiona Ctrl+C para detener
echo.
start "" "http://localhost:8080"
python -m http.server 8080
goto :end

:start_python3
echo  [INFO] Servidor en http://localhost:8080
echo  [INFO] Presiona Ctrl+C para detener
echo.
start "" "http://localhost:8080"
python3 -m http.server 8080
goto :end

:start_node
echo  [INFO] Servidor en http://localhost:8080
echo  [INFO] Presiona Ctrl+C para detener
echo.
start "" "http://localhost:8080"
npx serve -l 8080 .
goto :end

:end
pause
