import { User, UserRole, AuthProviderType } from '../types';

export const DEFAULT_USERS: User[] = [
  {
    id: 'user-contractor-1',
    authProviderUserId: 'auth-google-omkar',
    name: 'Omkar (Contractor)',
    fullName: 'Omkar Contractor',
    role: 'CONTRACTOR',
    email: 'omkar@krtisphere.com',
    emailVerified: true,
    phone: '+91 99234 55667',
    phoneVerified: true,
    pin: '1111',
    companyName: 'Omkar Infrastructure & Builders',
    avatar: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=250',
    profileImageUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&q=80&w=250',
    onboardingCompleted: true,
    accountStatus: 'ACTIVE',
    linkedProviders: ['google', 'phone'],
    createdAt: '2026-01-01T00:00:00.000Z',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'user-sub-1',
    authProviderUserId: 'auth-phone-rushi',
    name: 'Rushi Khalate (Site Supervisor)',
    fullName: 'Rushi Khalate',
    role: 'SUBCONTRACTOR',
    email: 'rushi.khalate@krtisphere.com',
    emailVerified: false,
    phone: '+91 97654 11223',
    phoneVerified: true,
    pin: '2222',
    companyName: 'Kothrud Site Management',
    assignedProjectIds: ['proj-1'],
    assignedSiteIds: ['site-101', 'site-1'],
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    profileImageUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    onboardingCompleted: true,
    accountStatus: 'ACTIVE',
    linkedProviders: ['phone'],
    createdAt: '2026-01-15T00:00:00.000Z',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'user-sub-2',
    authProviderUserId: 'auth-phone-padmakar',
    name: 'Padmakar (Site Supervisor)',
    fullName: 'Padmakar Supervisor',
    role: 'SUBCONTRACTOR',
    email: 'padmakar@krtisphere.com',
    emailVerified: true,
    phone: '+91 98811 44332',
    phoneVerified: true,
    pin: '3333',
    companyName: 'Katraj Operations',
    assignedProjectIds: ['proj-1', 'proj-2'],
    assignedSiteIds: ['site-102', 'site-201', 'site-2'],
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    profileImageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=250',
    onboardingCompleted: true,
    accountStatus: 'ACTIVE',
    linkedProviders: ['phone', 'google'],
    createdAt: '2026-02-01T00:00:00.000Z',
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'user-client-1',
    authProviderUserId: 'auth-phone-ramesh',
    name: 'Ramesh Chavan (Client)',
    fullName: 'Ramesh Chavan',
    role: 'CLIENT',
    email: 'ramesh.chavan@gmail.com',
    emailVerified: true,
    phone: '+91 98220 12345',
    phoneVerified: true,
    pin: '4444',
    companyName: 'Client - Shanti Heights Flat 402',
    assignedProjectIds: ['proj-1', 'a1111111-1111-1111-1111-111111111111'],
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',
    profileImageUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&q=80&w=250',
    onboardingCompleted: true,
    accountStatus: 'ACTIVE',
    linkedProviders: ['phone'],
    createdAt: '2026-02-10T00:00:00.000Z',
    lastLoginAt: new Date().toISOString(),
  },
];

export const USERS = DEFAULT_USERS;

const STORAGE_USERS_KEY = 'kritisphere_users_registry_v2';
const SESSION_KEY = 'kritisphere:session_user_id';
const sessionListeners: Set<(user: User | null) => void> = new Set();

/**
 * Get all registered user profiles from localStorage
 */
export function getAllUsers(): User[] {
  try {
    const saved = localStorage.getItem(STORAGE_USERS_KEY);
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    console.warn('[Session] Failed to read user registry:', e);
  }
  return DEFAULT_USERS;
}

/**
 * Save user profile registry to localStorage
 */
export function saveAllUsers(users: User[]): void {
  try {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
  } catch (e) {
    console.warn('[Session] Failed to save user registry:', e);
  }
}

/**
 * Get active logged-in User object
 */
export function getActiveUser(): User | null {
  try {
    const userId = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!userId) return null;
    const users = getAllUsers();
    return users.find((u) => u.id === userId) || null;
  } catch (e) {
    return null;
  }
}

/**
 * Get the currently logged-in user ID from session
 */
export function getSession(): string | null {
  const activeUser = getActiveUser();
  return activeUser ? activeUser.id : null;
}

/**
 * Set active user session
 */
export function setActiveUserSession(user: User): void {
  try {
    sessionStorage.setItem(SESSION_KEY, user.id);
    localStorage.setItem(SESSION_KEY, user.id);
  } catch (e) {
    console.warn('[Session] Failed to write session key:', e);
  }
  notifySessionListeners(user);
}

/**
 * Sign in as a demo persona by ID and optional PIN
 */
export function signIn(userId: string, pin?: string): { success: boolean; error?: string } {
  const users = getAllUsers();
  const targetUser = users.find((u) => u.id === userId);
  if (!targetUser) {
    return { success: false, error: 'User persona not found.' };
  }

  if (pin !== undefined && pin.trim() !== '' && targetUser.pin && targetUser.pin !== pin.trim()) {
    return { success: false, error: 'Invalid PIN entered.' };
  }

  // Update last login timestamp
  const updatedUser: User = {
    ...targetUser,
    lastLoginAt: new Date().toISOString(),
  };
  updateUserProfile(updatedUser);
  setActiveUserSession(updatedUser);
  return { success: true };
}

/**
 * Create or retrieve user identity after Google or Phone OTP authentication
 */
