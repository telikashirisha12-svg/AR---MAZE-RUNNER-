import {
  ArrowRight,
  Award,
  Clock,
  Home,
  RotateCcw,
  Trophy,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { getLevelById, LEVELS } from '../data/levels';
import { formatDuration } from '../services/storageService';

export function GameResultPage() {
  const navigate = useNavigate();
  const { lastResult } = useGame();

  if (!lastResult) {
    return (
      <div className="glass-panel mx-auto max-w-xl rounded-[2rem] p-8 text-center">
        <Trophy className="mx-auto h-12 w-12 text-[#F2D58A]" />
        <h1 className="mt-3 text-2xl font-extrabold text-[#343A40]">
          No Recent Game Result
        </h1>
        <p className="mt-2 text-sm text-[#6C757D]">
          Start a level from the dashboard or test the AR placeholder to see
          your completion score and time here.
        </p>
        <Link
          to="/"
          className="ui-button-primary mt-6 inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-bold"
        >
          <Home className="h-4 w-4" />
          Go to Dashboard
        </Link>
      </div>
    );
  }

  const level = getLevelById(lastResult.levelId);
  const hasNextLevel = lastResult.levelId < LEVELS.length;

  return (
    <div className="mx-auto max-w-xl">
      <div className="glass-panel rounded-[2rem] p-6 text-center sm:p-8">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FDF6E2] text-[#D1A943]">
          <Award className="h-9 w-9" />
        </div>

        <span className="mt-4 inline-block rounded-full bg-[#E8F1EA] px-3 py-1 text-xs font-bold text-[#4C7353]">
          {lastResult.levelId === LEVELS.length
            ? 'Final Challenge Complete'
            : lastResult.isSimulated
              ? 'Simulated Preview Result'
              : 'Level Complete'}
        </span>

        <h1 className="mt-2 text-2xl font-extrabold text-[#343A40] sm:text-3xl">
          {lastResult.levelId === LEVELS.length
            ? 'Campaign Complete!'
            : `${level?.title ?? `Level ${lastResult.levelId}`} Cleared!`}
        </h1>

        {lastResult.levelId === LEVELS.length ? (
          <p className="mt-1.5 text-sm font-medium text-[#5B8463]">
            You completed all {LEVELS.length} levels. The maze is yours!
          </p>
        ) : hasNextLevel ? (
          <p className="mt-1.5 text-sm font-medium text-[#5B8463]">
            Level {lastResult.levelId + 1} is now unlocked on your dashboard.
          </p>
        ) : null}

        {/* Score & Time Summary */}
        <div className="mt-6 grid grid-cols-2 gap-4">
          <div className="rounded-2xl bg-[#F8F7F2] p-4">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#6C757D]">
              <Trophy className="h-4 w-4 text-[#D1A943]" />
              Score Earned
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#343A40]">
              {lastResult.score} pts
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-4">
            <div className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#6C757D]">
              <Clock className="h-4 w-4 text-[#8BAE91]" />
              Completion Time
            </div>
            <p className="mt-1 text-2xl font-extrabold text-[#343A40]">
              {formatDuration(lastResult.timeSeconds)}
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-6 space-y-3">
          {hasNextLevel && (
            <button
              type="button"
              onClick={() => navigate(`/levels/${lastResult.levelId + 1}`)}
              className="ui-button-primary flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl px-6 py-3.5 font-display text-base font-extrabold"
            >
              Next: Level {lastResult.levelId + 1}
              <ArrowRight className="h-4 w-4" />
            </button>
          )}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => navigate(`/play/${lastResult.levelId}`)}
              className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#EBF4F9] px-4 py-3 text-sm font-bold text-[#343A40] hover:bg-[#DCECF5]"
            >
              <RotateCcw className="h-4 w-4" />
              Replay
            </button>
            <Link
              to="/"
              className="flex items-center justify-center gap-2 rounded-2xl bg-[#F8F7F2] px-4 py-3 text-sm font-bold text-[#343A40] ring-1 ring-[#343A40]/10 hover:bg-[#E8F1EA]"
            >
              <Home className="h-4 w-4" />
              Dashboard
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
