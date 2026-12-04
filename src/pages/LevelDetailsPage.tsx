import {
  ArrowLeft,
  Camera,
  Clock,
  Grid,
  Lock,
  Move,
  Trophy,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MazePreview3D } from '../components/MazePreview3D';
import { useGame } from '../context/GameContext';
import { getLevelById, LEVELS } from '../data/levels';
import { formatDuration } from '../services/storageService';

export function LevelDetailsPage() {
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  const { progress } = useGame();

  const level = getLevelById(Number(levelId));

  if (!level) {
    return (
      <div className="glass-panel mx-auto max-w-xl rounded-[2rem] p-8 text-center">
        <h1 className="text-xl font-extrabold text-[#343A40]">
          Level Not Found
        </h1>
        <p className="mt-2 text-sm text-[#6C757D]">
          AR Maze Runner has {LEVELS.length} levels (Levels 1 to {LEVELS.length}).
        </p>
        <Link
          to="/"
          className="ui-button-primary mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
        >
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const levelProgress = progress.find((p) => p.levelId === level.id)!;
  const isUnlocked = levelProgress.unlocked;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] transition-colors hover:text-[#343A40]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="glass-panel rounded-[2rem] p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-[#E8F1EA] px-3 py-1 text-xs font-bold text-[#4C7353]">
              {level.name} Difficulty
            </span>
            <h1 className="mt-2 text-2xl font-extrabold text-[#343A40] sm:text-3xl">
              {level.title}
            </h1>
          </div>

          {!isUnlocked && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#343A40]/8 px-3 py-1.5 text-xs font-bold text-[#6C757D]">
              <Lock className="h-3.5 w-3.5" />
              Locked
            </span>
          )}
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[#6C757D]">
          {level.longDescription}
        </p>

        {/* Interactive 3D Preview */}
        <div className="mt-5">
          <MazePreview3D mazeLayout={level.mazeLayout} />
        </div>

        {/* Level Specs */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6C757D]">
              <Grid className="h-3.5 w-3.5 text-[#8BAE91]" />
              Grid Size
            </div>
            <p className="mt-1 text-base font-extrabold text-[#343A40]">
              {level.gridSize}×{level.gridSize}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6C757D]">
              <Clock className="h-3.5 w-3.5 text-[#A9C9DC]" />
              Par Time
            </div>
            <p className="mt-1 text-base font-extrabold text-[#343A40]">
              {formatDuration(level.parTimeSeconds)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6C757D]">
              <Trophy className="h-3.5 w-3.5 text-[#D1A943]" />
              Your Best
            </div>
            <p className="mt-1 text-base font-extrabold text-[#343A40]">
              {levelProgress.bestScore !== null
                ? `${levelProgress.bestScore} pts`
                : '—'}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6C757D]">
              <Clock className="h-3.5 w-3.5 text-[#8BAE91]" />
              Best Time
            </div>
            <p className="mt-1 text-base font-extrabold text-[#343A40]">
              {formatDuration(levelProgress.bestTimeSeconds)}
            </p>
          </div>
          <div className="rounded-2xl bg-[#F8F7F2] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#6C757D]">
              <Move className="h-3.5 w-3.5 text-[#D97956]" />
              Moving Hazards
            </div>
            <p className="mt-1 text-base font-extrabold text-[#343A40]">
              {level.movingObstacles?.length ?? 0}
            </p>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-6">
          {isUnlocked ? (
            <button
              type="button"
              onClick={() => navigate(`/play/${level.id}`)}
              className="ui-button-primary flex w-full cursor-pointer items-center justify-center gap-2.5 rounded-2xl px-6 py-4 font-display text-lg font-extrabold"
            >
              <Camera className="h-5 w-5" />
              Play Level {level.id} with Camera
            </button>
          ) : (
            <div className="rounded-2xl bg-[#FDF6E2] p-4 text-center text-sm font-semibold text-[#7A5E14] ring-1 ring-[#F2D58A]">
              Complete Level {level.id - 1} to unlock {level.title}.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
