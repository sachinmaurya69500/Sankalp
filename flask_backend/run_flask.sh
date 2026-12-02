#!/bin/bash
# Startup script for Sankalp 100K Python Flask Backend
set -e

DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
cd "$DIR"

export PORT=8088
export HOST=0.0.0.0
export PUBLIC_DIR="/home/aman-/sankalp_app_source/public"
export UPLOADS_DIR="/home/aman-/sankalp_app_source/uploads"
export DB_PATH="$DIR/sankalp.db"

PYTHON_BIN="/home/aman-/miniconda3/bin/python"
if [ ! -f "$PYTHON_BIN" ]; then
    PYTHON_BIN="python3"
fi

echo "🌿 Starting Sankalp Flask Backend on port $PORT..."
echo "📡 Tailscale: https://anotherearth.taila10c0b.ts.net"
exec "$PYTHON_BIN" app.py
