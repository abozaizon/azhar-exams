#!/usr/bin/env bash
set -e
PORT="${PORT:-8000}"
echo "Starting Azhar Exams Portal on http://localhost:${PORT} ..."
exec python3 -m http.server "${PORT}" --bind 0.0.0.0
