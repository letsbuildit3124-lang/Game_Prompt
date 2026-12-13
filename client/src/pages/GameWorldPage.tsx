import { useCallback, useEffect, useRef, useState } from 'react';
import Phaser from 'phaser';
import {
  Award,
  Backpack,
  Bot,
  CheckCircle2,
  Compass,
  Lock,
  Pause,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { api } from '../services/api';
import {
  ClientGameSnapshot,
  GameModalType,
  gameBridge,
} from '../game/gameBridge';
import { soundEngine } from '../game/soundEngine';
import { Sector1Scene } from '../game/scenes/Sector1Scene';
import { Sector2Scene } from '../game/scenes/Sector2Scene';
import { Sector3Scene } from '../game/scenes/Sector3Scene';
import { Sector4Scene } from '../game/scenes/Sector4Scene';
import { CircuitPuzzleModal } from '../components/game/modals/CircuitPuzzleModal';
import { SequencePuzzleModal } from '../components/game/modals/SequencePuzzleModal';
import { TerminalModal } from '../components/game/modals/TerminalModal';
import { PickupLessonModal } from '../components/game/modals/PickupLessonModal';
import { PICKUP_LESSONS } from '../game/pickupLessons';

interface GameStateApiResponse {
  gameState: {
    currentSector: number;
    playerPosition: { x: number; y: number };
    inventory: string[];
    completedObjectives: string[];
    soundEnabled: boolean;
  };
  totalXp: number;
  level: number;
  missionsCompleted: number;
  unlockedSectors: number[];
  completedChallengeSlugs: string[];
  certificateId: string | null;
}

const SECTOR_TITLES: Record<number, string> = {
  1: 'SECTOR 01 — AI FOUNDATION LAB',
  2: 'SECTOR 02 — PROMPT ENGINEERING WORKSHOP',
  3: 'SECTOR 03 — ADVANCED PROMPT ARENA',
  4: 'SECTOR 04 — AI QUALITY CONTROL CHAMBER',
};

const SCENE_KEYS: Record<number, string> = {
  1: 'Sector1Scene',
  2: 'Sector2Scene',
  3: 'Sector3Scene',
  4: 'Sector4Scene',
};

export function GameWorldPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const phaserRef = useRef<Phaser.Game | null>(null);

  const [snapshot, setSnapshot] = useState<ClientGameSnapshot | null>(null);
  const [activeModal, setActiveModal] = useState<GameModalType | null>(null);
  const [interactionHint, setInteractionHint] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3500);
  }, []);

  const loadGameState = useCallback(async () => {
    const res = await api.get<GameStateApiResponse>('/game/state');
    const snap: ClientGameSnapshot = {
      currentSector: res.gameState.currentSector,
      playerPosition: res.gameState.playerPosition,
      inventory: res.gameState.inventory,
      completedObjectives: res.gameState.completedObjectives,
      completedChallengeSlugs: res.completedChallengeSlugs,
      unlockedSectors: res.unlockedSectors,
      totalXp: res.totalXp,
      level: res.level,
      missionsCompleted: res.missionsCompleted,
      soundEnabled: res.gameState.soundEnabled,
      certificateId: res.certificateId,
    };
    soundEngine.setEnabled(snap.soundEnabled);
    setSnapshot(snap);
    gameBridge.setSnapshot(snap);
    return snap;
  }, []);

  // Initial state load + Phaser mount
  useEffect(() => {
    let mounted = true;
    loadGameState()
      .then((snap) => {
        if (!mounted || !containerRef.current || phaserRef.current) return;

        const game = new Phaser.Game({
          type: Phaser.AUTO,
          width: 864,
          height: 528,
          parent: containerRef.current,
          backgroundColor: '#0B1220',
          physics: {
            default: 'arcade',
            arcade: { debug: false },
          },
          scale: {
            mode: Phaser.Scale.FIT,
            autoCenter: Phaser.Scale.CENTER_BOTH,
          },
          scene: [Sector1Scene, Sector2Scene, Sector3Scene, Sector4Scene],
        });

        phaserRef.current = game;
        game.events.once(Phaser.Core.Events.READY, () => {
          const targetKey = SCENE_KEYS[snap.currentSector] || 'Sector1Scene';
          if (targetKey !== 'Sector1Scene') {
            game.scene.start(targetKey);
          }
        });
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
      phaserRef.current?.destroy(true);
      phaserRef.current = null;
    };
  }, [loadGameState]);

  // Subscribe to Phaser bridge events & Escape key when modal is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && gameBridge.isInputPaused()) {
        gameBridge.openModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);

    const unsubModal = gameBridge.onModal((modal) => setActiveModal(modal));
    const unsubHint = gameBridge.onHint((hint) => setInteractionHint(hint));

    const unsubPickup = gameBridge.onPickup((itemId, label) => {
      const current = gameBridge.getSnapshot();
      if (!current) return;
      const updatedInv = Array.from(new Set([...current.inventory, itemId]));

      // Optimistically update local state & open lesson modal immediately (0ms delay)
      const optimisticSnap: ClientGameSnapshot = {
        ...current,
        inventory: updatedInv,
      };
      setSnapshot(optimisticSnap);
      gameBridge.setSnapshot(optimisticSnap);
      showToast(`Collected: ${label}`);

      if (PICKUP_LESSONS[itemId]) {
        gameBridge.openModal({ type: 'lesson', itemId });
      }

      // Persist checkpoint in the background without blocking UI
      api
        .post('/game/checkpoint', { inventory: updatedInv })
        .catch(() => {
          // Will reconcile on next state sync if needed
        });
    });

    const unsubObjective = gameBridge.onObjective(async (objectiveId, message) => {
      const res = await api.post<{ xpAwarded: number }>('/game/checkpoint', {
        completedObjective: objectiveId,
      });
      await loadGameState();
      showToast(res.xpAwarded > 0 ? `${message} (+${res.xpAwarded} XP)` : message);
    });

    const unsubSector = gameBridge.onSectorChange(async (sector) => {
      await api.post('/game/checkpoint', { currentSector: sector });
      await loadGameState();
      const game = phaserRef.current;
      if (game) {
        for (const s of game.scene.getScenes(true)) {
          s.scene.stop();
        }
        game.scene.start(SCENE_KEYS[sector] || 'Sector1Scene');
      }
      showToast(`Entered ${SECTOR_TITLES[sector]}`);
    });

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      unsubModal();
      unsubHint();
      unsubPickup();
      unsubObjective();
      unsubSector();
    };
  }, [loadGameState, showToast]);

  const toggleSound = async () => {
    if (!snapshot) return;
    const next = !snapshot.soundEnabled;
    soundEngine.setEnabled(next);
    await api.post('/game/checkpoint', { soundEnabled: next });
    await loadGameState();
  };

  const getObjectiveText = (): string => {
    if (!snapshot) return 'Loading facility telemetry...';
    const sec = snapshot.currentSector;
    if (sec === 1) {
      if (!snapshot.completedObjectives.includes('s1_power_restored')) {
        const cells = snapshot.inventory.filter((i) => i.startsWith('s1_cell_')).length;
        return cells < 3
          ? `Explore Sector 01 to collect Power Cells (${cells}/3)`
          : 'Bring the 3 Power Cells to the Main Generator';
      }
      if (!snapshot.unlockedSectors.includes(2)) {
        return 'Repair the AI Terminals & Calibrate the Core Circuit to unlock Sector 02';
      }
      return 'Sector 01 Restored! Walk to the East Door [E] to enter Sector 02';
    }
    if (sec === 2) {
      return snapshot.unlockedSectors.includes(3)
        ? 'Instruction Engine Restored! Proceed East [E] to Sector 03'
        : 'Collect workshop modules, operate the Assembly Machine & Campaign Simulator';
    }
    if (sec === 3) {
      return snapshot.unlockedSectors.includes(4)
        ? 'Reasoning Interface Restored! Proceed East [E] to Sector 04'
        : 'Complete Chambers A, B (collect Few-Shot fragments), C & Strategy Matrix';
    }
    if (snapshot.missionsCompleted >= 4) {
      return 'AIVA Fully Restored! Claim your Certified Prompt Engineer Certificate.';
    }
    return 'Investigate report, debug grounding, sequence pipeline & restore AIVA Core';
  };

  return (
    <AppShell>
      <div className="space-y-4">
        {/* Minimal Top Game HUD */}
        <div className="rounded-2xl border border-slate-800 bg-[#0B1220] text-slate-100 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 border border-teal-500/30 text-teal-300">
              <Compass size={17} />
            </span>
            <div>
              <p className="font-mono text-xs font-bold text-teal-300">
                {SECTOR_TITLES[snapshot?.currentSector ?? 1]}
              </p>
              <p className="text-xs text-slate-300">{getObjectiveText()}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono">
              <span className="text-teal-300 font-bold">{snapshot?.totalXp ?? 0} XP</span>
              <span className="text-slate-500 mx-1.5">•</span>
              <span className="text-slate-300">Lvl {snapshot?.level ?? 1}</span>
            </div>

            <div className="rounded-lg border border-slate-800 bg-slate-900 px-3 py-1.5 font-mono flex items-center gap-1.5">
              <Backpack size={13} className="text-cyan-400" />
              <span>{snapshot?.inventory.length ?? 0} Items</span>
            </div>

            {snapshot?.certificateId && (
              <Link
                to="/certificate"
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-500"
              >
                <Award size={13} />
                Certificate
              </Link>
            )}

            <button
              type="button"
              onClick={toggleSound}
              aria-label={snapshot?.soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
            >
              {snapshot?.soundEnabled ? <Volume2 size={15} /> : <VolumeX size={15} />}
            </button>

            <button
              type="button"
              onClick={() => gameBridge.openModal({ type: 'pause' })}
              aria-label="Pause game"
              className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:text-white"
            >
              <Pause size={15} />
            </button>
          </div>
        </div>

        {/* Sector Quick-Travel Bar */}
        <div className="flex flex-wrap items-center gap-2">
          {[1, 2, 3, 4].map((sec) => {
            const unlocked = snapshot?.unlockedSectors.includes(sec);
            const active = snapshot?.currentSector === sec;
            const completed = (snapshot?.missionsCompleted ?? 0) >= sec;
            return (
              <button
                key={sec}
                type="button"
                disabled={!unlocked}
                onClick={() => unlocked && gameBridge.requestSectorChange(sec)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors ${
                  active
                    ? 'border-teal-600 bg-teal-700 text-white font-semibold'
                    : unlocked
                      ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                      : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {completed ? (
                  <CheckCircle2 size={12} className={active ? 'text-white' : 'text-emerald-600'} />
                ) : !unlocked ? (
                  <Lock size={12} />
                ) : null}
                Sector 0{sec}
              </button>
            );
          })}
        </div>

        {/* Main 2D Phaser Game Canvas */}
        <div className="relative rounded-2xl border-2 border-slate-800 bg-[#0B1220] overflow-hidden shadow-lg">
          {loading && (
            <div className="h-[528px] flex items-center justify-center text-sm font-mono text-teal-300">
              Initializing PROMPT QUEST Research Facility...
            </div>
          )}
          <div ref={containerRef} className="w-full flex justify-center" />

          {/* Toast Notification */}
          {toast && (
            <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 rounded-xl border border-teal-400/50 bg-[#0B1220]/95 px-4 py-2 text-xs font-mono font-semibold text-teal-300 shadow-lg">
              {toast}
            </div>
          )}

          {/* Bottom Interaction Prompt Bar */}
          <div className="border-t border-slate-800 bg-[#0B1220] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
            <span className={interactionHint ? 'text-teal-300 font-semibold' : 'text-slate-400'}>
              {interactionHint || 'Explore the sector — approach glowing terminals or objects'}
            </span>
            <span className="text-slate-500">
              WASD / Arrows: Move • E / Space: Interact • Esc: Pause
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Game Modals */}
      {activeModal?.type === 'circuit' && (
        <CircuitPuzzleModal
          title={activeModal.title}
          onClose={() => gameBridge.openModal(null)}
          onCompleted={() => {
            loadGameState();
            showToast('AI Core Circuit Calibrated!');
          }}
        />
      )}

      {activeModal?.type === 'sequence' && (
        <SequencePuzzleModal
          title={activeModal.title}
          objectiveId={activeModal.objectiveId}
          onClose={() => gameBridge.openModal(null)}
          onCompleted={() => {
            loadGameState();
            showToast('Pipeline Sequencer Synchronized!');
          }}
        />
      )}

      {(activeModal?.type === 'terminal' ||
        activeModal?.type === 'workbench' ||
        activeModal?.type === 'detective') && (
        <TerminalModal
          mode={activeModal.type}
          challengeSlug={activeModal.challengeSlug}
          title={activeModal.title}
          onClose={() => gameBridge.openModal(null)}
          onChallengeCompleted={() => {
            loadGameState();
          }}
        />
      )}

      {activeModal?.type === 'lesson' && PICKUP_LESSONS[activeModal.itemId] && (
        <PickupLessonModal
          lesson={PICKUP_LESSONS[activeModal.itemId]}
          onClose={() => gameBridge.openModal(null)}
        />
      )}

      {activeModal?.type === 'aiva_briefing' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-2xl border border-teal-500/40 bg-[#0B1220] text-slate-100 p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-2.5 text-teal-300 font-mono text-sm font-bold">
              <Bot size={18} />
              {activeModal.title}
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">{activeModal.message}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => gameBridge.openModal(null)}
                className="rounded-xl bg-teal-600 px-5 py-2 text-xs font-semibold text-white hover:bg-teal-500"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {activeModal?.type === 'pause' && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-700 bg-[#0B1220] text-slate-100 p-6 space-y-4 shadow-2xl">
            <h2 className="text-lg font-bold text-white">Simulation Paused</h2>
            <p className="text-xs text-slate-400">
              Your inventory, objectives, and XP are saved automatically.
            </p>
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => gameBridge.openModal(null)}
                className="w-full rounded-xl bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-500"
              >
                Resume Mission
              </button>
              <Link
                to="/leaderboard"
                onClick={() => gameBridge.openModal(null)}
                className="block w-full text-center rounded-xl border border-slate-700 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                View Lab Leaderboard
              </Link>
              <Link
                to="/certificate"
                onClick={() => gameBridge.openModal(null)}
                className="block w-full text-center rounded-xl border border-slate-700 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
              >
                View Certificate
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
