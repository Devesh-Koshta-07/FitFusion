const GOOGLE_SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let googleScriptPromise: Promise<void> | null = null;

export interface BrowserGoogleProfile {
  googleId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
}

function waitForGoogleScript(resolve: () => void, reject: (error: Error) => void) {
  const startedAt = Date.now();

  const checkGoogle = () => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }

    if (Date.now() - startedAt > 10000) {
      googleScriptPromise = null;
      reject(new Error('Google sign-in failed to initialize.'));
      return;
    }

    window.setTimeout(checkGoogle, 50);
  };

  checkGoogle();
}

export function loadGoogleScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google sign-in is only available in the browser.'));
  }

  if (window.google?.accounts?.oauth2) {
    return Promise.resolve();
  }

  if (!googleScriptPromise) {
    googleScriptPromise = new Promise((resolve, reject) => {
      const existingScript = document.querySelector(`script[src="${GOOGLE_SCRIPT_SRC}"]`) as HTMLScriptElement | null;
      if (existingScript) {
        waitForGoogleScript(resolve, reject);
        return;
      }

      const script = document.createElement('script');
      script.src = GOOGLE_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => waitForGoogleScript(resolve, reject);
      script.onerror = () => {
        googleScriptPromise = null;
        reject(new Error('Failed to load Google sign-in.'));
      };

      document.head.appendChild(script);
    });
  }

  return googleScriptPromise;
}

export async function requestGoogleAuthorizationCode(clientId: string, redirectUri: string): Promise<string> {
  if (!clientId) {
    throw new Error('Google sign-in is not configured.');
  }

  if (!redirectUri) {
    throw new Error('Google redirect URI is not configured.');
  }

  await loadGoogleScript();

  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('Google sign-in is unavailable right now.'));
      return;
    }

    const codeClient = oauth2.initCodeClient({
      client_id: clientId,
      scope: 'openid email profile',
      ux_mode: 'popup',
      redirect_uri: redirectUri,
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error));
          return;
        }

        if (!response.code) {
          reject(new Error('No Google authorization code was returned.'));
          return;
        }

        resolve(response.code);
      },
      error_callback: (error) => {
        reject(new Error(error.message || 'Google authentication was cancelled.'));
      },
    });

    codeClient.requestCode();
  });
}

async function requestGoogleAccessToken(clientId: string): Promise<string> {
  if (!clientId) {
    throw new Error('Google sign-in is not configured.');
  }

  await loadGoogleScript();

  return new Promise((resolve, reject) => {
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      reject(new Error('Google sign-in is unavailable right now.'));
      return;
    }

    const tokenClient = oauth2.initTokenClient({
      client_id: clientId,
      scope: 'openid email profile',
      callback: (response) => {
        if (response.error) {
          reject(new Error(response.error_description || response.error));
          return;
        }

        if (!response.access_token) {
          reject(new Error('No Google access token was returned.'));
          return;
        }

        resolve(response.access_token);
      },
      error_callback: (error) => {
        reject(new Error(error.message || 'Google authentication was cancelled.'));
      },
    });

    tokenClient.requestAccessToken({ prompt: 'consent' });
  });
}

export async function requestGoogleProfile(clientId: string): Promise<BrowserGoogleProfile> {
  const accessToken = await requestGoogleAccessToken(clientId);
  const response = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  const payload = await response.json() as {
    sub?: string;
    email?: string;
    email_verified?: boolean;
    given_name?: string;
    family_name?: string;
    name?: string;
    picture?: string;
  };

  if (!response.ok || !payload.sub || !payload.email) {
    throw new Error('Failed to fetch Google profile information.');
  }

  if (!payload.email_verified) {
    throw new Error('Google account email must be verified before signing in.');
  }

  const fallbackName = payload.name?.trim() || payload.email.split('@')[0] || 'Google User';
  const [fallbackFirstName, ...fallbackLastNameParts] = fallbackName.split(/\s+/);

  return {
    googleId: payload.sub,
    email: payload.email.trim().toLowerCase(),
    firstName: payload.given_name?.trim() || fallbackFirstName || 'Google',
    lastName: payload.family_name?.trim() || fallbackLastNameParts.join(' ') || 'User',
    avatar: payload.picture,
  };
}
