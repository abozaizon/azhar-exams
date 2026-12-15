#!/usr/bin/env bash
set -e
PORT="${PORT:-8000}"
if ! pgrep -f "http.server ${PORT}" >/dev/null 2>&1; then
  nohup python3 -m http.server "${PORT}" --bind 0.0.0.0 >/tmp/azhar-http.log 2>&1 &
  echo "✅ Azhar Exams Portal running on http://localhost:${PORT}"
fi
