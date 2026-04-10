export {};

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: {
          initCodeClient(config: GoogleCodeClientConfig): GoogleCodeClient;
          initTokenClient(config: GoogleTokenClientConfig): GoogleTokenClient;
        };
      };
    };
  }

  interface GoogleCodeClientConfig {
    client_id: string;
    scope: string;
    ux_mode?: 'popup' | 'redirect';
    redirect_uri?: string;
    callback: (response: GoogleCodeResponse) => void;
    error_callback?: (error: GoogleCodeError) => void;
  }

  interface GoogleCodeClient {
    requestCode(): void;
  }

  interface GoogleCodeResponse {
    code?: string;
    error?: string;
    error_description?: string;
  }

  interface GoogleCodeError {
    message?: string;
    type?: string;
  }

  interface GoogleTokenClientConfig {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: GoogleTokenError) => void;
  }

  interface GoogleTokenClient {
    requestAccessToken(options?: { prompt?: string }): void;
  }

  interface GoogleTokenResponse {
    access_token?: string;
    error?: string;
    error_description?: string;
  }

  interface GoogleTokenError {
    message?: string;
    type?: string;
  }
}
