import { BaseLabScene } from './BaseLabScene';
import { ClientGameSnapshot, gameBridge } from '../gameBridge';
import { soundEngine } from '../soundEngine';

export class Sector3Scene extends BaseLabScene {
  private fragSprites: { id: string; sprite: Phaser.GameObjects.Image }[] = [];
  private chamberATerm!: Phaser.GameObjects.Image;
  private chamberBTerm!: Phaser.GameObjects.Image;
  private chamberCTerm!: Phaser.GameObjects.Image;
  private techniqueTerm!: Phaser.GameObjects.Image;
  private eastDoor!: Phaser.GameObjects.Image;

  constructor() {
    super('Sector3Scene');
  }

  public create(): void {
    this.createBaseRoom(110, 264);

    // Three experimental chamber dividers
    this.addPartitionWall(312, 120);
    this.addPartitionWall(312, 168);
    this.addPartitionWall(552, 120);
    this.addPartitionWall(552, 168);

    // West Door -> Sector 2
    this.add.image(34, 264, 'door_open').setDepth(6);
    this.addLabel(72, 215, '← SECTOR 02', '#94a3b8');
    this.interactables.push({
      id: 's3_west_door',
      x: 50,
      y: 264,
      getPrompt: () => '[E] Return to Sector 02',
      onInteract: () => {
        soundEngine.playDoorUnlock();
        gameBridge.requestSectorChange(2);
      },
    });

    // Few-Shot Example Data Fragments
    const frags = [
      { id: 's3_ex_frag_1', label: 'Few-Shot Example #1', x: 430, y: 410 },
      { id: 's3_ex_frag_2', label: 'Few-Shot Example #2', x: 640, y: 410 },
    ];
    this.fragSprites = frags.map((f) => {
      const sp = this.add.image(f.x, f.y, 'data_fragment').setDepth(6);
      this.addLabel(f.x, f.y + 22, f.label.toUpperCase(), '#38bdf8');
      this.interactables.push({
        id: f.id,
        x: f.x,
        y: f.y,
        getPrompt: () => `[E] Collect ${f.label}`,
        onInteract: () => {
          if (!sp.visible) return;
          sp.setVisible(false);
          this.interactables = this.interactables.filter((i) => i.id !== f.id);
          soundEngine.playPickup();
          gameBridge.emitPickup(f.id, f.label);
        },
      });
      return { id: f.id, sprite: sp };
    });

    // Technique Selector Terminal
    this.techniqueTerm = this.add.image(190, 390, 'terminal_active').setDepth(5);
    this.addLabel(190, 424, 'STRATEGY MATRIX', '#22d3ee');
    this.interactables.push({
      id: 's3_tech_term',
      x: 190,
      y: 390,
      getPrompt: () => '[E] Configure Ticket Classification Strategy',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm3-select-technique',
          title: 'Arena Strategy Matrix — Technique Selection',
        });
      },
    });

    // Chamber A: Role-Based Simulation
    this.chamberATerm = this.add.image(200, 140, 'terminal_broken').setDepth(5);
    this.addLabel(200, 174, 'CHAMBER A: ROLE-BASED', '#2dd4bf');
    this.interactables.push({
      id: 's3_chamber_a',
      x: 200,
      y: 140,
      getPrompt: () => '[E] Enter Chamber A: Role-Based Tutor',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm3-role-based-education',
          title: 'Chamber A — Role-Based Prompting',
        });
      },
    });

    // Chamber B: Few-Shot Simulation
    this.chamberBTerm = this.add.image(432, 140, 'terminal_broken').setDepth(5);
    this.addLabel(432, 174, 'CHAMBER B: FEW-SHOT', '#2dd4bf');
    this.interactables.push({
      id: 's3_chamber_b',
      x: 432,
      y: 140,
      getPrompt: () => '[E] Enter Chamber B: Few-Shot Classifier',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm3-few-shot-content',
          title: 'Chamber B — Few-Shot Prompting',
        });
      },
    });

    // Chamber C: Structured Business Simulation (Live Gemini)
    this.chamberCTerm = this.add.image(680, 140, 'terminal_broken').setDepth(5);
    this.addLabel(680, 174, 'CHAMBER C: STRUCTURED', '#fbbf24');
    this.interactables.push({
      id: 's3_chamber_c',
      x: 680,
      y: 140,
      getPrompt: () => '[E] Enter Chamber C: Live Business Terminal (Gemini)',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm3-structured-business-prompt',
          title: 'Chamber C — Structured Prompt Simulator',
        });
      },
    });

    // East Door -> Sector 4
    this.eastDoor = this.add.image(830, 264, 'door_locked').setDepth(6);
    this.addLabel(796, 215, 'SECTOR 04 →', '#94a3b8');
    this.interactables.push({
      id: 's3_east_door',
      x: 820,
      y: 264,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        return snap?.unlockedSectors.includes(4)
          ? '[E] Enter Sector 04: Quality Control Chamber'
          : 'Door Locked — Restore All Arena Chambers to Unlock';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (snap?.unlockedSectors.includes(4)) {
          soundEngine.playDoorUnlock();
          gameBridge.requestSectorChange(4);
        } else {
          soundEngine.playError();
        }
      },
    });

    const initial = gameBridge.getSnapshot();
    if (initial) this.onSnapshotUpdated(initial);
  }

  protected onSnapshotUpdated(snap: ClientGameSnapshot): void {
    for (const f of this.fragSprites) {
      if (snap.inventory.includes(f.id)) {
        f.sprite.setVisible(false);
        this.interactables = this.interactables.filter((i) => i.id !== f.id);
      }
    }

    const techDone = snap.completedChallengeSlugs.includes('m3-select-technique');
    const aDone = snap.completedChallengeSlugs.includes('m3-role-based-education');
    const bDone = snap.completedChallengeSlugs.includes('m3-few-shot-content');
    const cDone = snap.completedChallengeSlugs.includes('m3-structured-business-prompt');

    this.techniqueTerm.setTexture(techDone ? 'terminal_repaired' : 'terminal_active');
    this.chamberATerm.setTexture(aDone ? 'terminal_repaired' : 'terminal_broken');
    this.chamberBTerm.setTexture(bDone ? 'terminal_repaired' : 'terminal_broken');
    this.chamberCTerm.setTexture(cDone ? 'terminal_repaired' : 'terminal_broken');

    this.setRoomLit(techDone && aDone && bDone && cDone);
    this.eastDoor.setTexture(snap.unlockedSectors.includes(4) ? 'door_open' : 'door_locked');
  }
}
