/** Short in-browser chimes — no audio files required. */

function tone(ctx: AudioContext, frequency: number, start: number, duration: number, gain = 0.045) {
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = "sine";
  osc.frequency.value = frequency;
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playNotifyChime(kind: "order" | "success" | "enquiry" = "order") {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    if (kind === "success") {
      tone(ctx, 523.25, now, 0.12, 0.05);
      tone(ctx, 659.25, now + 0.1, 0.14, 0.05);
      tone(ctx, 783.99, now + 0.22, 0.22, 0.055);
    } else if (kind === "enquiry") {
      tone(ctx, 440, now, 0.14, 0.04);
      tone(ctx, 554.37, now + 0.12, 0.18, 0.045);
    } else {
      tone(ctx, 587.33, now, 0.12, 0.05);
      tone(ctx, 740.0, now + 0.11, 0.12, 0.05);
      tone(ctx, 880.0, now + 0.22, 0.2, 0.055);
    }
    window.setTimeout(() => void ctx.close(), 900);
  } catch {
    /* autoplay / unsupported — ignore */
  }
}
