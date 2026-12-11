class SoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private lastStepTime = 0;

  public setEnabled(val: boolean): void {
    this.enabled = val;
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playFootstep(): void {
    const now = performance.now();
    if (now - this.lastStepTime < 260) return;
    this.lastStepTime = now;
    this.playTone(110, 0.05, 'triangle', 0.03);
  }

  public playPickup(): void {
    this.playTone(523.25, 0.09, 'sine', 0.08, 0);
    this.playTone(783.99, 0.14, 'sine', 0.08, 0.07);
  }

  public playTerminalOpen(): void {
    this.playTone(440, 0.07, 'sine', 0.06, 0);
    this.playTone(660, 0.09, 'sine', 0.06, 0.05);
  }

  public playDoorUnlock(): void {
    this.playTone(220, 0.12, 'triangle', 0.08, 0);
    this.playTone(440, 0.15, 'sine', 0.08, 0.1);
    this.playTone(880, 0.2, 'sine', 0.07, 0.2);
  }

  public playMachineActivate(): void {
    this.playTone(261.63, 0.14, 'sine', 0.08, 0);
    this.playTone(329.63, 0.14, 'sine', 0.08, 0.08);
    this.playTone(392.0, 0.22, 'sine', 0.08, 0.16);
    this.playTone(523.25, 0.28, 'sine', 0.09, 0.24);
  }

  public playSuccess(): void {
    this.playTone(523.25, 0.12, 'sine', 0.08, 0);
    this.playTone(659.25, 0.12, 'sine', 0.08, 0.09);
    this.playTone(783.99, 0.22, 'sine', 0.09, 0.18);
  }

  public playMissionComplete(): void {
    this.playTone(392.0, 0.12, 'sine', 0.08, 0);
    this.playTone(523.25, 0.12, 'sine', 0.08, 0.1);
    this.playTone(659.25, 0.14, 'sine', 0.09, 0.2);
    this.playTone(783.99, 0.35, 'sine', 0.1, 0.3);
  }

  public playError(): void {
    this.playTone(180, 0.15, 'sawtooth', 0.05, 0);
    this.playTone(140, 0.18, 'sawtooth', 0.05, 0.1);
  }
}

export const soundEngine = new SoundEngine();
