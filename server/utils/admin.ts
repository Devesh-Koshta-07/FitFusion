import User, { IUser } from '../models/User';

const DEFAULT_ADMIN_EMAIL = 'ag2631897@gmail.com';
export type AppRole = 'member' | 'trainer' | 'admin';

function getConfiguredAdminEmails() {
  return new Set(
    (process.env.ADMIN_EMAILS || DEFAULT_ADMIN_EMAIL)
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean),
  );
}

export function isConfiguredAdminEmail(email: string | undefined | null) {
  if (!email) {
    return false;
  }

  return getConfiguredAdminEmails().has(email.trim().toLowerCase());
}

export function getConfiguredRole(email: string | undefined | null, currentRole: AppRole = 'member'): AppRole {
  return isConfiguredAdminEmail(email) ? 'admin' : currentRole;
}

export async function ensureAdminUserRole(user: IUser) {
  const configuredRole = getConfiguredRole(user.email, user.role);

  if (configuredRole === user.role) {
    return user;
  }

  return await User.findByIdAndUpdate(user._id, { role: configuredRole }, { new: true }) || user;
}
