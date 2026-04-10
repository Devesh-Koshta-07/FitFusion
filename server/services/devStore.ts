import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { GoogleProfile } from './googleAuthService';
import { getConfiguredRole, type AppRole } from '../utils/admin';
import type { AppUserLike } from '../utils/auth';

const STORE_DIRECTORY = path.resolve(process.cwd(), '.data');
const STORE_FILE = path.join(STORE_DIRECTORY, 'dev-store.json');
const DEFAULT_DASHBOARD_WIDGETS = ['greeting', 'stats', 'workout', 'progress', 'announcements'];
const DEFAULT_THEME_ACCENT = '#CCFF00';

export interface StoredUser extends AppUserLike {
  _id: string;
  password?: string;
  googleId?: string;
  refreshToken?: string | null;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  height?: number;
  weight?: number;
  bodyFatPercentage?: number;
  fitnessGoal?: 'lose_fat' | 'build_muscle' | 'improve_fitness' | 'general_health';
  experienceLevel?: 'beginner' | 'intermediate' | 'advanced';
  trainingDaysPerWeek?: number;
  equipmentAccess?: 'full_gym' | 'limited' | 'bodyweight';
  dietaryPreference?: 'vegetarian' | 'non_vegetarian' | 'vegan' | 'jain';
  allergies?: string[];
  activityLevel?: 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
  onboardingCompleted: boolean;
  fcmToken?: string;
  dashboardWidgets: string[];
  themeAccent: string;
  darkMode: boolean;
  isActive: boolean;
  deletionScheduledAt?: string;
  createdAt: string;
  updatedAt: string;
}

interface DevStore {
  users: StoredUser[];
}

type BaseUserRecordInput =
  Pick<StoredUser, 'email' | 'firstName' | 'lastName' | 'authProvider'> &
  Partial<Omit<StoredUser, '_id' | 'createdAt' | 'updatedAt' | 'email' | 'firstName' | 'lastName' | 'authProvider'>> & {
    role?: AppRole;
  };

export type ProfileUpdateInput = Partial<
  Pick<
    StoredUser,
    | 'firstName'
    | 'lastName'
    | 'phone'
    | 'avatar'
    | 'dateOfBirth'
    | 'gender'
    | 'height'
    | 'weight'
    | 'bodyFatPercentage'
    | 'fitnessGoal'
    | 'experienceLevel'
    | 'trainingDaysPerWeek'
    | 'equipmentAccess'
    | 'dietaryPreference'
    | 'allergies'
    | 'activityLevel'
    | 'onboardingCompleted'
    | 'fcmToken'
    | 'dashboardWidgets'
    | 'themeAccent'
    | 'darkMode'
    | 'role'
    | 'isActive'
    | 'deletionScheduledAt'
  >
>;

interface CreateLocalUserInput {
  email: string;
  phone: string;
  passwordHash: string;
  firstName: string;
  lastName: string;
}

let writeQueue: Promise<unknown> = Promise.resolve();

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function normalizePhone(phone: string) {
  return phone.trim();
}

function cloneUser(user: StoredUser) {
  return { ...user };
}

function serializeOptionalDate(value: unknown) {
  if (value instanceof Date) {
    return value.toISOString();
  }

  if (typeof value === 'string') {
    return value;
  }

  return undefined;
}

async function ensureStoreFile() {
  await mkdir(STORE_DIRECTORY, { recursive: true });

  try {
    await readFile(STORE_FILE, 'utf8');
  } catch {
    const initialStore: DevStore = { users: [] };
    await writeFile(STORE_FILE, JSON.stringify(initialStore, null, 2), 'utf8');
  }
}

async function readStore(): Promise<DevStore> {
  await ensureStoreFile();

  try {
    const raw = await readFile(STORE_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<DevStore>;

    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
    };
  } catch {
    return { users: [] };
  }
}

