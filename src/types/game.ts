/**
 * Core TypeScript types for AR Maze Runner.
 * Shared across the Dashboard, Level Details, Profile, and Leaderboard.
 */

export type DifficultyName =
  | 'Beginner'
  | 'Easy'
  | 'Medium'
  | 'Medium-Hard'
  | 'Hard'
  | 'Very Hard'
  | 'Final Challenge'
  | 'Expert'
  | 'Master'
  | 'Grandmaster'
  | 'Legend';

export interface MovingObstacleConfig {
  /** Consecutive traversable cells the obstacle patrols between. */
  path: Array<{ row: number; column: number }>;
  /** Patrol speed measured in maze cells per second. */
  speedCellsPerSecond: number;
}

export interface LevelConfig {
  /** Level number (1 to LEVELS.length) */
  id: number;
  /** Short difficulty label, e.g. "Beginner" */
  name: DifficultyName;
  /** Display title, e.g. "Level 1 – Beginner" */
  title: string;
  /** Short description shown on cards */
  description: string;
  /** Longer briefing shown on the Level Details page */
  longDescription: string;
  /** Maze grid dimensions (e.g. 5 means 5x5) */
  gridSize: number;
  /** Target time in seconds for bonus points */
  parTimeSeconds: number;
  /** Maximum possible points for this level */
  maxScore: number;
  /** Accent color token for subtle badge styling */
  badgeColor: 'sage' | 'sky' | 'sun';
  /** 2D layout (1 = wall, 0 = path, 2 = start, 3 = goal) used by Three.js */
  mazeLayout: number[][];
  /** Wall width as a fraction of a cell; values above the default narrow paths slightly. */
  wallScale?: number;
  /** Optional moving hazards, each patrolling a connected series of path cells. */
  movingObstacles?: MovingObstacleConfig[];
}

export interface LevelProgress {
  levelId: number;
  unlocked: boolean;
  completed: boolean;
  bestScore: number | null;
  bestTimeSeconds: number | null;
  attempts: number;
  lastPlayedAt: string | null;
}

export interface PlayerProfile {
  id: string;
  displayName: string;
  email: string | null;
  avatarColor: string;
  avatarInitials: string;
  isLocal: boolean;
  createdAt: string;
}

export interface GameResultPayload {
  levelId: number;
  score: number;
  timeSeconds: number;
  completed: boolean;
  isSimulated: boolean;
  playedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  playerId: string;
  displayName: string;
  avatarColor: string;
  totalScore: number;
  completedLevels: number;
  bestTimeSeconds: number | null;
  isCurrentUser?: boolean;
}
