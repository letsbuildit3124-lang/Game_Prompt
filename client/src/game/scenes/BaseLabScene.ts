import Phaser from 'phaser';
import { generateLabTextures } from '../labTextures';
import { soundEngine } from '../soundEngine';
import { ClientGameSnapshot, gameBridge } from '../gameBridge';

export interface Interactable {
  id: string;
  x: number;
  y: number;
  getPrompt: () => string;
  onInteract: () => void;
}

export abstract class BaseLabScene extends Phaser.Scene {
  protected player!: Phaser.Physics.Arcade.Sprite;
  protected walls!: Phaser.Physics.Arcade.StaticGroup;
  protected floorTiles: Phaser.GameObjects.Image[] = [];
  protected interactables: Interactable[] = [];
  protected cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  protected keyW!: Phaser.Input.Keyboard.Key;
  protected keyA!: Phaser.Input.Keyboard.Key;
  protected keyS!: Phaser.Input.Keyboard.Key;
  protected keyD!: Phaser.Input.Keyboard.Key;
  protected keyE!: Phaser.Input.Keyboard.Key;
  protected keySpace!: Phaser.Input.Keyboard.Key;
  protected keyEsc!: Phaser.Input.Keyboard.Key;

  protected floatingPrompt!: Phaser.GameObjects.Text;
  protected unsubscribeSync?: () => void;

  protected readonly roomWidth = 864;
  protected readonly roomHeight = 528;

  protected createBaseRoom(spawnX = 120, spawnY = 264): void {
    generateLabTextures(this);

    this.floorTiles = [];
    for (let x = 24; x < this.roomWidth; x += 48) {
      for (let y = 24; y < this.roomHeight; y += 48) {
        const tile = this.add.image(x, y, 'floor_tile').setDepth(0);
        this.floorTiles.push(tile);
      }
    }

    this.walls = this.physics.add.staticGroup();
    // Perimeter walls (48px grid)
    for (let x = 24; x < this.roomWidth; x += 48) {
      this.walls.create(x, 24, 'wall_tile');
      this.walls.create(x, this.roomHeight - 24, 'wall_tile');
    }
    for (let y = 72; y < this.roomHeight - 24; y += 48) {
      this.walls.create(24, y, 'wall_tile');
      this.walls.create(this.roomWidth - 24, y, 'wall_tile');
    }

    this.player = this.physics.add.sprite(spawnX, spawnY, 'player_engineer').setDepth(10);
    this.player.setCollideWorldBounds(true);
    this.player.setSize(18, 18);
    this.player.setOffset(7, 14);

    this.physics.add.collider(this.player, this.walls);

    this.floatingPrompt = this.add
      .text(0, 0, '[E]', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '11px',
        color: '#2dd4bf',
        backgroundColor: '#0B1220',
        padding: { x: 6, y: 3 },
      })
      .setDepth(30)
      .setOrigin(0.5)
      .setVisible(false);

    const kb = this.input.keyboard!;
    kb.disableGlobalCapture();
    this.cursors = kb.createCursorKeys();
    kb.disableGlobalCapture();
    this.keyW = kb.addKey(Phaser.Input.Keyboard.KeyCodes.W, false);
    this.keyA = kb.addKey(Phaser.Input.Keyboard.KeyCodes.A, false);
    this.keyS = kb.addKey(Phaser.Input.Keyboard.KeyCodes.S, false);
    this.keyD = kb.addKey(Phaser.Input.Keyboard.KeyCodes.D, false);
    this.keyE = kb.addKey(Phaser.Input.Keyboard.KeyCodes.E, false);
    this.keySpace = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE, false);
    this.keyEsc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC, false);

    this.unsubscribeSync = gameBridge.onStateSync((snap) => {
      this.onSnapshotUpdated(snap);
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.unsubscribeSync?.();
      gameBridge.setInteractionHint(null);
    });
  }

  protected setRoomLit(lit: boolean): void {
    const tex = lit ? 'floor_lit' : 'floor_tile';
    for (const tile of this.floorTiles) {
      tile.setTexture(tex);
    }
  }

  protected addPartitionWall(x: number, y: number): void {
    this.walls.create(x, y, 'wall_tile');
  }

  protected addLabel(x: number, y: number, text: string, color = '#94a3b8'): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, text, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        color,
        backgroundColor: '#0B1220cc',
        padding: { x: 4, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(20);
  }

  protected abstract onSnapshotUpdated(snap: ClientGameSnapshot): void;

  public update(): void {
    if (!this.player || !this.player.body) return;

    if (Phaser.Input.Keyboard.JustDown(this.keyEsc)) {
      if (gameBridge.isInputPaused()) {
        gameBridge.openModal(null);
      } else {
        gameBridge.openModal({ type: 'pause' });
      }
      return;
    }

    // Pause movement & keyboard while player is typing in an overlay modal
    if (gameBridge.isInputPaused()) {
      this.player.setVelocity(0, 0);
      if (this.input.keyboard && this.input.keyboard.enabled) {
        this.input.keyboard.resetKeys();
        this.input.keyboard.enabled = false;
      }
      return;
    }
    if (this.input.keyboard && !this.input.keyboard.enabled) {
      this.input.keyboard.enabled = true;
      this.input.keyboard.resetKeys();
    }

    const speed = 230;
    let vx = 0;
    let vy = 0;

    if (this.cursors.left.isDown || this.keyA.isDown) vx -= 1;
    if (this.cursors.right.isDown || this.keyD.isDown) vx += 1;
    if (this.cursors.up.isDown || this.keyW.isDown) vy -= 1;
    if (this.cursors.down.isDown || this.keyS.isDown) vy += 1;

    if (vx !== 0 && vy !== 0) {
      vx *= Math.SQRT1_2;
      vy *= Math.SQRT1_2;
    }

    this.player.setVelocity(vx * speed, vy * speed);
    if (vx !== 0 || vy !== 0) {
      soundEngine.playFootstep();
    }

    // Nearest interactable check
    let nearest: Interactable | null = null;
    let minDist = 66;
    for (const item of this.interactables) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.x, item.y);
      if (d < minDist) {
        minDist = d;
        nearest = item;
      }
    }

    if (nearest) {
      const prompt = nearest.getPrompt();
      this.floatingPrompt.setText('[E] Interact');
      this.floatingPrompt.setPosition(nearest.x, nearest.y - 34);
      this.floatingPrompt.setVisible(true);
      gameBridge.setInteractionHint(prompt);

      if (
        Phaser.Input.Keyboard.JustDown(this.keyE) ||
        Phaser.Input.Keyboard.JustDown(this.keySpace)
      ) {
        nearest.onInteract();
      }
    } else {
      this.floatingPrompt.setVisible(false);
      gameBridge.setInteractionHint(null);
    }
  }
}
