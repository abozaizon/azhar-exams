#!/usr/bin/env bash
set -e
PORT="${PORT:-8000}"
if command -v python3 >/dev/null 2>&1; then
  pgrep -f "http.server ${PORT}" >/dev/null 2>&1 || nohup python3 -m http.server "${PORT}" --bind 0.0.0.0 >/tmp/azhar-http.log 2>&1 &
elif command -v busybox >/dev/null 2>&1; then
  pgrep -f "httpd.*${PORT}" >/dev/null 2>&1 || busybox httpd -p "0.0.0.0:${PORT}" -h .
fi
echo "✅ Azhar Exams Portal ready on port ${PORT}"
