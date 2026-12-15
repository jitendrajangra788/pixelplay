/** Short in-browser chimes — no audio files required. */

let sharedCtx: AudioContext | null = null;
let unlocked = false;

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

function tone(ctx: AudioContext, frequency: number, start: number, duration: number, gain = 0.12) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = frequency;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

/** Call from a click/key/touch so the browser allows later alert chimes. */
export async function unlockNotifyAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === "suspended") await ctx.resume();
    unlocked = ctx.state === "running";
    return unlocked;
  } catch {
    return false;
  }
}

export function isNotifyAudioUnlocked() {
  return unlocked && sharedCtx?.state === "running";
}

export async function playNotifyChime(kind: "order" | "success" | "enquiry" = "order") {
  if (typeof window === "undefined") return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      await ctx.resume();
    }
    unlocked = ctx.state === "running";
    if (ctx.state !== "running") return;

    const now = ctx.currentTime;
    if (kind === "success") {
      tone(ctx, 523.25, now, 0.14, 0.11);
      tone(ctx, 659.25, now + 0.11, 0.16, 0.12);
      tone(ctx, 783.99, now + 0.24, 0.26, 0.13);
    } else if (kind === "enquiry") {
      tone(ctx, 466.16, now, 0.16, 0.11);
      tone(ctx, 587.33, now + 0.14, 0.22, 0.12);
    } else {
      // Louder triple ping for paid orders — easy to hear across the room.
      tone(ctx, 659.25, now, 0.14, 0.14);
      tone(ctx, 880.0, now + 0.13, 0.14, 0.15);
      tone(ctx, 1046.5, now + 0.26, 0.28, 0.16);
      tone(ctx, 880.0, now + 0.55, 0.18, 0.12);
    }
  } catch {
    /* autoplay / unsupported — ignore */
  }
}