export function findOrCreateAuthUser(params: {
  provider: AuthProviderType;
  providerUid: string;
  email?: string;
  emailVerified?: boolean;
  phone?: string;
  phoneVerified?: boolean;
  displayName?: string;
  photoURL?: string;
}): { user: User; isNewUser: boolean } {
  const users = getAllUsers();

  // Search by provider identity reference or matching verified email / phone
  let existing = users.find(
    (u) =>
      u.authProviderUserId === params.providerUid ||
      (params.email && u.email && u.email.toLowerCase() === params.email.toLowerCase()) ||
      (params.phone && u.phone && u.phone.replace(/[^\d+]/g, '') === params.phone.replace(/[^\d+]/g, ''))
  );

  if (existing) {
    // Existing user found - update provider identity and verification status if needed
    const linkedProviders = existing.linkedProviders || [];
    if (!linkedProviders.includes(params.provider)) {
      linkedProviders.push(params.provider);
    }

    const updated: User = {
      ...existing,
      authProviderUserId: existing.authProviderUserId || params.providerUid,
      email: existing.email || params.email,
      emailVerified: existing.emailVerified || params.emailVerified || false,
      phone: existing.phone || params.phone,
      phoneVerified: existing.phoneVerified || params.phoneVerified || false,
      linkedProviders,
      lastLoginAt: new Date().toISOString(),
    };
    updateUserProfile(updated);
    return { user: updated, isNewUser: false };
  }

  // Create new user profile skeleton requiring onboarding
  const newUserId = `user-${params.provider}-${Date.now()}`;
  const newUser: User = {
    id: newUserId,
    authProviderUserId: params.providerUid,
    name: params.displayName || (params.email ? params.email.split('@')[0] : 'KritiSphere User'),
    fullName: params.displayName || '',
    role: 'SUBCONTRACTOR', // Default role until onboarding selection
    email: params.email || '',
    emailVerified: params.emailVerified || false,
    phone: params.phone || '',
    phoneVerified: params.phoneVerified || false,
    avatar: params.photoURL || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    profileImageUrl: params.photoURL || '',
    pin: '1234',
    onboardingCompleted: false,
    accountStatus: 'ACTIVE',
    linkedProviders: [params.provider],
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  };

  const updatedUsers = [newUser, ...users];
  saveAllUsers(updatedUsers);
  return { user: newUser, isNewUser: true };
}

/**
 * Save / Update user profile
 */
export function updateUserProfile(updatedUser: User): void {
  const users = getAllUsers();
  const index = users.findIndex((u) => u.id === updatedUser.id);
  let newUsers: User[];
  if (index >= 0) {
    newUsers = [...users];
    newUsers[index] = { ...updatedUser, updatedAt: new Date().toISOString() };
  } else {
    newUsers = [updatedUser, ...users];
  }
  saveAllUsers(newUsers);

  // If updating current active session user
  const active = getActiveUser();
  if (active && active.id === updatedUser.id) {
    setActiveUserSession(updatedUser);
  }
}

/**
 * Complete role onboarding for a user
 */
export function completeOnboarding(
  userId: string,
  onboardingData: {
    fullName: string;
    role: UserRole;
    companyName?: string;
    email?: string;
    phone?: string;
  }
): User {
  const users = getAllUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    throw new Error('User account not found for onboarding');
  }

  const updated: User = {
    ...target,
    name: onboardingData.fullName,
    fullName: onboardingData.fullName,
    role: onboardingData.role,
    companyName: onboardingData.companyName || '',
    email: onboardingData.email || target.email,
    phone: onboardingData.phone || target.phone,
    onboardingCompleted: true,
    updatedAt: new Date().toISOString(),
  };

  updateUserProfile(updated);
  setActiveUserSession(updated);
  return updated;
}

/**
 * Link an additional provider (Google or Phone) to active user
 */
export function linkProviderToAccount(
  userId: string,
  provider: AuthProviderType,
  details: { email?: string; phone?: string }
): User {
  const users = getAllUsers();
  const target = users.find((u) => u.id === userId);
  if (!target) {
    throw new Error('User not found to link provider');
  }

  const linkedProviders = target.linkedProviders || [];
  if (!linkedProviders.includes(provider)) {
    linkedProviders.push(provider);
  }

  const updated: User = {
    ...target,
    linkedProviders,
    email: details.email || target.email,
    emailVerified: details.email ? true : target.emailVerified,
    phone: details.phone || target.phone,
    phoneVerified: details.phone ? true : target.phoneVerified,
    updatedAt: new Date().toISOString(),
  };

  updateUserProfile(updated);
  setActiveUserSession(updated);
  return updated;
}

/**
 * Sign out the current tab's user
 */
export function signOut(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.clear();
    localStorage.removeItem('kritisphere_active_user');
    localStorage.removeItem('kritisphere_session_user_id');
  } catch (err) {
    console.warn('[Session] Failed to clear session:', err);
  }
  if (window.location.hash) {
    window.location.hash = '';
  }
  notifySessionListeners(null);
}

/**
 * Subscribe to session changes
 */
export function onSessionChange(cb: (user: User | null) => void): () => void {
  sessionListeners.add(cb);
  return () => {
    sessionListeners.delete(cb);
  };
}

function notifySessionListeners(user: User | null): void {
  sessionListeners.forEach((listener) => {
    try {
      listener(user);
    } catch (e) {
      console.error('[Session] Error in session listener:', e);
    }
  });
}

/**
 * Resolve a User object by ID
 */
export function getUserById(id: string): User | undefined {
  const users = getAllUsers();
  return users.find((u) => u.id === id);
}
