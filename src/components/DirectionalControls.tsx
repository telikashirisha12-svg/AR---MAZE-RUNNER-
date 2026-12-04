import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';
import type { DirectionInput } from '../types/webxr';

interface DirectionalControlsProps {
  disabled?: boolean;
  onDirectionChange: (dir: keyof DirectionInput, pressed: boolean) => void;
}

/**
 * Large, touch-friendly directional pad for moving the 3D ball on mobile screens.
 * Supports press-and-hold via pointer events without triggering page scroll.
 */
export function DirectionalControls({
  disabled = false,
  onDirectionChange,
}: DirectionalControlsProps) {
  const bindButton = (dir: keyof DirectionInput) => ({
    onPointerDown: (e: React.PointerEvent) => {
      if (disabled) return;
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
      onDirectionChange(dir, true);
    },
    onPointerUp: (e: React.PointerEvent) => {
      e.preventDefault();
      onDirectionChange(dir, false);
    },
    onPointerCancel: () => onDirectionChange(dir, false),
    onLostPointerCapture: () => onDirectionChange(dir, false),
  });

  const btnBase =
    'flex h-14 w-14 sm:h-16 sm:w-16 touch-none select-none items-center justify-center rounded-2xl border border-white/20 bg-[#101923]/85 text-white shadow-[0_10px_26px_rgba(2,10,15,0.35)] backdrop-blur-xl transition-all hover:border-[#61DDB6]/45 hover:bg-[#172B36] active:scale-95 active:border-[#61DDB6] active:bg-[#2DAE92] active:text-[#10251F] disabled:opacity-45';

  return (
    <div
      className="grid grid-cols-3 gap-2.5 touch-none select-none"
      aria-label="Maze Directional Controls"
    >
      <div />
      <button
        type="button"
        disabled={disabled}
        aria-label="Move Up"
        className={btnBase}
        {...bindButton('up')}
      >
        <ArrowUp className="h-7 w-7" />
      </button>
      <div />

      <button
        type="button"
        disabled={disabled}
        aria-label="Move Left"
        className={btnBase}
        {...bindButton('left')}
      >
        <ArrowLeft className="h-7 w-7" />
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-label="Move Down"
        className={btnBase}
        {...bindButton('down')}
      >
        <ArrowDown className="h-7 w-7" />
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-label="Move Right"
        className={btnBase}
        {...bindButton('right')}
      >
        <ArrowRight className="h-7 w-7" />
      </button>
    </div>
  );
}
