import { createVrmAvatar } from "./vrm-avatar.js";

const el = {
  baseUrl: document.getElementById("baseUrl"),
  message: document.getElementById("message"),
  send: document.getElementById("send"),
  mic: document.getElementById("mic"),
  speak: document.getElementById("speak"),
  stop: document.getElementById("stop"),
  log: document.getElementById("log"),
  status: document.getElementById("status"),
  subtitle: document.getElementById("subtitle"),
  viewport: document.getElementById("viewport"),
  modelStatus: document.getElementById("modelStatus"),
  lang: document.getElementById("lang"),
  autoSpeak: document.getElementById("autoSpeak"),
  vrmRoot: document.getElementById("vrm-root"),
};

const state = {
  sessionId: null,
  continuationToken: null,
  lastReply: "",
  busy: false,
  recognition: null,
  audioCtx: null,
  audioSource: null,
  audioEl: null,
  lipRaf: 0,
  ttsEngine: "voicestudio",
};

el.baseUrl.value = el.baseUrl.value || window.location.origin;

const avatar = createVrmAvatar(el.vrmRoot);
avatar.ready
  .then(() => {
    el.modelStatus.textContent = "ellen-vibe.vrm lista";
    setTimeout(() => {
      el.modelStatus.style.opacity = "0";
    }, 1800);
  })
  .catch((err) => {
    el.modelStatus.textContent = `Error VRM: ${err.message || err}`;
    appendLog(`error> vrm ${err.message || err}`);
  });

function setState(name, statusText) {
  el.viewport.dataset.state = name;
  avatar.setMode(name);
  if (statusText) el.status.textContent = statusText;
}

function appendLog(line) {
  el.log.textContent += `${line}\n`;
  el.log.scrollTop = el.log.scrollHeight;
}

function agentRoot() {
  const base = el.baseUrl.value.replace(/\/$/, "");
  if (/\/v1$/i.test(base)) return base;
  if (/\/ellen$/i.test(base)) return `${base}/v1`;
  return `${base}/v1`;
}

function extractTextFromEvents(events) {
  if (!Array.isArray(events)) return "";
  for (let i = events.length - 1; i >= 0; i -= 1) {
    const ev = events[i];
    if (ev?.type === "message.completed" && typeof ev?.data?.text === "string") {
      return ev.data.text;
    }
    if (ev?.type === "turn.completed" && typeof ev?.data?.result === "string") {
      return ev.data.result;
    }
  }
  return "";
}

async function waitForReply(sessionId, { timeoutMs = 180_000 } = {}) {
  const root = agentRoot();
  const started = Date.now();
  let lastCount = 0;
  while (Date.now() - started < timeoutMs) {
    const res = await fetch(`${root}/session/${sessionId}/events?format=json`);
    if (!res.ok) throw new Error(`events HTTP ${res.status}`);
    const data = await res.json();
    const events = data.events || [];
    if (events.length !== lastCount) {
      lastCount = events.length;
      const failed = events.find((e) => e.type === "turn.failed");
      if (failed) {
        throw new Error(failed.data?.error || failed.data?.message || "turn.failed");
      }
      const waiting = events.some((e) => e.type === "session.waiting");
      const text = extractTextFromEvents(events);
      if (waiting) return text || "";
    }
    await new Promise((r) => setTimeout(r, 700));
  }
  throw new Error("timeout esperando respuesta de Ellen");
}

function stopLipSync() {
  if (state.lipRaf) {
    cancelAnimationFrame(state.lipRaf);
    state.lipRaf = 0;
  }
  try {
    state.audioSource?.disconnect();
  } catch {
    /* ignore */
  }
  state.audioSource = null;
  if (state.audioEl) {
    try {
      state.audioEl.pause();
      state.audioEl.src = "";
    } catch {
      /* ignore */
    }
    state.audioEl = null;
  }
  avatar.setMouthOpen(0);
}

