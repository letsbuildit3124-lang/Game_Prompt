import Phaser from 'phaser';

export function generateLabTextures(scene: Phaser.Scene): void {
  if (scene.textures.exists('floor_tile')) return;

  // 1. Floor tile (48x48 dark slate lab tile with subtle grid)
  const floor = scene.make.graphics({ x: 0, y: 0 });
  floor.fillStyle(0x0f172a, 1);
  floor.fillRect(0, 0, 48, 48);
  floor.lineStyle(1, 0x1e293b, 0.9);
  floor.strokeRect(0, 0, 48, 48);
  floor.fillStyle(0x162238, 0.5);
  floor.fillRect(2, 2, 44, 44);
  floor.generateTexture('floor_tile', 48, 48);
  floor.destroy();

  // 2. Lit floor tile (when sector power is restored)
  const floorLit = scene.make.graphics({ x: 0, y: 0 });
  floorLit.fillStyle(0x142136, 1);
  floorLit.fillRect(0, 0, 48, 48);
  floorLit.lineStyle(1, 0x1e3a5f, 0.8);
  floorLit.strokeRect(0, 0, 48, 48);
  floorLit.fillStyle(0x0d9488, 0.08);
  floorLit.fillRect(4, 4, 40, 40);
  floorLit.generateTexture('floor_lit', 48, 48);
  floorLit.destroy();

  // 3. Wall block (48x48)
  const wall = scene.make.graphics({ x: 0, y: 0 });
  wall.fillStyle(0x1e293b, 1);
  wall.fillRect(0, 0, 48, 48);
  wall.fillStyle(0x334155, 1);
  wall.fillRect(0, 0, 48, 12);
  wall.lineStyle(1, 0x475569, 0.8);
  wall.strokeRect(1, 1, 46, 46);
  wall.generateTexture('wall_tile', 48, 48);
  wall.destroy();

  // 4. Player Engineer Sprite (32x36)
  const player = scene.make.graphics({ x: 0, y: 0 });
  // Shadow
  player.fillStyle(0x000000, 0.35);
  player.fillEllipse(16, 32, 22, 8);
  // Suit body (lab coat / teal accent)
  player.fillStyle(0xe2e8f0, 1);
  player.fillRoundedRect(7, 14, 18, 16, 5);
  player.fillStyle(0x0d9488, 1);
  player.fillRect(11, 16, 10, 12);
  // Head & Visor
  player.fillStyle(0xf8fafc, 1);
  player.fillCircle(16, 10, 8);
  player.fillStyle(0x22d3ee, 1);
  player.fillRoundedRect(10, 7, 12, 5, 2);
  player.generateTexture('player_engineer', 32, 36);
  player.destroy();

  // 5. Power Cell (24x24)
  const cell = scene.make.graphics({ x: 0, y: 0 });
  cell.fillStyle(0x0f172a, 1);
  cell.fillRoundedRect(4, 2, 16, 20, 4);
  cell.lineStyle(2, 0x22d3ee, 1);
  cell.strokeRoundedRect(4, 2, 16, 20, 4);
  cell.fillStyle(0x2dd4bf, 1);
  cell.fillRect(7, 6, 10, 12);
  cell.generateTexture('power_cell', 24, 24);
  cell.destroy();

  // 6. Data Fragment / Module Pickup (24x24)
  const frag = scene.make.graphics({ x: 0, y: 0 });
  frag.fillStyle(0x1e293b, 1);
  frag.fillRoundedRect(2, 2, 20, 20, 4);
  frag.lineStyle(2, 0x38bdf8, 1);
  frag.strokeRoundedRect(2, 2, 20, 20, 4);
  frag.fillStyle(0x38bdf8, 0.9);
  frag.fillRect(6, 7, 12, 3);
  frag.fillRect(6, 13, 8, 3);
  frag.generateTexture('data_fragment', 24, 24);
  frag.destroy();

  // 7. Generator (56x56) - Offline & Active
  const genOff = scene.make.graphics({ x: 0, y: 0 });
  genOff.fillStyle(0x1e293b, 1);
  genOff.fillRoundedRect(2, 2, 52, 52, 8);
  genOff.lineStyle(2, 0xf59e0b, 0.9);
  genOff.strokeRoundedRect(2, 2, 52, 52, 8);
  genOff.fillStyle(0x451a03, 1);
  genOff.fillCircle(28, 28, 14);
  genOff.generateTexture('generator_off', 56, 56);
  genOff.destroy();

  const genOn = scene.make.graphics({ x: 0, y: 0 });
  genOn.fillStyle(0x0f172a, 1);
  genOn.fillRoundedRect(2, 2, 52, 52, 8);
  genOn.lineStyle(2, 0x10b981, 1);
  genOn.strokeRoundedRect(2, 2, 52, 52, 8);
  genOn.fillStyle(0x10b981, 0.85);
  genOn.fillCircle(28, 28, 14);
  genOn.generateTexture('generator_on', 56, 56);
  genOn.destroy();

  // 8. AI Terminal (44x44) - Broken, Active, Repaired
  const makeTerminal = (key: string, borderColor: number, screenColor: number) => {
    const t = scene.make.graphics({ x: 0, y: 0 });
    t.fillStyle(0x1e293b, 1);
    t.fillRoundedRect(2, 2, 40, 40, 6);
    t.lineStyle(2, borderColor, 1);
    t.strokeRoundedRect(2, 2, 40, 40, 6);
    t.fillStyle(screenColor, 0.9);
    t.fillRoundedRect(7, 7, 30, 20, 3);
    t.fillStyle(0x475569, 1);
    t.fillRect(10, 31, 24, 5);
    t.generateTexture(key, 44, 44);
    t.destroy();
  };

  makeTerminal('terminal_broken', 0xf43f5e, 0x4c0519);
  makeTerminal('terminal_active', 0x22d3ee, 0x083344);
  makeTerminal('terminal_repaired', 0x10b981, 0x064e3b);

  // 9. Workbench / AIVA Core (64x52)
  const wb = scene.make.graphics({ x: 0, y: 0 });
  wb.fillStyle(0x1e293b, 1);
  wb.fillRoundedRect(2, 2, 60, 48, 8);
  wb.lineStyle(2, 0x14b8a6, 1);
  wb.strokeRoundedRect(2, 2, 60, 48, 8);
  wb.fillStyle(0x0f172a, 1);
  wb.fillRect(8, 8, 48, 24);
  wb.fillStyle(0x2dd4bf, 0.8);
  wb.fillCircle(20, 20, 5);
  wb.fillCircle(32, 20, 5);
  wb.fillCircle(44, 20, 5);
  wb.generateTexture('workbench', 64, 52);
  wb.destroy();

  // 10. Door (20x64 vertical)
  const doorLocked = scene.make.graphics({ x: 0, y: 0 });
  doorLocked.fillStyle(0x334155, 1);
  doorLocked.fillRect(0, 0, 20, 64);
  doorLocked.fillStyle(0xf43f5e, 1);
  doorLocked.fillRect(7, 24, 6, 16);
  doorLocked.generateTexture('door_locked', 20, 64);
  doorLocked.destroy();

  const doorOpen = scene.make.graphics({ x: 0, y: 0 });
  doorOpen.fillStyle(0x064e3b, 0.5);
  doorOpen.fillRect(0, 0, 20, 64);
  doorOpen.fillStyle(0x10b981, 1);
  doorOpen.fillRect(7, 4, 6, 10);
  doorOpen.fillRect(7, 50, 6, 10);
  doorOpen.generateTexture('door_open', 20, 64);
  doorOpen.destroy();
}
