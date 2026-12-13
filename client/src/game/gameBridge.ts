export type GameModalType =
  | { type: 'terminal'; challengeSlug: string; title: string }
  | { type: 'workbench'; challengeSlug: string; title: string }
  | { type: 'detective'; challengeSlug: string; title: string }
  | { type: 'circuit'; objectiveId: string; title: string }
  | { type: 'sequence'; objectiveId: string; title: string }
  | { type: 'aiva_briefing'; title: string; message: string }
  | { type: 'lesson'; itemId: string }
  | { type: 'pause' };

export interface ClientGameSnapshot {
  currentSector: number;
  playerPosition: { x: number; y: number };
  inventory: string[];
  completedObjectives: string[];
  completedChallengeSlugs: string[];
  unlockedSectors: number[];
  totalXp: number;
  level: number;
  missionsCompleted: number;
  soundEnabled: boolean;
  certificateId: string | null;
}

class GameBridge {
  private modalListeners = new Set<(modal: GameModalType | null) => void>();
  private hintListeners = new Set<(hint: string | null) => void>();
  private pickupListeners = new Set<(itemId: string, label: string) => void>();
  private objectiveListeners = new Set<(objectiveId: string, message: string) => void>();
  private sectorListeners = new Set<(sector: number) => void>();
  private stateSyncListeners = new Set<(snapshot: ClientGameSnapshot) => void>();
  private inputPaused = false;
  private snapshot: ClientGameSnapshot | null = null;

  public setSnapshot(snap: ClientGameSnapshot): void {
    this.snapshot = snap;
    this.stateSyncListeners.forEach((cb) => cb(snap));
  }

  public getSnapshot(): ClientGameSnapshot | null {
    return this.snapshot;
  }

  public setInputPaused(paused: boolean): void {
    this.inputPaused = paused;
  }

  public isInputPaused(): boolean {
    return this.inputPaused;
  }

  public openModal(modal: GameModalType | null): void {
    this.setInputPaused(modal !== null);
    this.modalListeners.forEach((cb) => cb(modal));
  }

  public onModal(cb: (modal: GameModalType | null) => void): () => void {
    this.modalListeners.add(cb);
    return () => this.modalListeners.delete(cb);
  }

  public setInteractionHint(hint: string | null): void {
    this.hintListeners.forEach((cb) => cb(hint));
  }

  public onHint(cb: (hint: string | null) => void): () => void {
    this.hintListeners.add(cb);
    return () => this.hintListeners.delete(cb);
  }

  public emitPickup(itemId: string, label: string): void {
    this.pickupListeners.forEach((cb) => cb(itemId, label));
  }

  public onPickup(cb: (itemId: string, label: string) => void): () => void {
    this.pickupListeners.add(cb);
    return () => this.pickupListeners.delete(cb);
  }

  public emitObjective(objectiveId: string, message: string): void {
    this.objectiveListeners.forEach((cb) => cb(objectiveId, message));
  }

  public onObjective(cb: (objectiveId: string, message: string) => void): () => void {
    this.objectiveListeners.add(cb);
    return () => this.objectiveListeners.delete(cb);
  }

  public requestSectorChange(sector: number): void {
    this.sectorListeners.forEach((cb) => cb(sector));
  }

  public onSectorChange(cb: (sector: number) => void): () => void {
    this.sectorListeners.add(cb);
    return () => this.sectorListeners.delete(cb);
  }

  public onStateSync(cb: (snapshot: ClientGameSnapshot) => void): () => void {
    this.stateSyncListeners.add(cb);
    return () => this.stateSyncListeners.delete(cb);
  }
}

export const gameBridge = new GameBridge();
