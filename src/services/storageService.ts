import { LEVELS } from '../data/levels';
import type { GameResultPayload, LevelProgress } from '../types/game';

const PROGRESS_STORAGE_KEY = 'ar_maze_runner_progress_v1';
const LAST_RESULT_STORAGE_KEY = 'ar_maze_runner_last_result_v1';

/**
 * Creates the default progress state:
 * Only Level 1 is unlocked initially; all later levels are locked.
 */
export function createInitialProgress(): LevelProgress[] {
  return LEVELS.map((level) => ({
    levelId: level.id,
    unlocked: level.id === 1,
    completed: false,
    bestScore: null,
    bestTimeSeconds: null,
    attempts: 0,
    lastPlayedAt: null,
  }));
}

/**
 * Loads level progress from localStorage, preserving saved levels as the
 * campaign grows while adding defaults for any newly introduced levels.
 */
export function loadProgress(): LevelProgress[] {
  try {
    const raw = localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return createInitialProgress();

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return createInitialProgress();
    }

    const storedByLevel = new Map<number, Partial<LevelProgress>>();
    for (const value of parsed) {
      if (typeof value !== 'object' || value === null) continue;
      const entry = value as Partial<LevelProgress>;
      if (typeof entry.levelId === 'number' && Number.isInteger(entry.levelId)) {
        storedByLevel.set(entry.levelId, entry);
      }
    }

    const restored = LEVELS.map((level) => {
      const found = storedByLevel.get(level.id);
      return {
        levelId: level.id,
        unlocked: false,
        completed: found?.completed === true,
        bestScore:
          typeof found?.bestScore === 'number' &&
          Number.isFinite(found.bestScore)
            ? found.bestScore
            : null,
        bestTimeSeconds:
          typeof found?.bestTimeSeconds === 'number' &&
          Number.isFinite(found.bestTimeSeconds) &&
          found.bestTimeSeconds >= 0
            ? found.bestTimeSeconds
            : null,
        attempts:
          typeof found?.attempts === 'number' &&
          Number.isInteger(found.attempts) &&
          found.attempts >= 0
            ? found.attempts
            : 0,
        lastPlayedAt:
          typeof found?.lastPlayedAt === 'string' ? found.lastPlayedAt : null,
      };
    });

    return restored.map((progress, index) => ({
      ...progress,
      unlocked: index === 0 || restored[index - 1].completed,
    }));
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress: LevelProgress[]): void {
  localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
}

export function resetStoredProgress(): LevelProgress[] {
  const fresh = createInitialProgress();
  saveProgress(fresh);
  localStorage.removeItem(LAST_RESULT_STORAGE_KEY);
  return fresh;
}

/**
 * Updates progress when a level is completed and unlocks the next level.
 */
export function applyLevelResult(
  currentProgress: LevelProgress[],
  result: GameResultPayload
): LevelProgress[] {
  const currentLevel = currentProgress.find(
    (item) => item.levelId === result.levelId
  );
  if (!currentLevel || !currentLevel.unlocked) {
    throw new Error(
      `Cannot record a result for locked or unknown level ${result.levelId}.`
    );
  }

  const updated = currentProgress.map((item) => {
    if (item.levelId === result.levelId) {
      const nextBestScore =
        item.bestScore === null
          ? result.score
          : Math.max(item.bestScore, result.score);

      const nextBestTime =
        result.completed
          ? item.bestTimeSeconds === null
            ? result.timeSeconds
            : Math.min(item.bestTimeSeconds, result.timeSeconds)
          : item.bestTimeSeconds;

      return {
        ...item,
        completed: item.completed || result.completed,
        bestScore: result.completed ? nextBestScore : item.bestScore,
        bestTimeSeconds: nextBestTime,
        attempts: item.attempts + 1,
        lastPlayedAt: result.playedAt,
      };
    }

    // Unlock the next level if the current level was completed
    if (result.completed && item.levelId === result.levelId + 1) {
      return {
        ...item,
        unlocked: true,
      };
    }

    return item;
  });

  saveProgress(updated);
  localStorage.setItem(LAST_RESULT_STORAGE_KEY, JSON.stringify(result));
  return updated;
}

export function loadLastResult(): GameResultPayload | null {
  try {
    const raw = localStorage.getItem(LAST_RESULT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as GameResultPayload) : null;
  } catch {
    return null;
  }
}

/**
 * Formats seconds into a clean mm:ss string (e.g. 00:34).
 */
export function formatDuration(seconds: number | null): string {
  if (seconds === null || Number.isNaN(seconds)) return '--:--';
  const mins = Math.floor(seconds / 60);
  const secs = Math.round(seconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
