import {
  Camera,
  CheckCircle2,
  Clock,
  Compass,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LevelCard } from '../components/LevelCard';
import { StatCard } from '../components/StatCard';
import { UserAvatar } from '../components/UserAvatar';
import { useGame } from '../context/GameContext';
import { LEVELS } from '../data/levels';
import { formatDuration } from '../services/storageService';
import type { LevelConfig } from '../types/game';

export function DashboardPage() {
  const navigate = useNavigate();
  const {
    user,
    progress,
    totalScore,
    completedCount,
    bestOverallTime,
    nextUnlockedLevelId,
  } = useGame();

  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const handleLockedClick = (level: LevelConfig) => {
    setLockedNotice(
      `Level ${level.id} (${level.name}) is locked. Complete Level ${level.id - 1} first to unlock it.`
    );
  };

  return (
    <div className="space-y-6 pb-2 sm:space-y-7">
      {/* Hero / Welcome Card */}
      <section className="dashboard-hero subtle-grid relative overflow-hidden rounded-[2rem] p-5 sm:p-7 lg:p-8">
        <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-[#61DDB6]/10 blur-3xl" />
        <div className="relative">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#61DDB6]/20 bg-[#61DDB6]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#A4F1D6]">
                  <Compass className="h-3.5 w-3.5" />
                  AR Maze Runner
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] font-bold text-white/65">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#61DDB6] shadow-[0_0_10px_#61DDB6]" />
                  READY TO EXPLORE
                </span>
              </div>
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  Welcome, {user.displayName}!
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/65">
                  Explore 3D mazes in your own space. Choose a level below or tap{' '}
                  <strong className="font-semibold text-white">Play With Camera</strong>{' '}
                  to prepare your AR session.
                </p>
              </div>
            </div>

            {/* Player Profile */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/95 p-3 shadow-[0_12px_30px_rgba(2,10,15,0.12)] sm:flex-col sm:items-end sm:justify-center">
              <UserAvatar user={user} size="md" showStatus />
            </div>
          </div>

          {/* Most Prominent Dashboard Element: PLAY WITH CAMERA */}
          <div className="mt-6">
            <button
              type="button"
              onClick={() => navigate(`/play/${nextUnlockedLevelId}`)}
              className="ui-button-primary group flex min-h-16 w-full cursor-pointer items-center justify-center gap-3 rounded-2xl px-5 py-4 text-center transition-all duration-200 sm:py-5"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#10251F]/10 transition-transform duration-200 group-hover:scale-105">
                <Camera className="h-6 w-6" />
              </span>
              <span className="min-w-0 text-left">
                <span className="block font-display text-base font-extrabold tracking-wide sm:text-xl">
                  PLAY WITH CAMERA
                </span>
                <span className="block text-xs font-semibold text-[#17372D]/75">
                  Prepare mobile AR view · Ready for Level {nextUnlockedLevelId}
                </span>
              </span>
              <span className="ml-auto hidden rounded-full bg-[#10251F]/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#17372D]/75 sm:inline-flex">
                Launch AR
              </span>
            </button>
          </div>
        </div>
      </section>

      {/* Progress Stats Row */}
      <section
        aria-label="Player Statistics"
        className="grid grid-cols-1 gap-3 sm:grid-cols-3 sm:gap-4"
      >
        <StatCard
          label="Total Score"
          value={`${totalScore.toLocaleString()} pts`}
          icon={Trophy}
          accent="sun"
        />
        <StatCard
          label="Completed Levels"
          value={`${completedCount} / ${LEVELS.length}`}
          icon={CheckCircle2}
          accent="sage"
        />
        <StatCard
          label="Best Completion Time"
          value={formatDuration(bestOverallTime)}
          icon={Clock}
          accent="sky"
        />
      </section>

      {/* Locked Level Feedback Banner */}
      {lockedNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-[#ECD58E] bg-[#FFF9E8] px-4 py-3 text-sm font-medium text-[#72571A] shadow-sm"
        >
          <div className="flex items-center gap-2.5">
            <Lock className="h-4 w-4 shrink-0" />
            <span>{lockedNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setLockedNotice(null)}
            className="min-h-9 cursor-pointer rounded-lg px-3 py-1 text-xs font-bold transition-colors hover:bg-white/70"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Level Selection */}
      <section aria-label="Maze Levels" className="space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#589C89]">
              <Sparkles className="h-3.5 w-3.5" />
              Your expedition
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[#24323B]">
              {LEVELS.length} Maze Levels
            </h2>
            <p className="mt-1 text-sm font-medium text-[#63727B]">
              Complete each level to unlock the next challenge
            </p>
          </div>
          <div className="flex items-center gap-4 sm:min-w-64">
            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold">
                <span className="text-[#63727B]">Overall progress</span>
                <span className="text-[#24323B]">
                  {completedCount}/{LEVELS.length}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Levels completed"
                aria-valuemin={0}
                aria-valuemax={LEVELS.length}
                aria-valuenow={completedCount}
                className="h-2 overflow-hidden rounded-full bg-[#DDE8E5]"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#4FC5A2] to-[#79DEC0] transition-[width] duration-500"
                  style={{
                    width: `${(completedCount / LEVELS.length) * 100}%`,
                  }}
                />
              </div>
            </div>
            <Link
              to="/how-to-play"
              className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl border border-[#DDE7E4] bg-white px-3 py-2 text-xs font-bold text-[#34454D] shadow-sm hover:border-[#A9DCCB] hover:bg-[#F4FCF8]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#43AE8F]" />
              How to Play
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {LEVELS.map((level) => {
            const levelProgress = progress.find((p) => p.levelId === level.id)!;
            return (
              <LevelCard
                key={level.id}
                level={level}
                progress={levelProgress}
                onLockedClick={handleLockedClick}
              />
            );
          })}
        </div>
      </section>
    </div>
  );
}
