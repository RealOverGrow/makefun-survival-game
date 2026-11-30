// Wildwood Survival — the sound: small WebAudio blips for chops, pickups,
// hits and the dawn. No audio files; every sound is an oscillator shaped
// by a gain envelope, and everything is guarded so a browser without
// audio (or one that blocks it before a gesture) just stays quiet.
let ctx = null;

function audio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, vol, slideTo) {
  const ac = audio();
  if (!ac) return;
  try {
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  } catch {
    // Sound is garnish; a failure here never breaks the game.
  }
}

/** Every sound the game makes, by name. */
export const sfx = {
  chop: () => blip(180, 0.08, 'square', 0.1, 90),
  pickup: () => blip(660, 0.12, 'sine', 0.1, 990),
  hurt: () => blip(140, 0.18, 'sawtooth', 0.14, 70),
  wolfDie: () => blip(320, 0.2, 'sawtooth', 0.11, 80),
  eat: () => blip(440, 0.1, 'sine', 0.11, 660),
  click: () => blip(520, 0.06, 'sine', 0.07),
  wave: () => blip(196, 0.25, 'triangle', 0.11, 147),
  dawn: () => {
    blip(523, 0.3, 'sine', 0.09);
    setTimeout(() => blip(659, 0.3, 'sine', 0.09), 130);
  },
};
