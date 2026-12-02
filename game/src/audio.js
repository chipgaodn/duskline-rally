// Synthesised sound: no audio files, everything is WebAudio. An engine hum that follows the
// player's speed, tyre scrub when the car slides, beeps for the countdown and a short fanfare
// at the finish. Silent until the first user gesture creates the context.
import { CAR } from './config.js';

export function makeAudio() {
  const audio = {
    ctx: null,
    master: null,
    engineOsc: null,
    engineGain: null,
    skidSrc: null,
    skidGain: null,
    muted: false,
    enabled: false,
  };

  /** Create the context on a user gesture; safe to call more than once. */
  audio.unlock = function unlock() {
    if (audio.ctx) {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      return;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audio.ctx = new Ctx();
      audio.master = audio.ctx.createGain();
      audio.master.gain.value = 0.5;
      audio.master.connect(audio.ctx.destination);

      audio.engineOsc = audio.ctx.createOscillator();
      audio.engineOsc.type = 'sawtooth';
      audio.engineOsc.frequency.value = CAR.engineIdle;
      const engineFilter = audio.ctx.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 900;
      audio.engineGain = audio.ctx.createGain();
      audio.engineGain.gain.value = 0;
      audio.engineOsc.connect(engineFilter);
      engineFilter.connect(audio.engineGain);
      audio.engineGain.connect(audio.master);
      audio.engineOsc.start();

      // Looping filtered noise for tyre scrub.
      const len = audio.ctx.sampleRate;
      const buffer = audio.ctx.createBuffer(1, len, audio.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
      audio.skidSrc = audio.ctx.createBufferSource();
      audio.skidSrc.buffer = buffer;
      audio.skidSrc.loop = true;
      const skidFilter = audio.ctx.createBiquadFilter();
      skidFilter.type = 'bandpass';
      skidFilter.frequency.value = 950;
      skidFilter.Q.value = 0.8;
      audio.skidGain = audio.ctx.createGain();
      audio.skidGain.gain.value = 0;
      audio.skidSrc.connect(skidFilter);
      skidFilter.connect(audio.skidGain);
      audio.skidGain.connect(audio.master);
      audio.skidSrc.start();
      audio.enabled = true;
    } catch {
      audio.enabled = false;
    }
  };

  /** Called every frame: engine pitch follows speed, scrub follows the slide. */
  audio.update = function update(speed, top, sliding, offRoad, racing) {
    if (!audio.enabled || audio.muted) return;
    const t = audio.ctx.currentTime;
    const ratio = Math.max(0, Math.min(1, Math.abs(speed) / top));
    const freq = CAR.engineIdle + (CAR.engineTop - CAR.engineIdle) * ratio;
    audio.engineOsc.frequency.setTargetAtTime(freq, t, 0.06);
    audio.engineGain.gain.setTargetAtTime(racing ? 0.05 + ratio * 0.05 : 0, t, 0.1);
    const skid = sliding || offRoad ? (sliding ? 0.11 : 0.05) : 0;
    audio.skidGain.gain.setTargetAtTime(skid, t, 0.08);
  };

  audio.beep = function beep(freq, when, dur) {
    if (!audio.enabled || audio.muted) return;
    const t = audio.ctx.currentTime + (when || 0);
    const osc = audio.ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.value = freq;
    const gain = audio.ctx.createGain();
    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + (dur || 0.16));
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(t);
    osc.stop(t + (dur || 0.16) + 0.02);
  };

  audio.countdown = function countdown() {
    audio.beep(440, 0, 0.18);
    audio.beep(440, 1, 0.18);
    audio.beep(440, 2, 0.18);
    audio.beep(880, 3, 0.5);
  };

  audio.fanfare = function fanfare() {
    [523, 659, 784, 1047].forEach((f, i) => audio.beep(f, i * 0.14, 0.3));
  };

  audio.toggleMute = function toggleMute() {
    audio.muted = !audio.muted;
    if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.5;
    return audio.muted;
  };

  return audio;
}
