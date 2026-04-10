interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleUserInfoResponse {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  given_name?: string;
  family_name?: string;
  name?: string;
  picture?: string;
}

export interface GoogleProfile {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
}

function normalizeRedirectUri(redirectUri: string) {
  return redirectUri.trim().replace(/\/$/, '');
}

function buildNameParts(profile: GoogleUserInfoResponse) {
  const fallbackName = profile.name?.trim() || profile.email?.split('@')[0] || 'Google User';
  const [fallbackFirstName, ...fallbackLastNameParts] = fallbackName.split(/\s+/);

  return {
    firstName: profile.given_name?.trim() || fallbackFirstName || 'Google',
    lastName: profile.family_name?.trim() || fallbackLastNameParts.join(' ') || 'User',
  };
}

export async function exchangeGoogleCodeForProfile(code: string, redirectUri: string): Promise<GoogleProfile> {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const normalizedRedirectUri = normalizeRedirectUri(redirectUri);

  if (!clientId || !clientSecret || !normalizedRedirectUri) {
    throw new Error('Google sign-in is not configured on the server.');
  }

  const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: normalizedRedirectUri,
      grant_type: 'authorization_code',
    }),
  });

  const tokenData = await tokenResponse.json() as GoogleTokenResponse;
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || 'Failed to exchange Google authorization code.');
  }

  const userInfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });

  const userInfo = await userInfoResponse.json() as GoogleUserInfoResponse;
  if (!userInfoResponse.ok || !userInfo.sub || !userInfo.email) {
    throw new Error('Failed to fetch Google profile information.');
  }

  if (!userInfo.email_verified) {
    throw new Error('Google account email must be verified before signing in.');
  }

  const { firstName, lastName } = buildNameParts(userInfo);

  return {
    googleId: userInfo.sub,
    email: userInfo.email.trim().toLowerCase(),
    firstName,
    lastName,
    avatar: userInfo.picture,
  };
}
