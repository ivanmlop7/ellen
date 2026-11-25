# Ellen — front VTuber (Lab)

Avatar 3D VRM + STT/TTS. Habla con el agente local por HTTP.
TTS preferente: **VoiceStudio** local (Docker / OmniVoice). Fallback: `speechSynthesis` del navegador.

## Abrir (Ellen + VoiceStudio)

```bash
/home/lab/ellen/avatar/start.sh
```

→ **http://127.0.0.1:8788/**  

| Servicio | Puerto | Notas |
| --- | --- | --- |
| Avatar + proxy | `8788` | Same-origin; proxy agente + `/tts` |
| Ellen agent-sdk | `8765` | `npx @grok/agent-sdk serve` |
| VoiceStudio | `3900` | Docker `ghcr.io/debpalash/voicestudio:stable` |

Solo VoiceStudio (sin avatar):

```bash
/home/lab/ellen/avatar/start-voicestudio.sh
```

Omitir TTS Docker: `ELLEN_SKIP_VOICESTUDIO=1 /home/lab/ellen/avatar/start.sh`

## TTS VoiceStudio

- API OpenAI-compatible: `POST http://127.0.0.1:3900/v1/audio/speech`
- El navegador **nunca** ve la clave: el proxy same-origin `POST /tts` añade `Authorization: Bearer …`
- Salud: `GET /tts/health` (avatar) · `GET http://127.0.0.1:3900/health`
- Clave en `avatar/.env.voicestudio` (gitignored). Generada una vez; no pegar en chat.
- UI VoiceStudio: http://127.0.0.1:3900/ (pide la misma API key)
- Si la API está caída → fallback automático a TTS del navegador; lip-sync se mantiene en ambos caminos

### Recursos Lab

- **GPU:** no hay `nvidia-smi` → contenedor **CPU**
- **RAM:** ~14 Gi host; imagen ~18 GB en disco; primer uso baja ~2.4 GB de pesos a volumen `omnivoice-data`
- CPU TTS puede ser lento (varios segundos por frase corta)

## Licencias (importante)

| Pieza | Licencia | Nota |
| --- | --- | --- |
| VoiceStudio app | **AGPL-3.0** | Código local OK; redistribuir/modificar implica AGPL |
| Pesos OmniVoice por defecto | **CC-BY-NC** | Uso no comercial; no deploy hosted / producto comercial sin otra licencia de modelo |
| Avatar VRM | CC0 base + restyle Lab | Ver `models/LICENSE.md` — **no** Ellen Joe / ZZZ |

No hay deploy hosted de VoiceStudio en este setup (solo loopback Lab).

## Modelo (vibe original Lab)

| Campo | Valor |
| --- | --- |
| Archivo | `models/ellen-vibe.vrm` |
| Dirección | Pelo oscuro, energía cool/sleepy, streetwear neutro |
| **No es** | Ellen Joe / Zenless Zone Zero (sin tiburón, sin outfit ZZZ) |
| Licencia base | **CC0** (β VRoid «Sendagaya Shino») |
| Restyle Lab | Tintes de material en `vrm-avatar.js` |
| Detalle | [`models/LICENSE.md`](./models/LICENSE.md) |

Viewer: three.js + `@pixiv/three-vrm`. Idle blink/breath + lip-sync (analizador Web Audio con VoiceStudio; boundaries con TTS navegador).

## Stack

- `POST /v1/session` + poll `events`
- Proxy same-origin (`dev-server.mjs`) → agente + VoiceStudio
- STT navegador (`es-ES`); TTS VoiceStudio → fallback navegador
