export class MusicManager {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private buffer: AudioBuffer | null = null;
  private isPlaying = false;

  // Call this when loading your WebGL assets
  async load(url: string): Promise<void> {
    this.ctx = new AudioContext();
    this.gainNode = this.ctx.createGain();
    this.gainNode.connect(this.ctx.destination);

    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    this.buffer = await this.ctx.decodeAudioData(arrayBuffer);
  }

  // Trigger this inside a user interaction (e.g., canvas click or keydown)
  async play(volume: number): Promise<void> {
    if (!this.ctx || !this.buffer || !this.gainNode || this.isPlaying) return;

    // Browsers suspend AudioContext until a user gesture occurs
    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.gainNode.gain.value = volume;

    this.source = this.ctx.createBufferSource();
    this.source.buffer = this.buffer;
    this.source.loop = true; // Gapless looping in Web Audio API
    this.source.connect(this.gainNode);
    this.source.start(0);

    this.isPlaying = true;
  }

  setVolume(volume: number): void {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
  }

  stop(): void {
    if (this.source && this.isPlaying) {
      this.source.stop();
      this.source.disconnect();
      this.isPlaying = false;
    }
  }
}
