#!/usr/bin/env bash
# Start the app with Docker Compose on a free host port.
set -e

PORT="${APP_PORT:-8080}"

is_busy() {
  python3 - "$1" <<'PY'
import socket, sys
s = socket.socket()
s.settimeout(0.2)
sys.exit(0 if s.connect_ex(("127.0.0.1", int(sys.argv[1]))) == 0 else 1)
PY
}

while is_busy "$PORT"; do
  echo "Port $PORT is busy, trying $((PORT + 1))..."
  PORT=$((PORT + 1))
done

echo "Starting Glow Beauty on http://localhost:$PORT (admin: http://localhost:$PORT/admin)"
APP_PORT="$PORT" docker compose up --build
