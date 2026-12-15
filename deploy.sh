#!/usr/bin/env bash
set -e
git add -A
git commit -m "Deploy Azhar Exams Portal 2026/2027 (Primary + Relational DB + PWA)" || true
git push origin main
echo "Deployed to https://abozaizon.github.io/azhar-exams/"
