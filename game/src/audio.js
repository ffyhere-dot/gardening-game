// Small synthesized sounds (WebAudio only, no audio files): a soft pop for
// planting, a falling trickle for watering, a bright arpeggio for harvest,
// a chime when the day ends. Everything is created on first use, after a
// user gesture, so browsers never block it.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, start, length, type, volume) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    gain.gain.setValueAtTime(0, ctx.currentTime + start);
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + length);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + length + 0.05);
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') void ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(320, 0, 0.12, 'sine', 0.15);
      tone(520, 0.05, 0.1, 'sine', 0.1);
    },
    water() {
      tone(880, 0, 0.08, 'sine', 0.06);
      tone(660, 0.07, 0.08, 'sine', 0.06);
      tone(520, 0.14, 0.1, 'sine', 0.06);
    },
    harvest() {
      tone(523, 0, 0.12, 'triangle', 0.14);
      tone(659, 0.08, 0.12, 'triangle', 0.14);
      tone(784, 0.16, 0.2, 'triangle', 0.16);
    },
    coin() {
      tone(988, 0, 0.1, 'sine', 0.1);
      tone(1319, 0.07, 0.18, 'sine', 0.1);
    },
    dayEnd() {
      tone(392, 0, 0.18, 'sine', 0.12);
      tone(523, 0.14, 0.22, 'sine', 0.12);
    },
    season() {
      tone(523, 0, 0.15, 'triangle', 0.12);
      tone(659, 0.12, 0.15, 'triangle', 0.12);
      tone(784, 0.24, 0.15, 'triangle', 0.12);
      tone(1047, 0.36, 0.3, 'triangle', 0.14);
    },
    error() {
      tone(180, 0, 0.15, 'square', 0.05);
    },
  };
}
