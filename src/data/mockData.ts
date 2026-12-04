import type { LeaderboardEntry } from '../types/game';

/**
 * TEMPORARY LOCAL DEVELOPMENT DATA
 * ---------------------------------------------------------------------------
 * This file is intentionally separated from real backend services.
 * In Prompt 3, LeaderboardPage will fetch live records from Supabase instead
 * of merging with these sample players.
 */
export const MOCK_LEADERBOARD_PLAYERS: Omit<LeaderboardEntry, 'rank'>[] = [
  {
    playerId: 'mock-1',
    displayName: 'Maya Lin',
    avatarColor: '#8BAE91',
    totalScore: 4650,
    completedLevels: 5,
    bestTimeSeconds: 22,
  },
  {
    playerId: 'mock-2',
    displayName: 'Liam Patel',
    avatarColor: '#A9C9DC',
    totalScore: 3920,
    completedLevels: 4,
    bestTimeSeconds: 26,
  },
  {
    playerId: 'mock-3',
    displayName: 'Sofia Reyes',
    avatarColor: '#F2D58A',
    totalScore: 2850,
    completedLevels: 3,
    bestTimeSeconds: 28,
  },
  {
    playerId: 'mock-4',
    displayName: 'Noah Kim',
    avatarColor: '#8BAE91',
    totalScore: 1420,
    completedLevels: 2,
    bestTimeSeconds: 31,
  },
  {
    playerId: 'mock-5',
    displayName: 'Elena Brooks',
    avatarColor: '#A9C9DC',
    totalScore: 680,
    completedLevels: 1,
    bestTimeSeconds: 35,
  },
];