function stopSpeech() {
  window.speechSynthesis?.cancel();
  stopLipSync();
  if (state.recognition) {
    try {
      state.recognition.stop();
    } catch {
      /* ignore */
    }
    state.recognition = null;
  }
  avatar.setMode("idle");
  avatar.setMouthOpen(0);
}

function ensureAudioCtx() {
  if (!state.audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    state.audioCtx = new Ctx();
  }
  return state.audioCtx;
}

function startAnalyserLipSync(analyser) {
  const data = new Uint8Array(analyser.fftSize);
  const tick = () => {
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (let i = 0; i < data.length; i += 1) {
      const v = (data[i] - 128) / 128;
      sum += v * v;
    }
    const rms = Math.sqrt(sum / data.length);
    avatar.setMouthOpen(Math.min(1, rms * 6));
    state.lipRaf = requestAnimationFrame(tick);
  };
  state.lipRaf = requestAnimationFrame(tick);
}

function speakBrowser(text) {
  if (!window.speechSynthesis) {
    setState("idle", "Sin TTS");
    return;
  }
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = el.lang.value || "es-ES";
  const voices = window.speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang?.startsWith(el.lang.value.slice(0, 2)));
  if (match) utter.voice = match;

  setState("talking", "Hablando (navegador)…");
  el.subtitle.textContent = text;
  state.ttsEngine = "browser";

  utter.onboundary = () => {
    avatar.setMouthOpen(0.7 + Math.random() * 0.3);
  };
  utter.onend = () => {
    avatar.setMouthOpen(0);
    setState("idle", "Lista");
  };
  utter.onerror = () => {
    avatar.setMouthOpen(0);
    setState("idle", "TTS error");
  };
  window.speechSynthesis.speak(utter);
}

async function speakVoiceStudio(text) {
  setState("talking", "Sintetizando (VoiceStudio)…");
  el.subtitle.textContent = text;

  const res = await fetch("/tts", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      input: text,
      response_format: "wav",
      instructions: "female, calm, clear spanish",
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`VoiceStudio HTTP ${res.status}${errText ? `: ${errText.slice(0, 160)}` : ""}`);
  }

  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  state.audioEl = audio;

  const ctx = ensureAudioCtx();
  if (ctx) {
    await ctx.resume().catch(() => {});
    const source = ctx.createMediaElementSource(audio);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    analyser.connect(ctx.destination);
    state.audioSource = source;
    startAnalyserLipSync(analyser);
  } else {
    // Fallback lip kick without Web Audio
    audio.ontimeupdate = () => {
      avatar.setMouthOpen(0.55 + Math.random() * 0.4);
    };
  }

  await new Promise((resolve, reject) => {
    audio.onended = () => {
      URL.revokeObjectURL(url);
      stopLipSync();
      setState("idle", "Lista · VoiceStudio");
      resolve();
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      stopLipSync();
      reject(new Error("audio playback failed"));
    };
    setState("talking", "Hablando (VoiceStudio)…");
    state.ttsEngine = "voicestudio";
    void audio.play().catch(reject);
  });
}

async function speak(text) {
  if (!text) return;
  stopSpeech();
  el.subtitle.textContent = text;

  try {
    const health = await fetch("/tts/health", { signal: AbortSignal.timeout(2500) });
    if (!health.ok) throw new Error("VoiceStudio down");
    const info = await health.json().catch(() => ({}));
    if (!info.ok) throw new Error(info.error || "VoiceStudio unhealthy");
    await speakVoiceStudio(text);
  } catch (err) {
    appendLog(
      `tts> VoiceStudio no disponible (${err instanceof Error ? err.message : err}) → fallback navegador`,
    );
    speakBrowser(text);
  }
}

