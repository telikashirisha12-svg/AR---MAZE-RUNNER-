import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Cloud,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { UserAvatar } from '../components/UserAvatar';
import { useGame } from '../context/GameContext';
import { LEVELS } from '../data/levels';
import { formatDuration } from '../services/storageService';

export function ProfilePage() {
  const {
    user,
    progress,
    totalScore,
    completedCount,
    bestOverallTime,
    isCloudSynced,
    resetAllProgress,
  } = useGame();

  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = async () => {
    await resetAllProgress();
    setConfirmReset(false);
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] hover:text-[#343A40]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      {/* Player Card */}
      <div className="glass-panel rounded-[2rem] p-6 sm:p-7">
        <div className="flex flex-col gap-4">
          <UserAvatar user={user} size="lg" showStatus />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs font-medium text-[#6C757D]">
          {user.email && <span>Account email: {user.email}</span>}
          <span className="inline-flex items-center gap-1 rounded-full bg-[#F8F7F2] px-2.5 py-0.5 text-[11px] font-semibold text-[#343A40]">
            <Cloud className="h-3 w-3 text-[#8BAE91]" />
            {isCloudSynced ? 'Synced with Supabase' : 'Local Device Storage'}
          </span>
        </div>

        {/* Summary Stats */}
        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5 text-center">
            <Trophy className="mx-auto h-4 w-4 text-[#D1A943]" />
            <p className="mt-1 text-lg font-extrabold text-[#343A40]">
              {totalScore}
            </p>
            <p className="text-[11px] font-medium text-[#6C757D]">Total Score</p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5 text-center">
            <CheckCircle2 className="mx-auto h-4 w-4 text-[#8BAE91]" />
            <p className="mt-1 text-lg font-extrabold text-[#343A40]">
              {completedCount} / {LEVELS.length}
            </p>
            <p className="text-[11px] font-medium text-[#6C757D]">Completed</p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5 text-center">
            <Clock className="mx-auto h-4 w-4 text-[#A9C9DC]" />
            <p className="mt-1 text-lg font-extrabold text-[#343A40]">
              {formatDuration(bestOverallTime)}
            </p>
            <p className="text-[11px] font-medium text-[#6C757D]">Best Time</p>
          </div>
        </div>
      </div>

      {/* Level Progress Breakdown */}
      <div className="glass-panel rounded-[2rem] p-6">
        <h2 className="text-lg font-extrabold text-[#343A40]">
          Level Progress
        </h2>
        <div className="mt-4 divide-y divide-[#343A40]/6">
          {LEVELS.map((lvl) => {
            const p = progress.find((item) => item.levelId === lvl.id)!;
            return (
              <div
                key={lvl.id}
                className="flex items-center justify-between py-3 text-sm"
              >
                <div>
                  <p className="font-bold text-[#343A40]">{lvl.title}</p>
                  <p className="text-xs text-[#6C757D]">
                    {p.completed
                      ? 'Completed'
                      : p.unlocked
                        ? 'Unlocked'
                        : 'Locked'}
                  </p>
                </div>
                <div className="text-right text-xs font-semibold text-[#343A40]">
                  <p>{p.bestScore !== null ? `${p.bestScore} pts` : '—'}</p>
                  <p className="text-[#6C757D]">
                    {formatDuration(p.bestTimeSeconds)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Reset Progress */}
        <div className="mt-6 border-t border-[#343A40]/8 pt-5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#F8F7F2] px-4 py-2.5 text-xs font-bold text-[#6C757D] ring-1 ring-[#343A40]/10 hover:text-[#343A40]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {isCloudSynced ? 'Reset Progress' : 'Reset Local Progress'}
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#FDF6E2] p-3.5 ring-1 ring-[#F2D58A]">
              <span className="text-xs font-semibold text-[#7A5E14]">
                Reset all scores and lock Levels 2–{LEVELS.length}?
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="cursor-pointer rounded-xl bg-[#343A40] px-3 py-1.5 text-xs font-bold text-white"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="cursor-pointer rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-[#343A40]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
