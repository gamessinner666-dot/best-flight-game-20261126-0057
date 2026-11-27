// Offline procedural Web Audio flight synthesizer: prop harmonics, slipstream wind, stall horn, chimes, and touchdown.

export function createFlightAudio() {
  let ctx = null;
  let enabled = true;
  let running = false;
  let engineOsc = null;
  let propOsc = null;
  let engineGain = null;
  let windGain = null;
  let stallCooldown = 0;

  function ensureStarted() {
    if (!enabled || running) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    try {
      ctx = new AudioCtx();
      // Warm radial / turboprop engine fundamental + blade-pass overtone
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 62;

      propOsc = ctx.createOscillator();
      propOsc.type = 'triangle';
      propOsc.frequency.value = 124;

      const engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 260;

      engineGain = ctx.createGain();
      engineGain.gain.value = 0.001;

      engineOsc.connect(engineFilter);
      propOsc.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
      propOsc.start();

      // Slipstream wind noise generator
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      noise.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 520;
      windFilter.Q.value = 0.8;

      windGain = ctx.createGain();
      windGain.gain.value = 0.001;

      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(ctx.destination);
      noise.start();
      running = true;
    } catch {
      running = false;
    }
  }

  return {
    unlock() {
      ensureStarted();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    },

    toggle() {
      enabled = !enabled;
      if (!enabled && engineGain && windGain && ctx) {
        engineGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
        windGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
      } else if (enabled) {
        this.unlock();
      }
      return enabled;
    },

    isEnabled() {
      return enabled;
    },

    updatePropAndWindAudio(state, dt) {
      if (!enabled || !running || !ctx) return;
      const now = ctx.currentTime;
      const rpmNorm = Math.max(0, Math.min(1.2, state.rpm / 2400));
      engineOsc.frequency.setTargetAtTime(38 + rpmNorm * 72, now, 0.06);
      propOsc.frequency.setTargetAtTime(76 + rpmNorm * 144, now, 0.06);
      const engVol = state.crashed || state.engineFailed ? 0.0001 : 0.035 + state.throttle * 0.055;
      engineGain.gain.setTargetAtTime(engVol, now, 0.08);

      const speedNorm = Math.max(0, Math.min(1, state.airspeedKt / 160));
      windGain.gain.setTargetAtTime(state.crashed ? 0.001 : 0.008 + speedNorm * 0.055, now, 0.08);

      // Rhythmic stall horn chirp
      stallCooldown = Math.max(0, stallCooldown - dt);
      if (state.stallWarning && stallCooldown <= 0) {
        stallCooldown = 0.34;
        this.playWarningTone(880, 0.14);
      }
    },

    playWarningTone(freq, duration) {
      if (!enabled || !running || !ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    },

    playEventSound(kind) {
      if (!enabled || !running || !ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      if (kind === 'ring') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(990, now + 0.18);
        gain.gain.setValueAtTime(0.09, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      } else if (kind === 'drop') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(160, now + 0.28);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      } else if (kind === 'touchdown') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(180, now);
        osc.frequency.exponentialRampToValueAtTime(75, now + 0.14);
        gain.gain.setValueAtTime(0.07, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      } else {
        // Crash impact
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, now);
        osc.frequency.exponentialRampToValueAtTime(32, now + 0.45);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.5);
    },
  };
}