async function writeStore(store: DevStore) {
  await ensureStoreFile();
  await writeFile(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

async function withStoreMutation<T>(mutate: (store: DevStore) => Promise<T> | T): Promise<T> {
  const run = async () => {
    const store = await readStore();
    const result = await mutate(store);
    await writeStore(store);
    return result;
  };

  const nextRun = writeQueue.then(run, run);
  writeQueue = nextRun.then(() => undefined, () => undefined);
  return nextRun;
}

function createBaseUserRecord(partial: BaseUserRecordInput): StoredUser {
  const timestamp = new Date().toISOString();

  return {
    _id: randomUUID(),
    email: normalizeEmail(partial.email),
    phone: partial.phone ? normalizePhone(partial.phone) : undefined,
    password: partial.password,
    firstName: partial.firstName.trim(),
    lastName: partial.lastName.trim(),
    role: getConfiguredRole(partial.email, partial.role || 'member'),
    authProvider: partial.authProvider,
    googleId: partial.googleId,
    avatar: partial.avatar,
    dateOfBirth: serializeOptionalDate(partial.dateOfBirth),
    gender: partial.gender,
    height: partial.height,
    weight: partial.weight,
    bodyFatPercentage: partial.bodyFatPercentage,
    fitnessGoal: partial.fitnessGoal,
    experienceLevel: partial.experienceLevel,
    trainingDaysPerWeek: partial.trainingDaysPerWeek,
    equipmentAccess: partial.equipmentAccess,
    dietaryPreference: partial.dietaryPreference,
    allergies: partial.allergies,
    activityLevel: partial.activityLevel,
    onboardingCompleted: partial.onboardingCompleted ?? false,
    fcmToken: partial.fcmToken,
    refreshToken: partial.refreshToken ?? null,
    dashboardWidgets: partial.dashboardWidgets || [...DEFAULT_DASHBOARD_WIDGETS],
    themeAccent: partial.themeAccent || DEFAULT_THEME_ACCENT,
    darkMode: partial.darkMode ?? true,
    isActive: partial.isActive ?? true,
    deletionScheduledAt: serializeOptionalDate(partial.deletionScheduledAt),
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function applyUserUpdates(user: StoredUser, updates: ProfileUpdateInput): StoredUser {
  const nextUser: StoredUser = {
    ...user,
    ...updates,
    role: getConfiguredRole(user.email, updates.role || user.role),
    phone: updates.phone !== undefined ? normalizePhone(updates.phone) : user.phone,
    dateOfBirth:
      updates.dateOfBirth !== undefined ? serializeOptionalDate(updates.dateOfBirth) : user.dateOfBirth,
    deletionScheduledAt:
      updates.deletionScheduledAt !== undefined
        ? serializeOptionalDate(updates.deletionScheduledAt)
        : user.deletionScheduledAt,
    updatedAt: new Date().toISOString(),
  };

  return nextUser;
}

export async function findUserById(id: string) {
  const store = await readStore();
  const user = store.users.find((candidate) => candidate._id === id);
  return user ? cloneUser(user) : null;
}

export async function findUserByEmail(email: string) {
  const normalizedEmail = normalizeEmail(email);
  const store = await readStore();
  const user = store.users.find((candidate) => candidate.email === normalizedEmail);
  return user ? cloneUser(user) : null;
}

export async function findUserByPhone(phone: string) {
  const normalizedPhone = normalizePhone(phone);
  const store = await readStore();
  const user = store.users.find((candidate) => candidate.phone === normalizedPhone);
  return user ? cloneUser(user) : null;
}

export async function findUserByGoogleId(googleId: string) {
  const store = await readStore();
  const user = store.users.find((candidate) => candidate.googleId === googleId);
  return user ? cloneUser(user) : null;
}

export async function createLocalUser(input: CreateLocalUserInput) {
  return withStoreMutation(async (store) => {
    const user = createBaseUserRecord({
      email: input.email,
      phone: input.phone,
      password: input.passwordHash,
      firstName: input.firstName,
      lastName: input.lastName,
      authProvider: 'local',
    });

    store.users.push(user);
    return cloneUser(user);
  });
}

export async function upsertGoogleUser(profile: GoogleProfile) {
  return withStoreMutation(async (store) => {
    const existingIndex = store.users.findIndex(
      (candidate) => candidate.googleId === profile.googleId || candidate.email === profile.email,
    );

    if (existingIndex === -1) {
      const user = createBaseUserRecord({
        email: profile.email,
        firstName: profile.firstName,
        lastName: profile.lastName,
        avatar: profile.avatar,
        googleId: profile.googleId,
        authProvider: 'google',
      });

      store.users.push(user);
      return cloneUser(user);
    }

    const existingUser = store.users[existingIndex];
    const nextUser = applyUserUpdates(existingUser, {
      firstName: existingUser.firstName || profile.firstName,
      lastName: existingUser.lastName || profile.lastName,
      avatar: existingUser.avatar || profile.avatar,
      role: existingUser.role,
    });

    nextUser.googleId = existingUser.googleId || profile.googleId;
    nextUser.authProvider = existingUser.authProvider || 'google';
    nextUser.updatedAt = new Date().toISOString();

    store.users[existingIndex] = nextUser;
    return cloneUser(nextUser);
  });
}

export async function setRefreshToken(userId: string, refreshToken: string | null) {
  return withStoreMutation(async (store) => {
    const index = store.users.findIndex((candidate) => candidate._id === userId);
    if (index === -1) {
      return null;
    }

    const nextUser = applyUserUpdates(store.users[index], {});
    nextUser.refreshToken = refreshToken;
    store.users[index] = nextUser;

    return cloneUser(nextUser);
  });
}

export async function ensureConfiguredAdminUser(user: StoredUser) {
  const targetRole = getConfiguredRole(user.email, user.role);
  if (targetRole === user.role) {
    return user;
  }

  return await updateUser(user._id, { role: targetRole }) || { ...user, role: targetRole };
}

export async function updateUser(userId: string, updates: ProfileUpdateInput) {
  return withStoreMutation(async (store) => {
    const index = store.users.findIndex((candidate) => candidate._id === userId);
    if (index === -1) {
      return null;
    }

    const nextUser = applyUserUpdates(store.users[index], updates);
    store.users[index] = nextUser;
    return cloneUser(nextUser);
  });
}

export async function scheduleUserDeletion(userId: string, deletionDate: Date) {
  return updateUser(userId, {
    isActive: false,
    deletionScheduledAt: deletionDate.toISOString(),
  });
}

export async function listMembers(options: { search?: string; page?: number; limit?: number }) {
  const page = Math.max(options.page || 1, 1);
  const limit = Math.max(options.limit || 20, 1);
  const query = options.search?.trim().toLowerCase();
  const store = await readStore();

  let members = store.users.filter((user) => user.role === 'member');

  if (query) {
    members = members.filter((user) =>
      [user.firstName, user.lastName, user.email].some((value) => value.toLowerCase().includes(query)),
    );
  }

  members.sort((left, right) => right.createdAt.localeCompare(left.createdAt));

  const total = members.length;
  const start = (page - 1) * limit;
  const paginatedMembers = members.slice(start, start + limit).map(cloneUser);

  return {
    members: paginatedMembers,
    total,
    page,
    totalPages: Math.max(Math.ceil(total / limit), 1),
  };
}

export async function getAdminDashboardData() {
  const store = await readStore();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const activeMembers = store.users.filter((user) => user.role === 'member' && user.isActive);
  const newSignups = activeMembers.filter((user) => new Date(user.createdAt) >= monthStart).length;

  return {
    totalMembers: activeMembers.length,
    newSignups,
    activeMembers: activeMembers.length,
    todayAttendance: 0,
    shopRevenue: 0,
    expiringMemberships: 0,
    lowStockProducts: [] as Array<{ _id: string; name?: string; stock?: number }>,
  };
}

export async function getAdminAnalyticsData() {
  return {
    workoutPopularity: [] as Array<{ _id: string; count: number }>,
    shopAnalytics: {},
    peakHours: [] as Array<{ _id: { hour: number; day: number }; count: number }>,
  };
}

export async function getAdminMemberDetail(userId: string) {
  const user = await findUserById(userId);
  if (!user) {
    return null;
  }

  return {
    member: user,
    membership: null,
    recentWorkouts: [],
    recentAttendance: [],
    orders: [],
  };
}
