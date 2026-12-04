import { ArrowLeft, Database, Medal, RefreshCw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { LEVELS } from '../data/levels';
import { MOCK_LEADERBOARD_PLAYERS } from '../data/mockData';
import { fetchSupabaseLeaderboard } from '../services/databaseService';
import { formatDuration } from '../services/storageService';
import { SUPABASE_CONFIG } from '../services/supabaseClient';
import type { LeaderboardEntry } from '../types/game';

export function LeaderboardPage() {
  const { user, totalScore, completedCount, bestOverallTime } = useGame();

  const [cloudEntries, setCloudEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(SUPABASE_CONFIG.isConfigured);
  const [cloudError, setCloudError] = useState<string | null>(null);

  const loadLeaderboard = useCallback(async () => {
    if (!SUPABASE_CONFIG.isConfigured) return;
    setLoading(true);
    setCloudError(null);
    const { entries, error } = await fetchSupabaseLeaderboard(user.id);
    if (error) {
      setCloudError(error);
    } else {
      setCloudEntries(entries);
    }
    setLoading(false);
  }, [user.id]);

  useEffect(() => {
    void loadLeaderboard();
  }, [loadLeaderboard]);

  // Fallback local leaderboard only when Supabase credentials are not configured
  const localEntries = useMemo<LeaderboardEntry[]>(() => {
    const combined = [
      ...MOCK_LEADERBOARD_PLAYERS.map((p) => ({ ...p, isCurrentUser: false })),
      {
        playerId: user.id,
        displayName: `${user.displayName} (You)`,
        avatarColor: user.avatarColor,
        totalScore,
        completedLevels: completedCount,
        bestTimeSeconds: bestOverallTime,
        isCurrentUser: true,
      },
    ];

    combined.sort((a, b) => b.totalScore - a.totalScore);
    return combined.map((item, idx) => ({
      ...item,
      rank: idx + 1,
    }));
  }, [user, totalScore, completedCount, bestOverallTime]);

  const entries = SUPABASE_CONFIG.isConfigured ? cloudEntries : localEntries;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] hover:text-[#343A40]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="glass-panel rounded-[2rem] p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FDF6E2] text-[#D1A943]">
              <Trophy className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-extrabold text-[#343A40]">
                Leaderboard
              </h1>
              <p className="text-xs font-medium text-[#6C757D]">
                Top AR Maze Runners ranked by total score
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                SUPABASE_CONFIG.isConfigured
                  ? 'bg-[#E8F1EA] text-[#4C7353]'
                  : 'bg-[#FDF6E2] text-[#8A6D1B]'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {SUPABASE_CONFIG.isConfigured
                ? 'Supabase Live'
                : 'Local Preview (.env not set)'}
            </span>

            {SUPABASE_CONFIG.isConfigured && (
              <button
                type="button"
                onClick={loadLeaderboard}
                aria-label="Refresh Leaderboard"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F8F7F2] text-[#343A40] hover:bg-[#E8F1EA]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {cloudError && (
          <div className="mt-4 rounded-2xl bg-[#FDF6E2] p-3.5 text-xs font-semibold text-[#8A6D1B] ring-1 ring-[#F2D58A]">
            Could not load Supabase leaderboard: {cloudError}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm font-medium text-[#6C757D]">
            Loading leaderboard from Supabase...
          </div>
        ) : entries.length === 0 ? (
          <div className="py-12 text-center text-sm font-medium text-[#6C757D]">
            No player scores recorded yet. Complete a level while signed in to
            appear on the leaderboard!
          </div>
        ) : (
          <div className="mt-6 space-y-2.5">
            {entries.map((entry) => (
              <div
                key={entry.playerId}
                className={`flex items-center justify-between gap-3 rounded-2xl p-3.5 transition-colors sm:px-5 ${
                  entry.isCurrentUser
                    ? 'bg-[#E8F1EA] ring-1 ring-[#8BAE91]/50'
                    : 'bg-[#F8F7F2]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#343A40] shadow-sm">
                    {entry.rank <= 3 ? (
                      <Medal
                        className={`h-4 w-4 ${
                          entry.rank === 1
                            ? 'text-[#D1A943]'
                            : entry.rank === 2
                              ? 'text-[#8C9BA5]'
                              : 'text-[#B88456]'
                        }`}
                      />
                    ) : (
                      `#${entry.rank}`
                    )}
                  </div>

                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                    style={{ backgroundColor: entry.avatarColor }}
                  >
                    {entry.isCurrentUser
                      ? user.avatarInitials
                      : entry.displayName
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0])
                          .join('')
                          .toUpperCase()}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#343A40]">
                      {entry.displayName}
                    </p>
                    <p className="text-xs text-[#6C757D]">
                      {entry.completedLevels} / {LEVELS.length} levels • Best:{' '}
                      {formatDuration(entry.bestTimeSeconds)}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <span className="block text-sm font-extrabold text-[#343A40]">
                    {entry.totalScore.toLocaleString()}
                  </span>
                  <span className="block text-[11px] font-medium text-[#6C757D]">
                    pts
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
