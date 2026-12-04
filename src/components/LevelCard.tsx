import {
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  Move,
  Trophy,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { formatDuration } from '../services/storageService';
import type { LevelConfig, LevelProgress } from '../types/game';

interface LevelCardProps {
  level: LevelConfig;
  progress: LevelProgress;
  onLockedClick?: (level: LevelConfig) => void;
}

const DIFFICULTY_STYLES = {
  sage: {
    badge: 'border-[#B8EAD8] bg-[#E9F8F1] text-[#26765E]',
    art: 'text-[#9DF0D1]',
    glow: 'bg-[#61DDB6]/20',
  },
  sky: {
    badge: 'border-[#B9DFF0] bg-[#EAF6FB] text-[#286D8A]',
    art: 'text-[#9DDFFF]',
    glow: 'bg-[#5BC5ED]/20',
  },
  sun: {
    badge: 'border-[#F0D99A] bg-[#FFF8E6] text-[#8A681A]',
    art: 'text-[#FFE29A]',
    glow: 'bg-[#F1C462]/20',
  },
};

export function LevelCard({ level, progress, onLockedClick }: LevelCardProps) {
  const navigate = useNavigate();
  const isUnlocked = progress.unlocked;
  const difficultyStyle = DIFFICULTY_STYLES[level.badgeColor];

  const handleClick = () => {
    if (!isUnlocked) {
      onLockedClick?.(level);
      return;
    }
    navigate(`/levels/${level.id}`);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-disabled={!isUnlocked}
      className={`group relative flex w-full flex-col overflow-hidden rounded-[1.4rem] text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#61DDB6]/35 ${
        isUnlocked
          ? 'ui-card cursor-pointer bg-white hover:-translate-y-1 hover:border-[#93DCC4] hover:shadow-[0_18px_42px_rgba(29,102,83,0.14)]'
          : 'cursor-not-allowed border border-[#DDE5E3] bg-white/75 opacity-80'
      }`}
    >
      <div
        aria-hidden="true"
        className={`maze-card-art relative isolate flex h-28 items-center justify-between overflow-hidden px-5 ${
          !isUnlocked ? 'grayscale-[0.55]' : ''
        }`}
      >
        <div className={`pointer-events-none absolute -right-4 -top-8 h-32 w-32 rounded-full blur-2xl ${difficultyStyle.glow}`} />
        <div className="relative z-10">
          <span className="block text-[9px] font-extrabold uppercase tracking-[0.2em] text-white/45">
            Maze sequence
          </span>
          <span className={`mt-1 block font-display text-4xl font-extrabold leading-none ${difficultyStyle.art}`}>
            {String(level.id).padStart(2, '0')}
          </span>
        </div>
        <div className="relative z-10 flex h-16 w-16 rotate-12 items-center justify-center rounded-2xl border border-white/15 bg-white/[0.06] text-white/70 shadow-[0_12px_36px_rgba(0,0,0,0.15)] transition-transform duration-300 group-hover:rotate-0 group-hover:scale-105">
          <div className="grid grid-cols-3 gap-1">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((cell) => (
              <span
                key={cell}
                className={`h-2 w-2 rounded-[2px] ${
                  [0, 1, 3, 4, 7].includes(cell)
                    ? 'bg-current opacity-80'
                    : 'bg-white/15'
                }`}
              />
            ))}
          </div>
        </div>
        <span className="absolute bottom-3 right-4 text-[9px] font-bold uppercase tracking-[0.16em] text-white/40">
          {level.gridSize} × {level.gridSize} grid
        </span>
      </div>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {/* Top row: Level badge + status */}
        <div className="flex w-full items-center justify-between gap-3">
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.1em] ${
              isUnlocked
                ? difficultyStyle.badge
                : 'border-[#DDE5E3] bg-[#F0F4F3] text-[#64727A]'
            }`}
          >
            Level {level.id} · {level.name}
          </span>

          {!isUnlocked ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F0F4F3] px-2.5 py-1 text-[10px] font-bold text-[#64727A]">
              <Lock className="h-3 w-3" />
              Locked
            </span>
          ) : progress.completed ? (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E9F8F1] px-2.5 py-1 text-[10px] font-bold text-[#26765E]">
              <CheckCircle2 className="h-3 w-3" />
              Completed
            </span>
          ) : (
            <span className="inline-flex shrink-0 items-center gap-1.5 text-[10px] font-bold text-[#438F7A]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#54C5A3]" />
              Unlocked
            </span>
          )}
        </div>

        {/* Title & short difficulty description */}
        <div className="mt-3">
          <h3 className="text-lg font-extrabold tracking-tight text-[#24323B]">
            {level.title}
          </h3>
          <p className="mt-1 text-sm leading-relaxed text-[#63727B]">
            {level.description}
          </p>
          {(level.movingObstacles?.length ?? 0) > 0 && (
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-[#FFF2EA] px-2 py-1 text-[10px] font-bold text-[#A44D32]">
              <Move className="h-3 w-3" />
              {level.movingObstacles?.length} moving hazard
              {level.movingObstacles?.length === 1 ? '' : 's'}
            </span>
          )}
        </div>

        {/* Bottom row: Best score / best time or unlock hint */}
        <div className="mt-4 flex min-h-11 w-full items-end justify-between gap-2 border-t border-[#24323B]/8 pt-3">
          {progress.completed && progress.bestScore !== null ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-bold text-[#34454D]">
              <span className="inline-flex items-center gap-1.5">
                <Trophy className="h-3.5 w-3.5 text-[#D1A943]" />
                Best: {progress.bestScore} pts
              </span>
              <span className="inline-flex items-center gap-1.5 text-[#63727B]">
                <Clock className="h-3.5 w-3.5 text-[#42A987]" />
                {formatDuration(progress.bestTimeSeconds)}
              </span>
            </div>
          ) : isUnlocked ? (
            <span className="text-xs font-medium text-[#63727B]">
              Par time · {formatDuration(level.parTimeSeconds)}
            </span>
          ) : (
            <span className="text-xs font-medium text-[#63727B]">
              Complete Level {level.id - 1} to unlock
            </span>
          )}

          {isUnlocked && (
            <ChevronRight className="h-4 w-4 shrink-0 text-[#3AA987] transition-transform group-hover:translate-x-1" />
          )}
        </div>
      </div>
    </button>
  );
}
