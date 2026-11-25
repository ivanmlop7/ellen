#!/usr/bin/env bash
# Arranca VoiceStudio (OmniVoice) en Docker — CPU en Lab, loopback :3900.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="${ROOT}/.env.voicestudio"
IMAGE="${VOICESTUDIO_IMAGE:-ghcr.io/debpalash/voicestudio:stable}"
NAME="${VOICESTUDIO_CONTAINER:-omnivoice}"
PORT="${VOICESTUDIO_PORT:-3900}"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "[voicestudio] falta ${ENV_FILE}"
  echo "[voicestudio] genera una clave (una vez) y guárdala ahí:"
  echo "  umask 077"
  echo "  KEY=\$(openssl rand -hex 32)"
  echo "  printf 'OMNIVOICE_API_KEY=%s\\nVOICESTUDIO_URL=http://127.0.0.1:%s\\nVOICESTUDIO_PORT=%s\\n' \"\$KEY\" \"${PORT}\" \"${PORT}\" > \"${ENV_FILE}\""
  exit 1
fi

set -a
# shellcheck disable=SC1090
source "$ENV_FILE"
set +a

if [[ -z "${OMNIVOICE_API_KEY:-}" ]]; then
  echo "[voicestudio] OMNIVOICE_API_KEY vacío en ${ENV_FILE}"
  exit 1
fi

if docker ps --format '{{.Names}}' | grep -qx "$NAME"; then
  echo "[voicestudio] ya corre → http://127.0.0.1:${PORT}/ (container ${NAME})"
  exit 0
fi

if docker ps -a --format '{{.Names}}' | grep -qx "$NAME"; then
  echo "[voicestudio] reiniciando container ${NAME}"
  docker start "$NAME"
else
  echo "[voicestudio] docker run ${IMAGE} → 127.0.0.1:${PORT}"
  # Lab: sin nvidia-smi → CPU. ~2.4 GB pesos en primer uso (volumen omnivoice-data).
  docker run -d --name "$NAME" \
    --restart unless-stopped \
    -p "127.0.0.1:${PORT}:3900" \
    -e OMNIVOICE_API_KEY \
    -e OMNIVOICE_DATA_DIR=/app/omnivoice_data \
    -e OMNIVOICE_ANALYTICS_DISABLED=1 \
    -v omnivoice-data:/app/omnivoice_data \
    "$IMAGE"
fi

echo "[voicestudio] esperando /health…"
READY=0
for _ in $(seq 1 90); do
  if curl -fsS -m 2 "http://127.0.0.1:${PORT}/health" >/dev/null 2>&1; then
    READY=1
    break
  fi
  sleep 2
done

if [[ "$READY" != "1" ]]; then
  echo "[voicestudio] /health aún no responde — sigue con: docker logs -f ${NAME}"
  echo "[voicestudio] primer arranque puede bajar modelos (CPU lento; imagen ~18 GB)."
  exit 0
fi

echo "[voicestudio] listo → http://127.0.0.1:${PORT}/"
echo "[voicestudio] UI pide la API key de ${ENV_FILE} (no la pegues en chat)."

# Aceptar licencias de pesos OmniVoice (CC-BY-NC) si aún no están aceptadas.
# Lab / uso personal no comercial. No deploy hosted.
python3 - <<'PY' || true
import json, os, urllib.request, urllib.error, urllib.parse
base = f"http://127.0.0.1:{os.environ.get('VOICESTUDIO_PORT','3900')}"
key = os.environ["OMNIVOICE_API_KEY"]
repos = ["k2-fsa/OmniVoice", "eustlb/higgs-audio-v2-tokenizer"]

def call(method, path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(
        base + path,
        data=data,
        method=method,
        headers={"Authorization": f"Bearer {key}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

for rid in repos:
    try:
        details = call("GET", "/models/licenses/details/" + urllib.parse.quote(rid, safe=""))
        acc = details.get("acceptance") or {}
        if acc.get("accepted"):
            print(f"[voicestudio] licencia ya aceptada: {rid}")
            continue
        fp = acc.get("fingerprint")
        if not fp:
            print(f"[voicestudio] sin fingerprint para {rid}")
            continue
        call("POST", "/models/licenses/accept", {"repo_id": rid, "fingerprint": fp, "accepted": True})
        print(f"[voicestudio] licencia aceptada (CC-BY-NC / terms): {rid}")
    except Exception as e:
        print(f"[voicestudio] aviso licencia {rid}: {e}")
PY

exit 0