async function sendMessage(text) {
  const trimmed = text.trim();
  if (!trimmed || state.busy) return;
  state.busy = true;
  el.send.disabled = true;
  el.mic.disabled = true;
  appendLog(`tú> ${trimmed}`);
  el.subtitle.textContent = trimmed;
  setState("thinking", "Pensando…");

  try {
    const root = agentRoot();
    let res;
    if (!state.sessionId) {
      res = await fetch(`${root}/session`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: trimmed, title: "Ellen avatar" }),
      });
    } else {
      res = await fetch(`${root}/session/${state.sessionId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          continuationToken: state.continuationToken,
        }),
      });
    }

    const data = await res.json();
    if (!res.ok || data?.ok === false) {
      throw new Error(data?.message || data?.error || `HTTP ${res.status}`);
    }

    state.sessionId = data.sessionId || state.sessionId;
    state.continuationToken = data.continuationToken || state.continuationToken;

    const reply = await waitForReply(state.sessionId);
    state.lastReply = reply;
    appendLog(`ellen> ${reply || "(sin texto)"}`);
    el.subtitle.textContent = reply;
    setState("idle", "Respuesta lista");
    if (el.autoSpeak.checked && reply) void speak(reply);
  } catch (err) {
    appendLog(`error> ${err instanceof Error ? err.message : String(err)}`);
    setState("idle", "Error — revisa serve / URL");
  } finally {
    state.busy = false;
    el.send.disabled = false;
    el.mic.disabled = false;
  }
}

function startMic() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    appendLog("error> STT del navegador no disponible — escribe el mensaje");
    return;
  }
  stopSpeech();
  const recognition = new SpeechRecognition();
  state.recognition = recognition;
  recognition.lang = el.lang.value || "es-ES";
  recognition.interimResults = true;
  recognition.continuous = false;
  setState("listening", "Escuchando…");
  recognition.onresult = (event) => {
    let finalText = "";
    let interim = "";
    for (let i = event.resultIndex; i < event.results.length; i += 1) {
      const chunk = event.results[i][0].transcript;
      if (event.results[i].isFinal) finalText += chunk;
      else interim += chunk;
    }
    if (interim) el.subtitle.textContent = interim;
    if (finalText) {
      el.message.value = "";
      void sendMessage(finalText);
    }
  };
  recognition.onerror = (ev) => {
    appendLog(`error> mic ${ev.error || "unknown"}`);
    setState("idle", "Error de micrófono");
  };
  recognition.onend = () => {
    if (el.viewport.dataset.state === "listening") setState("idle", "Lista");
  };
  recognition.start();
}

el.send.addEventListener("click", () => {
  const text = el.message.value;
  el.message.value = "";
  void sendMessage(text);
});

el.message.addEventListener("keydown", (ev) => {
  if (ev.key === "Enter" && !ev.shiftKey) {
    ev.preventDefault();
    const text = el.message.value;
    el.message.value = "";
    void sendMessage(text);
  }
});

el.mic.addEventListener("click", () => startMic());
el.speak.addEventListener("click", () => {
  void speak(state.lastReply);
});
el.stop.addEventListener("click", () => {
  stopSpeech();
  setState("idle", "Parado");
});

appendLog("Ellen VTuber · ellen-vibe.vrm (CC0 base + restyle Lab) + three-vrm");
appendLog("No ZZZ / Ellen Joe IP — ver models/LICENSE.md");
appendLog("TTS: VoiceStudio local (/tts) → fallback speechSynthesis");
appendLog(`Origen: ${window.location.origin}`);
appendLog("Arranque: /home/lab/ellen/avatar/start.sh → http://127.0.0.1:8788/");

void fetch("/tts/health")
  .then((r) => r.json())
  .then((info) => {
    appendLog(
      info.ok
        ? `tts> VoiceStudio OK (${info.voicestudio})`
        : `tts> VoiceStudio OFF — usará navegador (${info.error || info.status || "?"})`,
    );
  })
  .catch((err) => {
    appendLog(`tts> health check falló (${err.message || err}) — fallback navegador`);
  });
