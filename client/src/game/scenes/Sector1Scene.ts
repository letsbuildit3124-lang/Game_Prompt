import { BaseLabScene } from './BaseLabScene';
import { ClientGameSnapshot, gameBridge } from '../gameBridge';
import { soundEngine } from '../soundEngine';

export class Sector1Scene extends BaseLabScene {
  private cellSprites: { id: string; sprite: Phaser.GameObjects.Image }[] = [];
  private generatorSprite!: Phaser.GameObjects.Image;
  private termCircuit!: Phaser.GameObjects.Image;
  private termParser!: Phaser.GameObjects.Image;
  private termRepair!: Phaser.GameObjects.Image;
  private termContext!: Phaser.GameObjects.Image;
  private eastDoor!: Phaser.GameObjects.Image;

  constructor() {
    super('Sector1Scene');
  }

  public create(): void {
    this.createBaseRoom(110, 264);

    // Internal partition walls creating lab bays
    this.addPartitionWall(312, 120);
    this.addPartitionWall(312, 168);
    this.addPartitionWall(552, 360);
    this.addPartitionWall(552, 408);

    // AIVA Damaged Briefing Terminal (west wall)
    this.add.image(110, 110, 'terminal_active').setDepth(5);
    this.addLabel(110, 144, 'AIVA COMMS', '#22d3ee');
    this.interactables.push({
      id: 's1_aiva_comms',
      x: 110,
      y: 110,
      getPrompt: () => '[E] Access AIVA Emergency Comms',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'aiva_briefing',
          title: 'AIVA — Sector 01 Emergency Transmission',
          message:
            'Engineer, welcome to the AI Foundation Sector. Power has failed! Locate the 3 missing Power Cells scattered in this room, insert them into the Main Generator, and then repair the 3 malfunctioning AI Terminals to restore my basic interpretation core.',
        });
      },
    });

    // 3 Collectible Power Cells
    const cellPositions = [
      { id: 's1_cell_1', x: 210, y: 420 },
      { id: 's1_cell_2', x: 430, y: 110 },
      { id: 's1_cell_3', x: 740, y: 420 },
    ];
    this.cellSprites = cellPositions.map((pos) => {
      const sp = this.add.image(pos.x, pos.y, 'power_cell').setDepth(6);
      this.interactables.push({
        id: pos.id,
        x: pos.x,
        y: pos.y,
        getPrompt: () => '[E] Collect Power Cell',
        onInteract: () => {
          if (!sp.visible) return;
          sp.setVisible(false);
          this.interactables = this.interactables.filter((i) => i.id !== pos.id);
          soundEngine.playPickup();
          gameBridge.emitPickup(pos.id, 'Power Cell');
        },
      });
      return { id: pos.id, sprite: sp };
    });

    // Main Power Generator
    this.generatorSprite = this.add.image(230, 264, 'generator_off').setDepth(5);
    this.addLabel(230, 304, 'GENERATOR', '#fbbf24');
    this.interactables.push({
      id: 's1_generator',
      x: 230,
      y: 264,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        if (snap?.completedObjectives.includes('s1_power_restored')) {
          return 'Generator Online (Power Restored)';
        }
        const cells = (snap?.inventory ?? []).filter((i) => i.startsWith('s1_cell_')).length;
        return cells >= 3
          ? '[E] Insert 3 Power Cells to Restore Sector Power'
          : `Generator Offline (${cells}/3 Power Cells collected)`;
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap || snap.completedObjectives.includes('s1_power_restored')) return;
        const cells = snap.inventory.filter((i) => i.startsWith('s1_cell_')).length;
        if (cells >= 3) {
          soundEngine.playMachineActivate();
          gameBridge.emitObjective('s1_power_restored', 'Sector 01 Power Generator Online!');
        } else {
          soundEngine.playError();
        }
      },
    });

    // Terminal 1: Circuit & Concept Link Puzzle
    this.termCircuit = this.add.image(440, 220, 'terminal_broken').setDepth(5);
    this.addLabel(440, 252, 'CORE CONCEPTS', '#f43f5e');
    this.interactables.push({
      id: 's1_term_circuit',
      x: 440,
      y: 220,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          return 'Terminal Offline — Restore Generator Power First';
        }
        return '[E] Calibrate AI Core Circuit';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          soundEngine.playError();
          return;
        }
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'circuit',
          objectiveId: 's1_circuit_calibrated',
          title: 'AI Core Circuit Calibration',
        });
      },
    });

    // Terminal 1B: Parser Diagnostic Terminal (Identify Vague Prompt)
    this.termParser = this.add.image(400, 390, 'terminal_broken').setDepth(5);
    this.addLabel(400, 422, 'PARSER LOGS', '#f43f5e');
    this.interactables.push({
      id: 's1_term_parser',
      x: 400,
      y: 390,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          return 'Terminal Offline — Restore Generator Power First';
        }
        return '[E] Inspect Failing Parser Logs';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          soundEngine.playError();
          return;
        }
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm1-identify-vague-prompt',
          title: 'Terminal 01B — Parser Log Diagnostics',
        });
      },
    });

    // Terminal 2: Prompt Repair (Gemini Evaluated)
    this.termRepair = this.add.image(660, 150, 'terminal_broken').setDepth(5);
    this.addLabel(660, 182, 'PROMPT REPAIR', '#f43f5e');
    this.interactables.push({
      id: 's1_term_repair',
      x: 660,
      y: 150,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          return 'Terminal Offline — Restore Generator Power First';
        }
        return '[E] Repair Explanation Terminal (Gemini)';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          soundEngine.playError();
          return;
        }
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm1-improve-unclear-prompt',
          title: 'Terminal 02 — Repair Explanation Module',
        });
      },
    });

    // Terminal 3: Context Calibration
    this.termContext = this.add.image(710, 280, 'terminal_broken').setDepth(5);
    this.addLabel(710, 312, 'CONTEXT NODE', '#f43f5e');
    this.interactables.push({
      id: 's1_term_context',
      x: 710,
      y: 280,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          return 'Terminal Offline — Restore Generator Power First';
        }
        return '[E] Inspect Context Calibration Node';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (!snap?.completedObjectives.includes('s1_power_restored')) {
          soundEngine.playError();
          return;
        }
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm1-why-context-matters',
          title: 'Terminal 03 — Context Injection Node',
        });
      },
    });

    // East Door -> Sector 2
    this.eastDoor = this.add.image(830, 264, 'door_locked').setDepth(6);
    this.addLabel(802, 215, 'SECTOR 02 →', '#94a3b8');
    this.interactables.push({
      id: 's1_east_door',
      x: 820,
      y: 264,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        return snap?.unlockedSectors.includes(2)
          ? '[E] Enter Sector 02: Prompt Workshop'
          : 'Door Locked — Repair Terminals to Unlock Sector 02';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        if (snap?.unlockedSectors.includes(2)) {
          soundEngine.playDoorUnlock();
          gameBridge.requestSectorChange(2);
        } else {
          soundEngine.playError();
        }
      },
    });

    const initial = gameBridge.getSnapshot();
    if (initial) this.onSnapshotUpdated(initial);
  }

  protected onSnapshotUpdated(snap: ClientGameSnapshot): void {
    // Hide already collected cells
    for (const c of this.cellSprites) {
      if (snap.inventory.includes(c.id)) {
        c.sprite.setVisible(false);
        this.interactables = this.interactables.filter((i) => i.id !== c.id);
      }
    }

    const powerOn = snap.completedObjectives.includes('s1_power_restored');
    this.setRoomLit(powerOn);
    this.generatorSprite.setTexture(powerOn ? 'generator_on' : 'generator_off');

    const circuitDone =
      snap.completedObjectives.includes('s1_circuit_calibrated') ||
      snap.completedChallengeSlugs.includes('m1-match-ai-concepts');
    const parserDone = snap.completedChallengeSlugs.includes('m1-identify-vague-prompt');
    const repairDone = snap.completedChallengeSlugs.includes('m1-improve-unclear-prompt');
    const contextDone = snap.completedChallengeSlugs.includes('m1-why-context-matters');

    this.termCircuit.setTexture(
      circuitDone ? 'terminal_repaired' : powerOn ? 'terminal_active' : 'terminal_broken'
    );
    this.termParser.setTexture(
      parserDone ? 'terminal_repaired' : powerOn ? 'terminal_active' : 'terminal_broken'
    );
    this.termRepair.setTexture(
      repairDone ? 'terminal_repaired' : powerOn ? 'terminal_active' : 'terminal_broken'
    );
    this.termContext.setTexture(
      contextDone ? 'terminal_repaired' : powerOn ? 'terminal_active' : 'terminal_broken'
    );

    this.eastDoor.setTexture(snap.unlockedSectors.includes(2) ? 'door_open' : 'door_locked');
  }
}
