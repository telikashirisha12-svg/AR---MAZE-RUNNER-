import {
  BookOpen,
  Compass,
  Home,
  Trophy,
  User,
} from 'lucide-react';
import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useGame } from '../context/GameContext';
import { UserAvatar } from './UserAvatar';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: Home },
  { to: '/how-to-play', label: 'How to Play', icon: BookOpen },
  { to: '/leaderboard', label: 'Leaderboard', icon: Trophy },
  { to: '/profile', label: 'Profile', icon: User },
];

export function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useGame();

  return (
    <div className="app-shell min-h-screen pb-20 text-[#24323B] md:pb-10">
      {/* Top Header */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#101923]/95 text-white shadow-[0_8px_28px_rgba(16,25,35,0.18)] backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-3 sm:px-6">
          {/* Logo & Title */}
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#78E5BF] to-[#44AA9C] text-[#10251F] shadow-[0_0_24px_rgba(97,221,182,0.24)]">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <span className="block whitespace-nowrap font-display text-sm font-extrabold leading-tight text-white sm:text-lg">
                AR Maze Runner
              </span>
              <span className="hidden text-[10px] font-medium text-white/55 sm:block sm:text-[11px]">
                3D Augmented Reality Puzzle
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2 text-sm font-semibold transition-all ${
                      isActive
                        ? 'bg-[#61DDB6]/15 text-[#9AF0D1] ring-1 ring-[#61DDB6]/20'
                        : 'text-white/65 hover:bg-white/8 hover:text-white'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              );
            })}
          </nav>

          {/* Profile / Auth Shortcut */}
          <Link
            to="/profile"
            className="flex shrink-0 items-center gap-2 rounded-full bg-white/8 p-1 shadow-sm ring-1 ring-white/12 transition-all hover:bg-white/12 hover:ring-white/25 sm:pr-3"
          >
            <UserAvatar user={user} size="sm" />
            <div className="hidden text-left sm:block">
              <p className="whitespace-nowrap text-xs font-bold leading-tight text-white">
                {user.displayName}
              </p>
              <p className="text-[10px] font-medium text-white/55">
                Player
              </p>
            </div>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-7">{children}</main>

      {/* Mobile Bottom Navigation */}
      <nav
        className="mobile-nav fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-[#101923]/96 px-2 pt-2 shadow-[0_-8px_28px_rgba(16,25,35,0.14)] backdrop-blur-xl lg:hidden"
        aria-label="Mobile Navigation"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center gap-1 rounded-xl px-1 py-1.5 text-[10px] font-semibold transition-all ${
                    isActive
                      ? 'bg-[#61DDB6]/12 text-[#9AF0D1]'
                      : 'text-white/55 hover:text-white'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" />
                <span className="max-w-full truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
