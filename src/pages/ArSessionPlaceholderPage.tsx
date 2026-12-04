import {
  ArrowLeft,
  CameraOff,
  CheckCircle2,
  Layers,
  Timer,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MazePreview3D } from '../components/MazePreview3D';
import { useGame } from '../context/GameContext';
import { getLevelById, LEVELS } from '../data/levels';
import { formatDuration } from '../services/storageService';

/**
 * AR Game Screen Placeholder (Ready for Prompt 2).
 * In Prompt 2, this screen will mount the WebXR / back-camera video stream
 * and anchor the Three.js maze onto detected real-world surfaces.
 */
export function ArSessionPlaceholderPage() {
  const { levelId } = useParams<{ levelId: string }>();
  const navigate = useNavigate();
  const { progress, recordLevelCompletion } = useGame();

  const parsedId = Number(levelId);
  const level = getLevelById(parsedId) ?? LEVELS[0];
  const levelProgress = progress.find((p) => p.levelId === level.id);

  // Guard: do not allow starting a locked level directly via URL
  if (!levelProgress?.unlocked) {
    return (
      <div className="glass-panel mx-auto max-w-xl rounded-[2rem] p-8 text-center">
        <h1 className="text-xl font-extrabold text-[#343A40]">
          Level {level.id} is Locked
        </h1>
        <p className="mt-2 text-sm text-[#6C757D]">
          Complete Level {level.id - 1} first before opening this AR session.
        </p>
        <Link
          to="/"
          className="ui-button-primary mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const handleSimulateCompletion = () => {
    const simulatedTime = Math.max(12, Math.round(level.parTimeSeconds * 0.85));
    const simulatedScore = Math.round(level.maxScore * 0.9);

    recordLevelCompletion({
      levelId: level.id,
      score: simulatedScore,
      timeSeconds: simulatedTime,
      completed: true,
      isSimulated: true,
      playedAt: new Date().toISOString(),
    });

    navigate('/result');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <Link
          to={`/play/${level.id}`}
          className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] hover:text-[#343A40]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Camera Prep
        </Link>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDF6E2] px-3 py-1 text-xs font-bold text-[#8A6D1B]">
          <Layers className="h-3.5 w-3.5" />
          AR Placeholder (Prompt 2)
        </span>
      </div>

      <div className="glass-panel rounded-[2rem] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold text-[#343A40] sm:text-2xl">
              {level.title}
            </h1>
            <p className="text-xs font-medium text-[#6C757D]">
              3D Maze Preview • Camera feed will appear behind this board in
              Prompt 2
            </p>
          </div>
          <div className="flex items-center gap-2 rounded-xl bg-[#F8F7F2] px-3 py-2 text-xs font-bold text-[#343A40]">
            <Timer className="h-4 w-4 text-[#8BAE91]" />
            Par: {formatDuration(level.parTimeSeconds)}
          </div>
        </div>

        {/* 3D Maze Preview */}
        <div className="mt-5">
          <MazePreview3D
            mazeLayout={level.mazeLayout}
            heightClass="h-72 sm:h-80"
          />
        </div>

        {/* Honest Camera Placeholder Status */}
        <div className="mt-5 flex items-start gap-3 rounded-2xl bg-[#EBF4F9] p-4 text-sm text-[#343A40]">
          <CameraOff className="mt-0.5 h-5 w-5 shrink-0 text-[#4A7C98]" />
          <div>
            <p className="font-bold">Camera &amp; WebXR Not Active Yet</p>
            <p className="mt-0.5 text-xs leading-relaxed text-[#6C757D]">
              This placeholder confirms your 3D maze geometry and HUD layout are
              ready. In Prompt 2, WebXR surface detection and live back-camera
              AR controls will be mounted here.
            </p>
          </div>
        </div>

        {/* Developer / Tester Simulation Action */}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={handleSimulateCompletion}
            className="ui-button-primary flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold"
          >
            <CheckCircle2 className="h-4 w-4" />
            Simulate Level Complete (Test Result &amp; Unlock)
          </button>
          <Link
            to="/"
            className="flex items-center justify-center rounded-2xl bg-[#F8F7F2] px-5 py-3.5 text-sm font-bold text-[#343A40] ring-1 ring-[#343A40]/10 hover:bg-[#E8F1EA]"
          >
            Exit to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
