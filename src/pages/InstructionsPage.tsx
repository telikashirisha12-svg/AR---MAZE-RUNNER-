import {
  ArrowLeft,
  Camera,
  Compass,
  Flag,
  Layers,
  Trophy,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const STEPS = [
  {
    step: 1,
    title: 'Pick an Unlocked Level',
    description:
      'Start with Level 1 on your Dashboard. Each completed maze unlocks the next challenge, all the way to Level 12 – Final Challenge.',
    icon: Compass,
    bg: 'bg-[#E8F1EA] text-[#4C7353]',
  },
  {
    step: 2,
    title: 'Allow Camera Access',
    description:
      'Tap PLAY WITH CAMERA and grant mobile back-camera permission. Point your phone at a well-lit table or floor surface (enabled in Prompt 2).',
    icon: Camera,
    bg: 'bg-[#EBF4F9] text-[#4A7C98]',
  },
  {
    step: 3,
    title: 'Place & Explore the 3D Maze',
    description:
      'Your 3D maze anchors onto your real-world surface. Move around to inspect corridors, avoid dead ends, and watch for moving hazards on advanced levels.',
    icon: Layers,
    bg: 'bg-[#FDF6E2] text-[#8E6F1D]',
  },
  {
    step: 4,
    title: 'Reach the Golden Goal Fast',
    description:
      'Guide your runner sphere to the glowing goal before the par time runs out. Complete each level to unlock the next and earn points for the leaderboard.',
    icon: Flag,
    bg: 'bg-[#E8F1EA] text-[#4C7353]',
  },
];

export function InstructionsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-2 text-sm font-bold text-[#6C757D] hover:text-[#343A40]"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="glass-panel rounded-[2rem] p-6 sm:p-8">
        <h1 className="text-2xl font-extrabold text-[#343A40] sm:text-3xl">
          How to Play AR Maze Runner
        </h1>
        <p className="mt-2 text-sm text-[#6C757D]">
          A quick guide to solving 3D augmented reality mazes.
        </p>

        <div className="mt-6 space-y-4">
          {STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex items-start gap-4 rounded-2xl bg-[#F8F7F2] p-4 ring-1 ring-[#343A40]/5"
              >
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${item.bg}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-[#6C757D]">
                    Step {item.step}
                  </span>
                  <h2 className="text-base font-extrabold text-[#343A40]">
                    {item.title}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-[#6C757D]">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            to="/play/1"
            className="ui-button-primary flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-extrabold"
          >
            <Camera className="h-4 w-4" />
            Try Camera Prep
          </Link>
          <Link
            to="/leaderboard"
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#EBF4F9] px-5 py-3.5 text-sm font-bold text-[#343A40] hover:bg-[#DCECF5]"
          >
            <Trophy className="h-4 w-4 text-[#D1A943]" />
            View Leaderboard
          </Link>
        </div>
      </div>
    </div>
  );
}
