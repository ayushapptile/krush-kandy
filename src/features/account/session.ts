import * as AuthSession from 'expo-auth-session';

import { customerAccountUrls, Env } from '@/lib/env';
import { AuthTokenKey, RefreshTokenKey, SecureStorage, TokenExpiryKey } from '@/lib/secure-storage';

/**
 * Shopify new customer accounts: OAuth authorization-code + PKCE against the shop's own
 * authentication host. There is no client secret — the admin client is registered as
 * "Public (mobile app)", so PKCE is what proves the exchange came from this app.
 *
 * `customer-account-api:full` is what the Customer Account API itself checks; `openid` and
 * `email` are what make the id token useful. Offline access is implied by the refresh grant
 * the discovery document advertises.
 */
const SCOPES = ['openid', 'email', 'customer-account-api:full'];

/** Refresh a little early so a request in flight can't land on a just-expired token. */
const EXPIRY_SKEW_MS = 60_000;

const discovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: customerAccountUrls.authorization,
  tokenEndpoint: customerAccountUrls.token,
};

type StoredTokens = {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number | null;
};

async function persist(tokens: AuthSession.TokenResponse) {
  const expiresAt = tokens.expiresIn ? Date.now() + tokens.expiresIn * 1000 : null;

  await Promise.all([
    SecureStorage.set(AuthTokenKey, tokens.accessToken),
    tokens.refreshToken
      ? SecureStorage.set(RefreshTokenKey, tokens.refreshToken)
      : Promise.resolve(),
    expiresAt ? SecureStorage.set(TokenExpiryKey, String(expiresAt)) : Promise.resolve(),
  ]);
}

async function readTokens(): Promise<StoredTokens | null> {
  const [accessToken, refreshToken, expiresAt] = await Promise.all([
    SecureStorage.get(AuthTokenKey),
    SecureStorage.get(RefreshTokenKey),
    SecureStorage.get(TokenExpiryKey),
  ]);

  if (!accessToken) return null;
  return { accessToken, refreshToken, expiresAt: expiresAt ? Number(expiresAt) : null };
}

export async function clearSession() {
  await Promise.all([
    SecureStorage.remove(AuthTokenKey),
    SecureStorage.remove(RefreshTokenKey),
    SecureStorage.remove(TokenExpiryKey),
  ]);
}

/**
 * Opens Shopify's hosted sign-in and exchanges the returned code. Returns false when the
 * customer backs out of the browser, which is a normal outcome rather than an error.
 */
export async function signIn(): Promise<boolean> {
  const request = await AuthSession.loadAsync(
    {
      clientId: Env.customerAccount.clientId,
      redirectUri: customerAccountUrls.redirectUri,
      scopes: SCOPES,
      usePKCE: true,
      responseType: AuthSession.ResponseType.Code,
    },
    discovery
  );

  // Ephemeral, i.e. no shared Safari cookie jar. Two things follow, and both are what we want:
  // iOS drops the "«fpstaging» wants to use shopify.com to sign in" consent alert, which it
  // only shows when an app asks to read another domain's cookies; and Shopify has no session
  // cookie to recognise, so it always renders its sign-in screen instead of silently returning
  // whoever last signed in on this device. That last part also makes signing out mean
  // something — `clearSession` drops our tokens, but it cannot reach Shopify's cookie.
  const result = await request.promptAsync(discovery, { preferEphemeralSession: true });
  if (result.type !== 'success' || !result.params.code) return false;

  const tokens = await AuthSession.exchangeCodeAsync(
    {
      clientId: Env.customerAccount.clientId,
      redirectUri: customerAccountUrls.redirectUri,
      code: result.params.code,
      extraParams: request.codeVerifier ? { code_verifier: request.codeVerifier } : undefined,
    },
    discovery
  );

  await persist(tokens);
  return true;
}

export async function signOut() {
  await clearSession();
}

/**
 * Shopify rotates the refresh token on use, so a second refresh firing with the same token
 * gets rejected — and a rejected refresh clears the session. Several callers can want the
 * token at once (the cart sync on screen focus, the header, checkout), so they share one
 * refresh rather than racing each other into a spurious sign-out.
 */
let refreshInFlight: Promise<string | null> | null = null;

async function refresh(refreshToken: string): Promise<string | null> {
  try {
    const refreshed = await AuthSession.refreshAsync(
      { clientId: Env.customerAccount.clientId, refreshToken },
      discovery
    );
    await persist(refreshed);
    return refreshed.accessToken;
  } catch {
    await clearSession();
    return null;
  }
}

/**
 * The single read path for the access token. Refreshes transparently when it has expired,
 * and clears the session if the refresh is rejected so the UI falls back to signed-out
 * rather than retrying a dead token forever.
 */
export async function getAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  const stored = await readTokens();
  if (!stored) return null;

  const isFresh = !stored.expiresAt || stored.expiresAt - EXPIRY_SKEW_MS > Date.now();
  if (isFresh) return stored.accessToken;
  if (!stored.refreshToken) {
    await clearSession();
    return null;
  }

  // Assigned before the first await inside `refresh` can settle, and cleared off the promise
  // rather than in a `finally` inside it — otherwise a synchronous rejection would clear the
  // flag before this line had set it, leaving it stuck forever.
  refreshInFlight = refresh(stored.refreshToken);
  const token = await refreshInFlight.finally(() => {
    refreshInFlight = null;
  });
  return token;
}

export async function hasSession(): Promise<boolean> {
  return (await getAccessToken()) !== null;
}
