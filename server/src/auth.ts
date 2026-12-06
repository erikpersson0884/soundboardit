import { Router, type NextFunction, type Request, type Response } from 'express';
import * as oidc from 'openid-client';
import { config } from './config.js';

export interface SessionUser {
  id: string;
  name: string;
  picture?: string;
}

declare module 'express-session' {
  interface SessionData {
    user?: SessionUser;
    oauth?: { state: string; verifier?: string };
  }
}

// OpenID discovery against Gamma (https://auth.chalmers.it/.well-known/openid-configuration).
let configPromise: Promise<oidc.Configuration> | undefined;
function getGammaConfig(): Promise<oidc.Configuration> {
  configPromise ??= oidc
    .discovery(new URL(config.gammaUrl), config.clientId, config.clientSecret)
    .catch((err) => {
      configPromise = undefined; // retry on next request
      throw err;
    });
  return configPromise;
}

export const authRouter = Router();

export async function isAdmin(userId: string): Promise<boolean> {
  const url = new URL(`/api/client/v1/authorities/for/${encodeURIComponent(userId)}`, config.gammaUrl);
  const response = await fetch(url, {
    headers: { Authorization: `pre-shared ${config.gammaApiKeyId}:${config.gammaApiToken}` },
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) throw new Error(`Gamma authorities request failed (${response.status})`);
  const authorities: unknown = await response.json();
  if (!Array.isArray(authorities) || !authorities.every((authority) => typeof authority === 'string')) {
    throw new Error('Gamma returned an invalid authorities response');
  }
  return authorities.includes(config.gammaAdminAuthority);
}

export async function getAdminStatus(req: Request, res: Response): Promise<void> {
  try {
    res.json({ isAdmin: await isAdmin(req.session.user!.id) });
  } catch (err) {
    console.error('Could not check Gamma authorities:', err);
    res.status(503).json({ error: 'Could not check admin permissions. Please try again later.' });
  }
}

// 1. Browser hits /auth/login -> redirect to Gamma's authorization page.
authRouter.get('/login', async (req, res, next) => {
  try {
    const gamma = await getGammaConfig();
    const state = oidc.randomState();
    const params: Record<string, string> = {
      redirect_uri: config.redirectUri,
      scope: 'openid profile',
      state,
    };

    let verifier: string | undefined;
    if (gamma.serverMetadata().supportsPKCE()) {
      verifier = oidc.randomPKCECodeVerifier();
      params.code_challenge = await oidc.calculatePKCECodeChallenge(verifier);
      params.code_challenge_method = 'S256';
    }

    req.session.oauth = { state, verifier };
    req.session.save((err) => {
      if (err) return next(err);
      res.redirect(oidc.buildAuthorizationUrl(gamma, params).href);
    });
  } catch (err) {
    next(err);
  }
});

// 2. Gamma redirects back with ?code=... (or ?error=access_denied).
authRouter.get('/callback', async (req, res, next) => {
  try {
    if (typeof req.query.error === 'string') {
      return res.redirect('/?login=denied');
    }
    const pending = req.session.oauth;
    if (!pending) return res.redirect('/?login=expired');

    const gamma = await getGammaConfig();

    // Rebuild the callback URL from the registered redirect URI so it is
    // correct even behind a proxy.
    const currentUrl = new URL(config.redirectUri);
    currentUrl.search = new URL(req.originalUrl, 'http://localhost').search;

    // 3. Exchange the authorization code for an access token.
    const tokens = await oidc.authorizationCodeGrant(gamma, currentUrl, {
      expectedState: pending.state,
      pkceCodeVerifier: pending.verifier,
    });

    // 4. Fetch the user's profile from Gamma's userinfo endpoint.
    const sub = tokens.claims()?.sub ?? oidc.skipSubjectCheck;
    const info = await oidc.fetchUserInfo(gamma, tokens.access_token, sub);

    const user: SessionUser = {
      id: info.sub,
      name: String(info.nickname ?? info.name ?? info.sub),
      ...(typeof info.picture === 'string' && info.picture ? { picture: info.picture } : {}),
    };

    // New session id after login (prevents session fixation).
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = user;
      req.session.save((saveErr) => (saveErr ? next(saveErr) : res.redirect('/')));
    });
  } catch (err) {
    console.error('Gamma login failed:', err);
    res.redirect('/?login=failed');
  }
});

authRouter.post('/logout', (req, res, next) => {
  req.session.destroy((err) => {
    if (err) return next(err);
    res.clearCookie('sb.sid');
    res.status(204).end();
  });
});

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!req.session.user) {
    res.status(401).json({ error: 'Sign in to do that.' });
    return;
  }
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!(await isAdmin(req.session.user!.id))) {
      res.status(403).json({ error: 'Only admins can manage categories.' });
      return;
    }
    next();
  } catch (err) {
    console.error('Could not check Gamma authorities:', err);
    res.status(503).json({ error: 'Could not check admin permissions. Please try again later.' });
  }
}
