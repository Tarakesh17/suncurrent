// Synthesised WebAudio: propeller drone, wind rush, and short chimes for rings, drops, landings and crashes.
export function createAudio() {
  let ctx = null;
  let master = null;
  let engineGain = null;
  let engineOscA = null;
  let engineOscB = null;
  let engineFilter = null;
  let windGain = null;
  let windFilter = null;
  let humGain = null;
  let muted = false;
  let ready = false;

  function makeNoiseBuffer() {
    const len = Math.floor(ctx.sampleRate * 1.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last;
    }
    return buf;
  }

  function unlock() {
    if (!ready) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        ctx = new AC();
      } catch {
        return;
      }
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);

      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      engineFilter = ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 520;
      engineFilter.Q.value = 1.4;
      engineOscA = ctx.createOscillator();
      engineOscA.type = 'sawtooth';
      engineOscA.frequency.value = 62;
      engineOscB = ctx.createOscillator();
      engineOscB.type = 'triangle';
      engineOscB.frequency.value = 124;
      const bGain = ctx.createGain();
      bGain.gain.value = 0.45;
      engineOscA.connect(engineFilter);
      engineOscB.connect(bGain);
      bGain.connect(engineFilter);
      engineFilter.connect(engineGain);
      engineGain.connect(master);
      engineOscA.start();
      engineOscB.start();

      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer();
      noise.loop = true;
      windFilter = ctx.createBiquadFilter();
      windFilter.type = 'bandpass';
      windFilter.frequency.value = 640;
      windFilter.Q.value = 0.7;
      windGain = ctx.createGain();
      windGain.gain.value = 0;
      noise.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(master);
      noise.start();

      humGain = ctx.createGain();
      humGain.gain.value = 0;
      const humOsc = ctx.createOscillator();
      humOsc.type = 'sine';
      humOsc.frequency.value = 392;
      humOsc.connect(humGain);
      humGain.connect(master);
      humOsc.start();

      ready = true;
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  function tone(freq, start, dur, type = 'sine', peak = 0.32, slideTo = null) {
    if (!ready) return;
    const t0 = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(peak, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noiseBurst(start, dur, cutoff, peak) {
    if (!ready) return;
    const t0 = ctx.currentTime + start;
    const src = ctx.createBufferSource();
    src.buffer = makeNoiseBuffer();
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.setValueAtTime(cutoff, t0);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, cutoff * 0.25), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(peak, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  return {
    unlock,
    setMuted(v) {
      muted = !!v;
      if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.5, ctx.currentTime, 0.05);
    },
    isMuted: () => muted,
    update({ active, throttle = 0, speed = 0, boost = false, laneKind = 'none', paused = false }) {
      if (!ready) return;
      const t = ctx.currentTime;
      const live = active && !paused;
      const freq = 52 + throttle * 74 + Math.min(1, speed / 140) * 38 + (boost ? 22 : 0);
      engineOscA.frequency.setTargetAtTime(freq, t, 0.08);
      engineOscB.frequency.setTargetAtTime(freq * 2.02, t, 0.08);
      engineFilter.frequency.setTargetAtTime(300 + throttle * 520 + (boost ? 420 : 0), t, 0.1);
      engineGain.gain.setTargetAtTime(live ? 0.055 + throttle * 0.06 + (boost ? 0.03 : 0) : 0, t, 0.12);
      windGain.gain.setTargetAtTime(live ? 0.02 + Math.min(1, speed / 140) * 0.075 : 0.008, t, 0.15);
      windFilter.frequency.setTargetAtTime(420 + speed * 5.5 + (boost ? 260 : 0), t, 0.12);
      humGain.gain.setTargetAtTime(live && laneKind === 'gold' ? 0.03 : live && laneKind === 'head' ? 0.022 : 0, t, 0.2);
    },
    chime(step = 0) {
      unlock();
      const scale = [660, 784, 880, 988, 1175];
      tone(scale[step % scale.length], 0, 0.24, 'triangle', 0.26);
      tone(scale[step % scale.length] * 2, 0.045, 0.3, 'sine', 0.14);
    },
    fanfare() {
      unlock();
      [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, 0.42, 'triangle', 0.26));
    },
    failTone() {
      unlock();
      tone(392, 0, 0.36, 'sawtooth', 0.15, 220);
      tone(196, 0.18, 0.55, 'triangle', 0.2, 98);
    },
    thump() {
      unlock();
      tone(120, 0, 0.16, 'sine', 0.4, 46);
      noiseBurst(0, 0.12, 900, 0.28);
    },
    crateDrop() {
      unlock();
      tone(300, 0, 0.12, 'triangle', 0.2, 520);
      noiseBurst(0.02, 0.2, 1500, 0.12);
    },
    ringPop() {
      unlock();
      tone(1040, 0, 0.15, 'sine', 0.2, 1560);
    },
    crash() {
      unlock();
      noiseBurst(0, 0.65, 2400, 0.55);
      tone(140, 0, 0.5, 'sawtooth', 0.24, 38);
    },
    alarm() {
      unlock();
      tone(880, 0, 0.1, 'square', 0.08);
      tone(660, 0.13, 0.1, 'square', 0.08);
    },
  };
}
