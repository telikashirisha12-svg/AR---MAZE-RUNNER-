import type { PlayerProfile } from '../types/game';

interface UserAvatarProps {
  user: PlayerProfile;
  size?: 'sm' | 'md' | 'lg';
  showStatus?: boolean;
}

const SIZE_CLASSES = {
  sm: 'h-9 w-9 text-xs',
  md: 'h-11 w-11 text-sm',
  lg: 'h-16 w-16 text-xl',
};

export function UserAvatar({
  user,
  size = 'md',
  showStatus = false,
}: UserAvatarProps) {
  return (
    <div className="flex items-center gap-3">
      <div
        className={`${SIZE_CLASSES[size]} flex shrink-0 items-center justify-center rounded-full font-bold text-white shadow-sm ring-2 ring-white`}
        style={{ backgroundColor: user.avatarColor }}
        aria-label={user.displayName}
      >
        {user.avatarInitials}
      </div>
      {showStatus && (
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-[#343A40]">
            {user.displayName}
          </p>
          <span
            className="inline-flex items-center rounded-full bg-[#E8F1EA] px-2 py-0.5 text-[11px] font-medium text-[#4C7353]"
          >
            Player
          </span>
        </div>
      )}
    </div>
  );
}
