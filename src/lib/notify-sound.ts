/** In-browser alert chimes — Web Audio + WAV fallback. No external files. */

const UNLOCK_KEY = "a3-notify-audio-v1";

let sharedCtx: AudioContext | null = null;
let unlocked = false;
let fallbackAudio: HTMLAudioElement | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new AudioCtx();
  }
  return sharedCtx;
}

function markUnlocked() {
  unlocked = true;
  try {
    sessionStorage.setItem(UNLOCK_KEY, "1");
  } catch {
    /* ignore */
  }
}

function wasUnlockedBefore() {
  try {
    return sessionStorage.getItem(UNLOCK_KEY) === "1";
  } catch {
    return false;
  }
}

/** Tiny multi-beep WAV (order alert) as data URI — works when Web Audio stays suspended. */
function orderWavUri() {
  // 0.45s mono 16-bit PCM @ 22050 Hz — three rising beeps
  const sampleRate = 22050;
  const duration = 0.48;
  const samples = Math.floor(sampleRate * duration);
  const data = new Int16Array(samples);
  const beeps = [
    { f: 880, t0: 0.02, t1: 0.12 },
    { f: 1175, t0: 0.16, t1: 0.28 },
    { f: 1397, t0: 0.32, t1: 0.46 },
  ];
  for (let i = 0; i < samples; i++) {
    const t = i / sampleRate;
    let sample = 0;
    for (const beep of beeps) {
      if (t >= beep.t0 && t <= beep.t1) {
        const local = (t - beep.t0) / (beep.t1 - beep.t0);
        const env = Math.sin(Math.PI * Math.min(1, Math.max(0, local)));
        sample += Math.sin(2 * Math.PI * beep.f * t) * env * 0.35;
      }
    }
    data[i] = Math.max(-32767, Math.min(32767, Math.floor(sample * 32767)));
  }

  const buffer = new ArrayBuffer(44 + data.byteLength);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + data.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, data.byteLength, true);
  new Uint8Array(buffer, 44).set(new Uint8Array(data.buffer));

  let binary = "";
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return `data:audio/wav;base64,${btoa(binary)}`;
}

function getFallbackAudio() {
  if (typeof window === "undefined") return null;
  if (!fallbackAudio) {
    fallbackAudio = new Audio(orderWavUri());
    fallbackAudio.preload = "auto";
  }
  return fallbackAudio;
}

function tone(ctx: AudioContext, frequency: number, start: number, duration: number, gain = 0.16) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = frequency;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

async function playFallback() {
  const audio = getFallbackAudio();
  if (!audio) return false;
  try {
    audio.currentTime = 0;
    audio.volume = 1;
    await audio.play();
    markUnlocked();
    return true;
  } catch {
    return false;
  }
}

/** Call from a click/key/touch so the browser allows later alert chimes. */
export async function unlockNotifyAudio(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const ctx = getAudioContext();
  try {
    if (ctx) {
      if (ctx.state === "suspended") await ctx.resume();
      if (ctx.state === "running") {
        // Near-silent blip to fully unlock some browsers.
        const now = ctx.currentTime;
        tone(ctx, 440, now, 0.03, 0.0005);
        markUnlocked();
      }
    }
  } catch {
    /* try fallback */
  }

  // Prime HTML5 Audio element during the user gesture (muted) so later plays work.
  const audio = getFallbackAudio();
  if (audio) {
    try {
      audio.muted = true;
      audio.currentTime = 0;
      await audio.play();
      audio.pause();
      audio.muted = false;
      audio.currentTime = 0;
      markUnlocked();
    } catch {
      /* ignore */
    }
  }

  if (unlocked || wasUnlockedBefore()) {
    markUnlocked();
    return true;
  }
  return false;
}

export function isNotifyAudioUnlocked() {
  if (unlocked && sharedCtx?.state === "running") return true;
  if (unlocked) return true;
  return wasUnlockedBefore();
}

export async function playNotifyChime(kind: "order" | "success" | "enquiry" = "order") {
  if (typeof window === "undefined") return;

  // Prefer WAV for paid orders — louder / more reliable across tabs.
  if (kind === "order") {
    const ok = await playFallback();
    if (ok) {
      window.setTimeout(() => void playFallback(), 650);
      return;
    }
  }

  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") await ctx.resume();
    if (ctx.state !== "running") {
      if (kind === "order") await playFallback();
      return;
    }
    markUnlocked();

    const now = ctx.currentTime;
    if (kind === "success") {
      tone(ctx, 523.25, now, 0.14, 0.14);
      tone(ctx, 659.25, now + 0.11, 0.16, 0.15);
      tone(ctx, 783.99, now + 0.24, 0.26, 0.16);
    } else if (kind === "enquiry") {
      tone(ctx, 466.16, now, 0.18, 0.14);
      tone(ctx, 587.33, now + 0.15, 0.24, 0.15);
    } else {
      tone(ctx, 659.25, now, 0.14, 0.18);
      tone(ctx, 880.0, now + 0.13, 0.14, 0.19);
      tone(ctx, 1046.5, now + 0.26, 0.28, 0.2);
      tone(ctx, 880.0, now + 0.55, 0.18, 0.15);
    }
  } catch {
    if (kind === "order") await playFallback();
  }
}
