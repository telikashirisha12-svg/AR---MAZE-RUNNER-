import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { LEVELS } from '../data/levels';
import {
  createLocalProfile,
  fetchProfileForAuthUser,
  loadCurrentUser,
  saveLocalUser,
} from '../services/authService';
import {
  fetchCloudProgress,
  resetCloudProgress,
  saveCloudLevelResult,
} from '../services/databaseService';
import {
  applyLevelResult,
  loadLastResult,
  loadProgress,
  resetStoredProgress,
  saveProgress,
} from '../services/storageService';
import { supabase, SUPABASE_CONFIG } from '../services/supabaseClient';
import type {
  GameResultPayload,
  LevelProgress,
  PlayerProfile,
} from '../types/game';

interface GameContextValue {
  user: PlayerProfile;
  progress: LevelProgress[];
  lastResult: GameResultPayload | null;
  totalScore: number;
  completedCount: number;
  bestOverallTime: number | null;
  nextUnlockedLevelId: number;
  isCloudSynced: boolean;
  recordLevelCompletion: (result: GameResultPayload) => void;
  resetAllProgress: () => Promise<void>;
}

const GameContext = createContext<GameContextValue | undefined>(undefined);

export function GameProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PlayerProfile>(() => loadCurrentUser());
  const [progress, setProgress] = useState<LevelProgress[]>(() => loadProgress());
  const [lastResult, setLastResult] = useState<GameResultPayload | null>(() =>
    loadLastResult()
  );

  // Keep a live copy of progress so mutations don't need to re-create callbacks
  const progressRef = useRef<LevelProgress[]>(progress);
  const applyProgress = useCallback((next: LevelProgress[]) => {
    progressRef.current = next;
    setProgress(next);
  }, []);

  const isCloudSynced = SUPABASE_CONFIG.isConfigured && !user.isLocal;

  // Restore active Supabase session & subscribe to auth state changes
  useEffect(() => {
    if (!supabase) {
      return;
    }

    let mounted = true;

    const syncSession = async () => {
      const {
        data: { session },
      } = await supabase!.auth.getSession();

      if (!mounted) return;

      if (session?.user) {
        const profile = await fetchProfileForAuthUser(session.user);
        const cloudProgress = await fetchCloudProgress(profile.id);
        if (!mounted) return;
        setUser(profile);
        applyProgress(cloudProgress);
        saveProgress(cloudProgress);
      } else {
        const localProfile = createLocalProfile();
        saveLocalUser(localProfile);
        setUser(localProfile);
        applyProgress(loadProgress());
      }
    };

    syncSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      if (session?.user) {
        const profile = await fetchProfileForAuthUser(session.user);
        const cloudProgress = await fetchCloudProgress(profile.id);
        if (!mounted) return;
        setUser(profile);
        applyProgress(cloudProgress);
        saveProgress(cloudProgress);
      } else {
        const localProfile = createLocalProfile();
        saveLocalUser(localProfile);
        setUser(localProfile);
        applyProgress(loadProgress());
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [applyProgress]);

  // Compute dashboard summary metrics from the shared progress data layer
  const stats = useMemo(() => {
    const totalScore = progress.reduce(
      (sum, item) => sum + (item.bestScore ?? 0),
      0
    );

    const completedCount = progress.filter((item) => item.completed).length;

    const times = progress
      .map((item) => item.bestTimeSeconds)
      .filter((t): t is number => t !== null);

    const bestOverallTime = times.length > 0 ? Math.min(...times) : null;

    const nextUncompleted = progress.find((p) => p.unlocked && !p.completed);
    const highestUnlocked = [...progress].reverse().find((p) => p.unlocked);
    const nextUnlockedLevelId =
      nextUncompleted?.levelId ?? highestUnlocked?.levelId ?? LEVELS[0].id;

    return {
      totalScore,
      completedCount,
      bestOverallTime,
      nextUnlockedLevelId,
    };
  }, [progress]);

  const recordLevelCompletion = useCallback(
    (result: GameResultPayload) => {
      const updated = applyLevelResult(progressRef.current, result);
      applyProgress(updated);
      setLastResult(result);

      if (SUPABASE_CONFIG.isConfigured && !user.isLocal) {
        void saveCloudLevelResult(user.id, updated, result);
      }
    },
    [applyProgress, user.id, user.isLocal]
  );

  const resetAllProgress = useCallback(async () => {
    const fresh = resetStoredProgress();
    applyProgress(fresh);
    setLastResult(null);

    if (SUPABASE_CONFIG.isConfigured && !user.isLocal) {
      await resetCloudProgress(user.id);
    }
  }, [applyProgress, user.id, user.isLocal]);

  return (
    <GameContext.Provider
      value={{
        user,
        progress,
        lastResult,
        ...stats,
        isCloudSynced,
        recordLevelCompletion,
        resetAllProgress,
      }}
    >
      {children}
    </GameContext.Provider>
  );
}

export function useGame(): GameContextValue {
  const context = useContext(GameContext);
  if (!context) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
