export type TrackId = 'bgm' | 'win' | 'lose';
export type SfxId = 'tankShoot' | 'enemyShoot' | 'destroy';

export class MusicManager {
  private ctx: AudioContext | null = null;
  private source: AudioBufferSourceNode | null = null;
  private gainNode: GainNode | null = null;
  private buffers = new Map<TrackId, AudioBuffer>();
  private currentTrack: TrackId | null = null;
  private unlocked = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
      this.gainNode = this.ctx.createGain();
      this.gainNode.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  /** Carga una pista y la guarda bajo su identificador ('bgm', 'win', 'lose'). */
  async load(id: TrackId, url: string): Promise<void> {
    const ctx = this.ensureContext();
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = await ctx.decodeAudioData(arrayBuffer);
    this.buffers.set(id, buffer);
  }

  /** Desbloquea el AudioContext en el primer gesto del usuario y arranca la música de fondo. */
  async unlockAndStart(volume: number): Promise<void> {
    this.unlocked = true;
    await this.play('bgm', volume, true);
  }

  /** Reproduce una pista (loop o single), deteniendo la anterior si estaba sonando. */
  async play(id: TrackId, volume: number, loop = false): Promise<void> {
    if (!this.unlocked) return;
    const buffer = this.buffers.get(id);
    if (!this.ctx || !this.gainNode || !buffer) return;

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume();
    }

    this.stop();

    this.gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.connect(this.gainNode);
    source.onended = () => {
      if (this.source === source) {
        this.source = null;
        this.currentTrack = null;
      }
    };
    source.start(0);

    this.source = source;
    this.currentTrack = id;
  }

  get activeTrack(): TrackId | null {
    return this.currentTrack;
  }

  setVolume(volume: number): void {
    if (this.gainNode && this.ctx) {
      this.gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);
    }
  }

  stop(): void {
    if (this.source) {
      this.source.onended = null;
      try {
        this.source.stop();
      } catch {
        // Ignora si ya había terminado naturalmente
      }
      this.source.disconnect();
      this.source = null;
      this.currentTrack = null;
    }
  }
}

export class SoundManager {
  private ctx: AudioContext | null = null;
  private buffers = new Map<SfxId, AudioBuffer>();
  private unlocked = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = new AudioContext();
    }
    return this.ctx;
  }

  /** Carga un efecto de sonido y lo decodifica en memoria. */
  async load(id: SfxId, url: string): Promise<void> {
    const ctx = this.ensureContext();
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    const buffer = await ctx.decodeAudioData(arrayBuffer);
    this.buffers.set(id, buffer);
  }

  /** Desbloquea el AudioContext en el primer clic o tecla del usuario. */
  async unlock(): Promise<void> {
    this.unlocked = true;
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
  }

  /** Reproduce un efecto una vez (permite que varios sonidos se solapen). */
  play(id: SfxId, volume: number, pitchJitter = 0): void {
    if (!this.unlocked) return;
    const buffer = this.buffers.get(id);
    if (!this.ctx || !buffer) return;

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const source = this.ctx.createBufferSource();
    source.buffer = buffer;
    if (pitchJitter > 0) {
      source.playbackRate.value = 1 + (Math.random() * 2 - 1) * pitchJitter;
    }

    const gainNode = this.ctx.createGain();
    gainNode.gain.setValueAtTime(volume, this.ctx.currentTime);

    source.connect(gainNode);
    gainNode.connect(this.ctx.destination);
    source.start(0);
  }
}
