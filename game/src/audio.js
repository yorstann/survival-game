// Emberfall Isle — tiny synthesised sounds, made with the Web Audio API so
// the game ships no audio files: a thock for chopping, a pop for picking
// up, a chime for crafting, a low growl for wolves and a bright run for
// the rescue. Nothing plays until the player first interacts.
export function createAudio() {
  return { context: null, muted: false };
}

function ensure(audio) {
  if (audio.context) return audio.context;
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audio.context = new Ctor();
  } catch {
    return null;
  }
  return audio.context;
}

function tone(audio, frequency, seconds, type, gainValue, slideTo) {
  const context = ensure(audio);
  if (!context || audio.muted) return;
  if (context.state === 'suspended') context.resume().catch(() => {});
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + seconds);
  gain.gain.setValueAtTime(gainValue, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + seconds);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + seconds);
}

export function playSound(audio, name) {
  if (!audio) return;
  if (name === 'chop') tone(audio, 180, 0.09, 'triangle', 0.16, 90);
  else if (name === 'pickup') tone(audio, 660, 0.1, 'sine', 0.14, 990);
  else if (name === 'eat') tone(audio, 520, 0.12, 'sine', 0.13, 700);
  else if (name === 'craft') {
    tone(audio, 523, 0.12, 'sine', 0.12);
    setTimeout(() => tone(audio, 784, 0.16, 'sine', 0.12), 90);
  } else if (name === 'hurt') tone(audio, 140, 0.22, 'sawtooth', 0.14, 70);
  else if (name === 'wolf') tone(audio, 90, 0.5, 'sawtooth', 0.1, 60);
  else if (name === 'win') {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(audio, f, 0.22, 'sine', 0.12), i * 120));
  } else if (name === 'lose') {
    [392, 330, 262].forEach((f, i) => setTimeout(() => tone(audio, f, 0.3, 'triangle', 0.12), i * 160));
  }
}
