// Belohnungs-Töne, direkt im Gerät erzeugt (keine Dateien nötig). Je höher das Level, desto „festlicher“.
let ctx = null;
const ac = () => (ctx = ctx || new (window.AudioContext || window.webkitAudioContext)());

function tone(freq, start, dur, type = 'sine', vol = 0.12) {
  const c = ac(), o = c.createOscillator(), g = c.createGain(), t0 = c.currentTime + start;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(c.destination);
  o.start(t0); o.stop(t0 + dur + 0.05);
}

export function play(kind, level = 1) {
  try {
    if (!(window.AudioContext || window.webkitAudioContext)) return;
    const c = ac();
    if (c.state === 'suspended') c.resume();
    if (kind === 'ok') {
      if (level >= 10) [784, 988, 1319].forEach((f, i) => tone(f, i * 0.06, 0.28, 'triangle'));
      else if (level >= 5) { tone(880, 0, 0.16, 'triangle'); tone(1175, 0.07, 0.22, 'triangle'); }
      else tone(880, 0, 0.2);
    } else if (kind === 'bad') tone(196, 0, 0.25, 'sine', 0.07);
    else if (kind === 'goal') [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.4, 'triangle'));
    else if (kind === 'level') [392, 523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.1, 0.45, 'square', 0.05));
    else if (kind === 'chest') [660, 880, 1320, 1760].forEach((f, i) => tone(f, i * 0.08, 0.35, 'triangle'));
  } catch { /* Ton ist nur ein Extra */ }
}
