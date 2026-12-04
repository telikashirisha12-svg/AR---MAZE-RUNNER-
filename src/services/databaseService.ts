import { LEVELS } from '../data/levels';
import type {
  GameResultPayload,
  LeaderboardEntry,
  LevelProgress,
} from '../types/game';
import { createInitialProgress } from './storageService';
import { supabase } from './supabaseClient';

interface DbLevelProgressRow {
  level_id: number;
  unlocked: boolean;
  completed: boolean;
  best_score: number | null;
  best_time_seconds: number | null;
  attempts: number;
  last_played_at: string | null;
}

interface DbLeaderboardRow {
  player_id: string;
  display_name: string;
  avatar_color: string;
  total_score: number;
  completed_levels: number;
  best_time_seconds: number | null;
}

/**
 * Loads the signed-in user's campaign progress from Supabase PostgreSQL.
 */
export async function fetchCloudProgress(
  userId: string
): Promise<LevelProgress[]> {
  if (!supabase) return createInitialProgress();

  const { data, error } = await supabase
    .from('level_progress')
    .select(
      'level_id, unlocked, completed, best_score, best_time_seconds, attempts, last_played_at'
    )
    .eq('user_id', userId)
    .order('level_id', { ascending: true });

  if (error || !data) {
    return createInitialProgress();
  }

  const rows = data as DbLevelProgressRow[];

  const restored = LEVELS.map((level) => {
    const found = rows.find((r) => r.level_id === level.id);
    if (!found) {
      return {
        levelId: level.id,
        unlocked: level.id === 1,
        completed: false,
        bestScore: null,
        bestTimeSeconds: null,
        attempts: 0,
        lastPlayedAt: null,
      };
    }

    return {
      levelId: level.id,
      unlocked: false,
      completed: Boolean(found.completed),
      bestScore: found.best_score,
      bestTimeSeconds: found.best_time_seconds,
      attempts: found.attempts ?? 0,
      lastPlayedAt: found.last_played_at,
    };
  });

  return restored.map((progress, index) => ({
    ...progress,
    unlocked: index === 0 || restored[index - 1].completed,
  }));
}

/**
 * Persists a completed game run and updated level progress to Supabase.
 */
export async function saveCloudLevelResult(
  userId: string,
  updatedProgress: LevelProgress[],
  result: GameResultPayload
): Promise<void> {
  if (!supabase) return;

  await supabase.from('game_scores').insert({
    user_id: userId,
    level_id: result.levelId,
    score: result.score,
    time_seconds: result.timeSeconds,
    completed: result.completed,
    played_at: result.playedAt,
  });

  const rowsToUpsert = updatedProgress.map((item) => ({
    user_id: userId,
    level_id: item.levelId,
    unlocked: item.unlocked,
    completed: item.completed,
    best_score: item.bestScore,
    best_time_seconds: item.bestTimeSeconds,
    attempts: item.attempts,
    last_played_at: item.lastPlayedAt,
  }));

  await supabase
    .from('level_progress')
    .upsert(rowsToUpsert, { onConflict: 'user_id,level_id' });
}

/**
 * Resets a signed-in user's cloud progress back to Level 1 unlocked.
 */
export async function resetCloudProgress(userId: string): Promise<void> {
  if (!supabase) return;

  await supabase.from('level_progress').delete().eq('user_id', userId);
  await supabase.from('level_progress').insert({
    user_id: userId,
    level_id: 1,
    unlocked: true,
    completed: false,
    attempts: 0,
  });
}

/**
 * Fetches live ranked leaderboard entries from the Supabase `leaderboard_summary` view.
 */
export async function fetchSupabaseLeaderboard(
  currentUserId: string
): Promise<{ entries: LeaderboardEntry[]; error?: string }> {
  if (!supabase) {
    return { entries: [], error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('leaderboard_summary')
    .select(
      'player_id, display_name, avatar_color, total_score, completed_levels, best_time_seconds'
    )
    .order('total_score', { ascending: false })
    .limit(50);

  if (error) {
    return { entries: [], error: error.message };
  }

  const rows = (data ?? []) as DbLeaderboardRow[];
  const entries: LeaderboardEntry[] = rows.map((row, idx) => ({
    rank: idx + 1,
    playerId: row.player_id,
    displayName:
      row.player_id === currentUserId
        ? `${row.display_name} (You)`
        : row.display_name,
    avatarColor: row.avatar_color || '#8BAE91',
    totalScore: row.total_score ?? 0,
    completedLevels: row.completed_levels ?? 0,
    bestTimeSeconds: row.best_time_seconds ?? null,
    isCurrentUser: row.player_id === currentUserId,
  }));

  return { entries };
}
