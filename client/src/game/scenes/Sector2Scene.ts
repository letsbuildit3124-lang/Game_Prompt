import { BaseLabScene } from './BaseLabScene';
import { ClientGameSnapshot, gameBridge } from '../gameBridge';
import { soundEngine } from '../soundEngine';

export class Sector2Scene extends BaseLabScene {
  private fragmentSprites: { id: string; sprite: Phaser.GameObjects.Image }[] = [];
  private workbenchSprite!: Phaser.GameObjects.Image;
  private diagTerminal!: Phaser.GameObjects.Image;
  private simTerminal!: Phaser.GameObjects.Image;
  private westDoor!: Phaser.GameObjects.Image;
  private eastDoor!: Phaser.GameObjects.Image;

  constructor() {
    super('Sector2Scene');
  }

  public create(): void {
    this.createBaseRoom(110, 264);

    // Workshop partitions
    this.addPartitionWall(360, 120);
    this.addPartitionWall(360, 168);
    this.addPartitionWall(600, 360);
    this.addPartitionWall(600, 408);

    // West Door -> back to Sector 1
    this.westDoor = this.add.image(34, 264, 'door_open').setDepth(6);
    this.addLabel(72, 215, '← SECTOR 01', '#94a3b8');
    this.interactables.push({
      id: 's2_west_door',
      x: 50,
      y: 264,
      getPrompt: () => '[E] Return to Sector 01',
      onInteract: () => {
        soundEngine.playDoorUnlock();
        gameBridge.requestSectorChange(1);
      },
    });

    // Collectible Workshop Modules (Product Brief + Audience Shard)
    const pickups = [
      { id: 's2_product_brief', label: 'Product Brief Module', x: 220, y: 120 },
      { id: 's2_audience_shard', label: 'Target Audience Shard', x: 480, y: 420 },
    ];
    this.fragmentSprites = pickups.map((p) => {
      const sp = this.add.image(p.x, p.y, 'data_fragment').setDepth(6);
      this.addLabel(p.x, p.y + 22, p.label.toUpperCase(), '#38bdf8');
      this.interactables.push({
        id: p.id,
        x: p.x,
        y: p.y,
        getPrompt: () => `[E] Collect ${p.label}`,
        onInteract: () => {
          if (!sp.visible) return;
          sp.setVisible(false);
          this.interactables = this.interactables.filter((i) => i.id !== p.id);
          soundEngine.playPickup();
          gameBridge.emitPickup(p.id, p.label);
        },
      });
      return { id: p.id, sprite: sp };
    });

    // Station 1: Diagnostic Terminal (Missing Component)
    this.diagTerminal = this.add.image(250, 340, 'terminal_active').setDepth(5);
    this.addLabel(250, 374, 'DIAGNOSTIC BAY', '#22d3ee');
    this.interactables.push({
      id: 's2_diag_term',
      x: 250,
      y: 340,
      getPrompt: () => '[E] Inspect Broken Interview Prompt',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm2-diagnose-missing-component',
          title: 'Workshop Diagnostic — Missing Prompt Component',
        });
      },
    });

    // Station 2: Prompt Assembly Machine (Workbench)
    this.workbenchSprite = this.add.image(470, 210, 'workbench').setDepth(5);
    this.addLabel(470, 248, 'ASSEMBLY MACHINE', '#2dd4bf');
    this.interactables.push({
      id: 's2_workbench',
      x: 470,
      y: 210,
      getPrompt: () => '[E] Operate Prompt Assembly Machine',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'workbench',
          challengeSlug: 'm2-assemble-prompt-workbench',
          title: 'Prompt Assembly Machine — Eco-Bottle Launch',
        });
      },
    });

    // Station 3: Campaign Simulation Terminal (Live Gemini)
    this.simTerminal = this.add.image(700, 170, 'terminal_broken').setDepth(5);
    this.addLabel(700, 204, 'CAMPAIGN SIMULATOR', '#fbbf24');
    this.interactables.push({
      id: 's2_sim_term',
      x: 700,
      y: 170,
      getPrompt: () => '[E] Repair & Simulate Marketing Prompt (Gemini)',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm2-repair-marketing-prompt',
          title: 'Campaign Simulation Terminal — Live Gemini',
        });
      },
    });

    // East Door -> Sector 3
    this.eastDoor = this.add.image(830, 264, 'door_locked').setDepth(6);
    this.addLabel(796, 215, 'SECTOR 03 →', '#94a3b8');
    this.interactables.push({
      id: 's2_east_door',
      x: 820,
      y: 264,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        return snap?.unlockedSectors.includes(3)
          ? '[E] Enter Sector 03: Advanced Prompt Arena'
          : 'Door Locked — Restore Instruction Engine to Unlock';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (snap?.unlockedSectors.includes(3)) {
          soundEngine.playDoorUnlock();
          gameBridge.requestSectorChange(3);
        } else {
          soundEngine.playError();
        }
      },
    });

    const initial = gameBridge.getSnapshot();
    if (initial) this.onSnapshotUpdated(initial);
  }

  protected onSnapshotUpdated(snap: ClientGameSnapshot): void {
    for (const f of this.fragmentSprites) {
      if (snap.inventory.includes(f.id)) {
        f.sprite.setVisible(false);
        this.interactables = this.interactables.filter((i) => i.id !== f.id);
      }
    }

    const diagDone = snap.completedChallengeSlugs.includes('m2-diagnose-missing-component');
    const wbDone = snap.completedChallengeSlugs.includes('m2-assemble-prompt-workbench');
    const simDone = snap.completedChallengeSlugs.includes('m2-repair-marketing-prompt');

    this.diagTerminal.setTexture(diagDone ? 'terminal_repaired' : 'terminal_active');
    this.simTerminal.setTexture(simDone ? 'terminal_repaired' : 'terminal_broken');
    this.setRoomLit(diagDone && wbDone && simDone);
    this.eastDoor.setTexture(snap.unlockedSectors.includes(3) ? 'door_open' : 'door_locked');
  }
}
