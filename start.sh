#!/bin/bash

echo ""
echo " ╔══════════════════════════════════╗"
echo " ║   ⚡ FitForge Workout Tracker    ║"
echo " ║   Iniciando servidor local...    ║"
echo " ╚══════════════════════════════════╝"
echo ""

PORT=8080
DIR="$(cd "$(dirname "$0")" && pwd)"
URL="http://localhost:$PORT"

open_browser() {
  if command -v xdg-open &>/dev/null; then
    xdg-open "$URL" &
  elif command -v open &>/dev/null; then
    open "$URL" &
  fi
}

cd "$DIR"

if command -v python3 &>/dev/null; then
  echo " [OK] Python3 encontrado"
  echo " [INFO] Servidor en $URL"
  echo " [INFO] Presiona Ctrl+C para detener"
  echo ""
  sleep 1 && open_browser &
  python3 -m http.server $PORT
elif command -v python &>/dev/null; then
  echo " [OK] Python encontrado"
  echo " [INFO] Servidor en $URL"
  sleep 1 && open_browser &
  python -m http.server $PORT
elif command -v npx &>/dev/null; then
  echo " [OK] Node.js encontrado"
  echo " [INFO] Servidor en $URL"
  sleep 1 && open_browser &
  npx serve -l $PORT .
else
  echo " [ERROR] No se encontró Python ni Node.js"
  echo " Instala Python: https://python.org"
  exit 1
fi
