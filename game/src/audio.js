// Synthesized sound, no audio files: short oscillator blips through
// WebAudio. Everything is guarded — a browser without audio, or a
// headless run, simply hears nothing and the game carries on.

/** Build the sound kit. Nothing starts until unlock() runs on a gesture. */
export function createAudio() {
  const kit = { ctx: null, enabled: false };

  function ensure() {
    if (kit.ctx) return kit.ctx;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      kit.ctx = new Ctor();
    } catch {
      kit.ctx = null;
    }
    return kit.ctx;
  }

  function tone(freqStart, freqEnd, seconds, type, gain) {
    const ctx = ensure();
    if (!ctx || !kit.enabled) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const amp = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + seconds);
      amp.gain.setValueAtTime(gain, now);
      amp.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
      osc.connect(amp);
      amp.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + seconds + 0.02);
    } catch {
      // Sound is garnish; a failure never stops the game.
    }
  }

  return {
    /** Call from a click or keypress: browsers only allow audio after one. */
    unlock() {
      kit.enabled = true;
      ensure();
    },
    /** The scan pulse answers: a quick two-step blip. */
    playScanBlip() {
      tone(920, 620, 0.12, 'square', 0.05);
    },
    /** A find lands: a rising chime, two notes. */
    playDiscoveryChime() {
      tone(660, 660, 0.1, 'sine', 0.09);
      setTimeout(() => tone(990, 990, 0.16, 'sine', 0.09), 90);
    },
    /** A collect clink: a bright coin-like ping. */
    playCollectPing() {
      tone(1180, 1560, 0.1, 'triangle', 0.08);
    },
    /** Low fuel: a low sawtooth growl, once per alarm. */
    playAlarm() {
      tone(180, 120, 0.35, 'sawtooth', 0.07);
    },
    /** Win: a short major arpeggio. */
    playWinFanfare() {
      [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, f, 0.22, 'sine', 0.09), i * 110));
    },
    /** Lose: a slow falling tone. */
    playLoseDrone() {
      tone(320, 70, 0.8, 'sawtooth', 0.06);
    },
  };
}
