import type { User } from '@supabase/supabase-js';
import type { PlayerProfile } from '../types/game';
import { supabase } from './supabaseClient';

const USER_STORAGE_KEY = 'ar_maze_runner_user_v1';

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function createLocalProfile(): PlayerProfile {
  return {
    id: 'local-player',
    displayName: 'Maze Runner',
    email: null,
    avatarColor: '#8BAE91',
    avatarInitials: 'MR',
    isLocal: true,
    createdAt: new Date().toISOString(),
  };
}

export function loadCurrentUser(): PlayerProfile {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) {
      const localProfile = createLocalProfile();
      saveLocalUser(localProfile);
      return localProfile;
    }

    const {
      isGuest: legacyIsGuest,
      ...storedProfile
    } = JSON.parse(raw) as Partial<PlayerProfile> & { isGuest?: boolean };
    const isLocal = storedProfile.isLocal ?? legacyIsGuest ?? false;
    const displayName =
      isLocal && storedProfile.displayName === 'Guest Runner'
        ? 'Maze Runner'
        : storedProfile.displayName;

    if (
      !storedProfile.id ||
      !displayName ||
      !storedProfile.avatarColor ||
      !storedProfile.avatarInitials ||
      !storedProfile.createdAt
    ) {
      return createLocalProfile();
    }

    const profile: PlayerProfile = {
      id: isLocal ? 'local-player' : storedProfile.id,
      displayName,
      email: isLocal ? null : (storedProfile.email ?? null),
      avatarColor: storedProfile.avatarColor,
      avatarInitials:
        isLocal && storedProfile.avatarInitials === 'GR'
          ? getInitials(displayName)
          : storedProfile.avatarInitials,
      isLocal,
      createdAt: storedProfile.createdAt,
    };
    saveLocalUser(profile);
    return profile;
  } catch {
    return createLocalProfile();
  }
}

export function saveLocalUser(profile: PlayerProfile): void {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(profile));
}

function mapSupabaseUserToProfile(
  authUser: User,
  dbProfile?: { display_name?: string; avatar_color?: string; created_at?: string } | null
): PlayerProfile {
  const metaName =
    typeof authUser.user_metadata?.display_name === 'string'
      ? authUser.user_metadata.display_name
      : undefined;
  const fallbackName = authUser.email?.split('@')[0] || 'Maze Runner';
  const displayName = dbProfile?.display_name || metaName || fallbackName;
  const avatarColor = dbProfile?.avatar_color || '#8BAE91';

  return {
    id: authUser.id,
    displayName,
    email: authUser.email ?? null,
    avatarColor,
    avatarInitials: getInitials(displayName),
    isLocal: false,
    createdAt: dbProfile?.created_at || authUser.created_at || new Date().toISOString(),
  };
}

export async function fetchProfileForAuthUser(
  authUser: User
): Promise<PlayerProfile> {
  if (!supabase) return mapSupabaseUserToProfile(authUser);

  const { data } = await supabase
    .from('profiles')
    .select('display_name, avatar_color, created_at')
    .eq('id', authUser.id)
    .maybeSingle();

  const profile = mapSupabaseUserToProfile(authUser, data);
  saveLocalUser(profile);
  return profile;
}

