// Sunpatch Allotment — sounds: tiny WebAudio blips synthesised in code, no
// audio files and no network. One job: make a named sound when the game asks.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function blip(freq, at, dur, type, gain) {
    const audio = ensure();
    if (!audio || muted) return;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0.0001, audio.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(gain || 0.12, audio.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + at + dur);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start(audio.currentTime + at);
    osc.stop(audio.currentTime + at + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(name) {
      if (name === 'plant') {
        blip(220, 0, 0.12, 'triangle');
        blip(330, 0.06, 0.14, 'triangle');
      } else if (name === 'water') {
        blip(520, 0, 0.1, 'sine');
        blip(420, 0.09, 0.1, 'sine');
        blip(330, 0.18, 0.14, 'sine');
      } else if (name === 'harvest') {
        blip(523, 0, 0.1, 'triangle');
        blip(659, 0.08, 0.1, 'triangle');
        blip(784, 0.16, 0.16, 'triangle');
      } else if (name === 'coin') {
        blip(880, 0, 0.08, 'square', 0.06);
        blip(1174, 0.07, 0.12, 'square', 0.06);
      } else if (name === 'weed') {
        blip(180, 0, 0.12, 'sawtooth', 0.06);
      } else if (name === 'error') {
        blip(140, 0, 0.16, 'square', 0.07);
      } else if (name === 'dawn') {
        blip(392, 0, 0.12, 'sine');
        blip(523, 0.1, 0.18, 'sine');
      } else if (name === 'season') {
        blip(523, 0, 0.14, 'triangle');
        blip(659, 0.12, 0.14, 'triangle');
        blip(784, 0.24, 0.2, 'triangle');
        blip(1046, 0.36, 0.3, 'triangle');
      }
    },
  };
}
