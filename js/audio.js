export class Siren {
  context = null;
  tone = null;
  sweep = null;
  output = null;

  prepare() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    if (!AudioEngine) return;
    try {
      this.context ??= new AudioEngine();
      this.context.resume().catch(() => {});
    } catch {
      // Аудио может быть отключено политикой браузера.
    }
  }

  start() {
    this.prepare();
    if (!this.context || this.tone) return;

    const tone = this.context.createOscillator();
    const sweep = this.context.createOscillator();
    const depth = this.context.createGain();
    const volume = this.context.createGain();
    tone.type = 'triangle';
    tone.frequency.value = 690;
    sweep.frequency.value = 1.25;
    depth.gain.value = 340;
    volume.gain.value = 0.24;
    sweep.connect(depth).connect(tone.frequency);
    tone.connect(volume).connect(this.context.destination);
    tone.start();
    sweep.start();
    this.tone = tone;
    this.sweep = sweep;
    this.output = volume;
  }

  stop() {
    if (!this.tone) return;
    this.tone.stop();
    this.sweep.stop();
    this.output.disconnect();
    this.tone = this.sweep = this.output = null;
  }
}
