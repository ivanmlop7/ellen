#!/usr/bin/env bash
# Arranca VoiceStudio (TTS) + Ellen (agent-sdk serve) + front avatar (proxy same-origin).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
AGENT_PORT="${ELLEN_AGENT_PORT:-8765}"
AVATAR_PORT="${AVATAR_PORT:-8788}"
AGENT_URL="http://127.0.0.1:${AGENT_PORT}"
SKIP_VOICE="${ELLEN_SKIP_VOICESTUDIO:-0}"

mkdir -p "$ROOT/.agent-serve"
echo "[ellen] agente → ${AGENT_URL}"
echo "[ellen] avatar → http://127.0.0.1:${AVATAR_PORT}/"

if [[ "$SKIP_VOICE" != "1" ]]; then
  if ! bash "$ROOT/avatar/start-voicestudio.sh"; then
    echo "[ellen] VoiceStudio no arrancó — avatar usará TTS del navegador (fallback)."
  fi
else
  echo "[ellen] ELLEN_SKIP_VOICESTUDIO=1 — sin Docker TTS"
fi

# Free stale listeners on our ports if they are ours (best-effort).
if ss -ltn | grep -q ":${AVATAR_PORT} "; then
  echo "[ellen] puerto avatar ${AVATAR_PORT} ocupado — usa AVATAR_PORT=..."
fi

npx --yes "@grok/agent-sdk@0.7.3" serve \
  --dir "$ROOT" \
  --mode single \
  --dev \
  --port "$AGENT_PORT" \
  --allow-anonymous \
  --allow-anonymous-cursor-account-mcp &
AGENT_PID=$!

cleanup() {
  kill "$AGENT_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

# Esperar a que el agente responda
for _ in $(seq 1 40); do
  if curl -fsS -m 1 "${AGENT_URL}/v1/info" >/dev/null 2>&1; then
    break
  fi
  sleep 0.4
done

export ELLEN_AGENT_URL="$AGENT_URL"
export AVATAR_PORT
exec node "$ROOT/avatar/dev-server.mjs"
