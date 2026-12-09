/**
 * How long a tab opened without a session waits for an open tab to share
 * one. Open tabs answer at once; this only bounds the wait when none exists.
 */
const OTHER_TABS_TIMEOUT_MS = 200;

export class TokenService {
  private static readonly ACCESS_TOKEN_KEY = 'ocf_access_token';
  private static readonly EXPIRES_AT_KEY = 'ocf_expires_at';
  private static readonly REMEMBER_ME_KEY = 'ocf_remember_me';

  // Tabs of this origin talk on this channel. A session opened without
  // "remember me" lives in one tab's sessionStorage, which a new tab cannot
  // read, so the new tab asks the open ones for it.
  private readonly otherTabs = typeof BroadcastChannel === 'undefined'
    ? null
    : new BroadcastChannel('ocf-session');

  private signedOutElsewhere: (() => void) | null = null;

  constructor() {
    this.otherTabs?.addEventListener('message', (event: MessageEvent) => {
      if (event.data?.type === 'session-request') this.handOverSession();
      if (event.data?.type === 'signed-out') {
        // A page being torn down may have lost its storage already.
        if (typeof localStorage !== 'undefined') this.removeStoredTokens();
        this.signedOutElsewhere?.();
      }
    });
  }

  /** What this tab does when another one signs out. */
  onSignedOutElsewhere(handler: () => void): void {
    this.signedOutElsewhere = handler;
  }

  // A "remember me" session is in localStorage, which every tab reads
  // already; only this tab's own sessionStorage one needs handing over.
  private handOverSession(): void {
    const token = sessionStorage.getItem(TokenService.ACCESS_TOKEN_KEY);
    if (token) this.otherTabs?.postMessage({ type: 'session', token });
  }

  /**
   * A tab with no session takes the one an open tab holds, kept in this tab's
   * sessionStorage: closing every tab still ends a session opened without
   * "remember me". Resolves once adopted, or when no tab answers in time.
   */
  adoptSessionFromOtherTabs(): Promise<void> {
    const channel = this.otherTabs;
    if (!channel || this.getAccessToken()) return Promise.resolve();

    return new Promise(resolve => {
      const done = () => {
        clearTimeout(timer);
        channel.removeEventListener('message', onMessage);
        resolve();
      };
      const onMessage = (event: MessageEvent) => {
        if (event.data?.type !== 'session' || !event.data.token) return;
        this.setAccessToken(event.data.token, false);
        done();
      };
      const timer = setTimeout(done, OTHER_TABS_TIMEOUT_MS);
      channel.addEventListener('message', onMessage);
      channel.postMessage({ type: 'session-request' });
    });
  }

  close(): void {
    this.otherTabs?.close();
  }

  getAccessToken(): string | null {
    // Check both localStorage and sessionStorage
    return localStorage.getItem(TokenService.ACCESS_TOKEN_KEY) ||
           sessionStorage.getItem(TokenService.ACCESS_TOKEN_KEY);
  }

  setAccessToken(token: string, rememberMe: boolean = false): void {
    // getAccessToken reads localStorage first: an older remembered token left
    // there would shadow a new session-only one, and the login would end on a
    // 401. A new login replaces every older token.
    this.clearTokens();
    const storage = rememberMe ? localStorage : sessionStorage;
    storage.setItem(TokenService.ACCESS_TOKEN_KEY, token);

    // Calculer la date d'expiration (1h par défaut si on ne peut pas parser le JWT)
    const expiresAt = this.extractExpirationFromToken(token);
    storage.setItem(TokenService.EXPIRES_AT_KEY, expiresAt.toString());

    // Store remember me preference
    if (rememberMe) {
      localStorage.setItem(TokenService.REMEMBER_ME_KEY, 'true');
    } else {
      localStorage.removeItem(TokenService.REMEMBER_ME_KEY);
    }
  }

  clearTokens(): void {
    // Only a tab that had a session tells the others, so a tab signing out
    // because another one did does not echo it back.
    if (this.getAccessToken()) this.otherTabs?.postMessage({ type: 'signed-out' });
    this.removeStoredTokens();
  }

  private removeStoredTokens(): void {
    localStorage.removeItem(TokenService.ACCESS_TOKEN_KEY);
    localStorage.removeItem(TokenService.EXPIRES_AT_KEY);
    localStorage.removeItem(TokenService.REMEMBER_ME_KEY);
    sessionStorage.removeItem(TokenService.ACCESS_TOKEN_KEY);
    sessionStorage.removeItem(TokenService.EXPIRES_AT_KEY);
  }

  hasValidToken(): boolean {
    const token = this.getAccessToken();
    if (!token) return false;
    
    return !this.isTokenExpired();
  }

  isTokenExpired(): boolean {
    // Check both localStorage and sessionStorage for expiration
    const expiresAtStr = localStorage.getItem(TokenService.EXPIRES_AT_KEY) ||
                        sessionStorage.getItem(TokenService.EXPIRES_AT_KEY);
    if (!expiresAtStr) return true;

    const expiresAt = parseInt(expiresAtStr);
    // Ajouter une marge de 5 minutes avant l'expiration
    const marginMs = 5 * 60 * 1000; // 5 minutes

    return Date.now() >= (expiresAt - marginMs);
  }

  getTimeUntilExpiry(): number {
    // Check both localStorage and sessionStorage for expiration
    const expiresAtStr = localStorage.getItem(TokenService.EXPIRES_AT_KEY) ||
                        sessionStorage.getItem(TokenService.EXPIRES_AT_KEY);
    if (!expiresAtStr) return 0;

    const expiresAt = parseInt(expiresAtStr);
    return Math.max(0, expiresAt - Date.now());
  }

  private extractExpirationFromToken(token: string): number {
    try {
      // Décoder le JWT pour extraire la date d'expiration
      const payload = JSON.parse(atob(token.split('.')[1]));
      if (payload.exp) {
        return payload.exp * 1000; // Conversion en millisecondes
      }
    } catch (error) {
      console.warn('Impossible de décoder le token JWT:', error);
    }
    
    // Fallback: 1 heure à partir de maintenant
    return Date.now() + (60 * 60 * 1000);
  }
}

export const tokenService = new TokenService();