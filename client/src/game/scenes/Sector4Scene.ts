import { BaseLabScene } from './BaseLabScene';
import { ClientGameSnapshot, gameBridge } from '../gameBridge';
import { soundEngine } from '../soundEngine';

export class Sector4Scene extends BaseLabScene {
  private shardSprites: { id: string; sprite: Phaser.GameObjects.Image }[] = [];
  private detectiveDesk!: Phaser.GameObjects.Image;
  private debugTerminal!: Phaser.GameObjects.Image;
  private pipelineSequencer!: Phaser.GameObjects.Image;
  private humanGateTerm!: Phaser.GameObjects.Image;
  private aivaCore!: Phaser.GameObjects.Image;

  constructor() {
    super('Sector4Scene');
  }

  public create(): void {
    this.createBaseRoom(110, 264);

    // West Door -> Sector 3
    this.add.image(34, 264, 'door_open').setDepth(6);
    this.addLabel(72, 215, '← SECTOR 03', '#94a3b8');
    this.interactables.push({
      id: 's4_west_door',
      x: 50,
      y: 264,
      getPrompt: () => '[E] Return to Sector 03',
      onInteract: () => {
        soundEngine.playDoorUnlock();
        gameBridge.requestSectorChange(3);
      },
    });

    // Collectible Core Context Shards
    const shards = [
      { id: 's4_shard_1', label: 'Context Shard Alpha', x: 220, y: 120 },
      { id: 's4_shard_2', label: 'Context Shard Beta', x: 560, y: 420 },
    ];
    this.shardSprites = shards.map((s) => {
      const sp = this.add.image(s.x, s.y, 'data_fragment').setDepth(6);
      this.addLabel(s.x, s.y + 22, s.label.toUpperCase(), '#38bdf8');
      this.interactables.push({
        id: s.id,
        x: s.x,
        y: s.y,
        getPrompt: () => `[E] Recover ${s.label}`,
        onInteract: () => {
          if (!sp.visible) return;
          sp.setVisible(false);
          this.interactables = this.interactables.filter((i) => i.id !== s.id);
          soundEngine.playPickup();
          gameBridge.emitPickup(s.id, s.label);
        },
      });
      return { id: s.id, sprite: sp };
    });

    // Station 1: AI Investigation Desk (Prompt Detective)
    this.detectiveDesk = this.add.image(230, 380, 'terminal_active').setDepth(5);
    this.addLabel(230, 414, 'INVESTIGATION DESK', '#22d3ee');
    this.interactables.push({
      id: 's4_detective',
      x: 230,
      y: 380,
      getPrompt: () => '[E] Investigate Suspicious AI Report',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'detective',
          challengeSlug: 'm4-spot-hallucination',
          title: 'AI Quality Control — Investigation Desk',
        });
      },
    });

    // Station 2: Human Verification Gate
    this.humanGateTerm = this.add.image(380, 140, 'terminal_active').setDepth(5);
    this.addLabel(380, 174, 'VERIFICATION GATE', '#22d3ee');
    this.interactables.push({
      id: 's4_human_gate',
      x: 380,
      y: 140,
      getPrompt: () => '[E] Configure Human Verification Gate',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm4-human-verification',
          title: 'Responsible AI — Human Verification Gate',
        });
      },
    });

    // Station 3: Prompt Debugging Terminal (Anti-Hallucination Repair)
    this.debugTerminal = this.add.image(420, 350, 'terminal_broken').setDepth(5);
    this.addLabel(420, 384, 'GROUNDING DEBUGGER', '#f43f5e');
    this.interactables.push({
      id: 's4_debug_term',
      x: 420,
      y: 350,
      getPrompt: () => '[E] Debug Ungrounded Prompt (Gemini)',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm4-refine-weak-prompt',
          title: 'Prompt Debugger — Grounding & Uncertainty',
        });
      },
    });

    // Station 4: Pipeline Sequencer (Sequence Reconstruction Puzzle)
    this.pipelineSequencer = this.add.image(590, 150, 'workbench').setDepth(5);
    this.addLabel(590, 188, 'PIPELINE SEQUENCER', '#2dd4bf');
    this.interactables.push({
      id: 's4_sequencer',
      x: 590,
      y: 150,
      getPrompt: () => '[E] Reconstruct Prompt Processing Pipeline',
      onInteract: () => {
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'sequence',
          objectiveId: 's4_pipeline_sequenced',
          title: 'AIVA Core — Pipeline Sequence Reconstruction',
        });
      },
    });

    // Final Boss: AIVA CORE
    this.aivaCore = this.add.image(730, 264, 'generator_off').setDepth(6);
    this.addLabel(730, 304, 'AIVA CORE', '#fbbf24');
    this.interactables.push({
      id: 's4_aiva_core',
      x: 730,
      y: 264,
      getPrompt: () => {
        const snap = gameBridge.getSnapshot();
        const ready =
          snap?.completedChallengeSlugs.includes('m4-spot-hallucination') &&
          snap?.completedChallengeSlugs.includes('m4-human-verification') &&
          snap?.completedChallengeSlugs.includes('m4-refine-weak-prompt') &&
          snap?.completedObjectives.includes('s4_pipeline_sequenced');
        return ready
          ? '[E] Execute Final AIVA Core Restoration (Gemini)'
          : 'AIVA Core Locked — Complete Chamber Stations First';
      },
      onInteract: () => {
        const snap = gameBridge.getSnapshot();
        const ready =
          snap?.completedChallengeSlugs.includes('m4-spot-hallucination') &&
          snap?.completedChallengeSlugs.includes('m4-human-verification') &&
          snap?.completedChallengeSlugs.includes('m4-refine-weak-prompt') &&
          snap?.completedObjectives.includes('s4_pipeline_sequenced');
        if (!ready) {
          soundEngine.playError();
          return;
        }
        soundEngine.playTerminalOpen();
        gameBridge.openModal({
          type: 'terminal',
          challengeSlug: 'm4-final-boss-simulation',
          title: 'FINAL RESTORATION — AIVA CORE',
        });
      },
    });

    const initial = gameBridge.getSnapshot();
    if (initial) this.onSnapshotUpdated(initial);
  }

  protected onSnapshotUpdated(snap: ClientGameSnapshot): void {
    for (const s of this.shardSprites) {
      if (snap.inventory.includes(s.id)) {
        s.sprite.setVisible(false);
        this.interactables = this.interactables.filter((i) => i.id !== s.id);
      }
    }

    const detDone = snap.completedChallengeSlugs.includes('m4-spot-hallucination');
    const gateDone = snap.completedChallengeSlugs.includes('m4-human-verification');
    const debugDone = snap.completedChallengeSlugs.includes('m4-refine-weak-prompt');
    const bossDone = snap.completedChallengeSlugs.includes('m4-final-boss-simulation');

    this.detectiveDesk.setTexture(detDone ? 'terminal_repaired' : 'terminal_active');
    this.humanGateTerm.setTexture(gateDone ? 'terminal_repaired' : 'terminal_active');
    this.debugTerminal.setTexture(debugDone ? 'terminal_repaired' : 'terminal_broken');
    this.aivaCore.setTexture(bossDone ? 'generator_on' : 'generator_off');

    this.setRoomLit(bossDone);
  }
}
