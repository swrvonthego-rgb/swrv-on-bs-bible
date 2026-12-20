/**
 * SWRV on the Go — Hybrid Worker
 *
 * Serves static assets (Bible study tool, lexicons, sources) AND provides
 * API endpoints for AI relay, the real recorded audio Bible, and native
 * auth + user data (Cloudflare D1).
 *
 * Routes:
 *   /api/health                 -> GET:  health check
 *   /api/audio-bible/<key>      -> GET:  streams a BSB audio Bible chapter file from R2 (Range-request/seek support)
 *   /data/bsb-audio-manifest.json -> GET: book -> chapter -> audio file manifest, served from R2
 *   /data/bsb-timings/<Book>.json -> GET: per-verse timing spans for that book, served from R2
 *   /data/jubilees.js           -> GET:  Book of Jubilees text, served from R2
 *   /api/auth/signup            -> POST: email + password signup
 *   /api/auth/login             -> POST: email + password login
 *   /api/auth/google/start      -> GET:  begin Google OAuth
 *   /api/auth/google/callback   -> GET:  Google OAuth redirect target
 *   /api/auth/me                -> GET:  current session's user
 *   /api/notes                  -> GET/POST/DELETE
 *   /api/bookmarks              -> GET/POST (toggle)
 *   /api/progress               -> GET (latest) / POST (save)
 *   /api/delete-account         -> POST: delete the signed-in user + all their data
 *   /api/internal/r2-list       -> GET:  lists R2 objects by prefix (deploy pipeline only, requires SESSION_SECRET bearer token)
 *   /*                          -> static assets
 *
 * No AI-generated ("text to speech") voice reading exists in this app —
 * removed entirely in favor of the real recorded BSB audio Bible above,
 * which needs no daily quota and never runs out.
 */

// ============= CRYPTO / SESSION HELPERS =============
// No external auth vendor — sessions are a signed, stateless token:
// base64url(JSON payload) + "." + base64url(HMAC-SHA256 signature).
// Passwords are hashed with PBKDF2-SHA256 (Web Crypto, built into Workers).

function nowSec() { return Math.floor(Date.now() / 1000); }

function b64urlEncode(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let str = '';
  for (let i = 0; i < arr.length; i++) str += String.fromCharCode(arr[i]);
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(str) {
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function utf8Encode(str) { return new TextEncoder().encode(str); }
function utf8Decode(bytes) { return new TextDecoder().decode(bytes); }
function bytesToHex(bytes) { return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join(''); }
function hexToBytes(hex) {
  const arr = new Uint8Array(hex.length / 2);
  for (let i = 0; i < arr.length; i++) arr[i] = parseInt(hex.substr(i * 2, 2), 16);
  return arr;
}

async function hmacKey(secret) {
  return crypto.subtle.importKey('raw', utf8Encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
async function hmacHex(str, secret) {
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, utf8Encode(str));
  return bytesToHex(new Uint8Array(sig));
}

async function signSession(payload, secret) {
  const payloadB64 = b64urlEncode(utf8Encode(JSON.stringify(payload)));
  const key = await hmacKey(secret);
  const sig = await crypto.subtle.sign('HMAC', key, utf8Encode(payloadB64));
  return payloadB64 + '.' + b64urlEncode(sig);
}
async function verifySession(token, secret) {
  if (!token || token.indexOf('.') === -1) return null;
  const [payloadB64, sigB64] = token.split('.');
  try {
    const key = await hmacKey(secret);
    const valid = await crypto.subtle.verify('HMAC', key, b64urlDecode(sigB64), utf8Encode(payloadB64));
    if (!valid) return null;
    const payload = JSON.parse(utf8Decode(b64urlDecode(payloadB64)));
    if (!payload.exp || nowSec() > payload.exp) return null;
    return payload;
  } catch (e) { return null; }
}
function issueSession(user, secret) {
  return signSession(
    { uid: user.id, email: user.email, name: user.name || null, iat: nowSec(), exp: nowSec() + 60 * 60 * 24 * 30 },
    secret
  );
}

// PBKDF2-SHA256, 100k iterations. (OWASP's current minimum is higher for
// general servers; 100k is a deliberate tradeoff to stay well inside
// Cloudflare Workers' per-request CPU budget. Each password also gets its
// own random 16-byte salt, which is the part that matters most against
// rainbow-table attacks.)
async function pbkdf2Hash(password, saltHex) {
  const salt = saltHex ? hexToBytes(saltHex) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey('raw', utf8Encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' }, keyMaterial, 256);
  return { hash: bytesToHex(new Uint8Array(bits)), salt: bytesToHex(salt) };
}
async function verifyPassword(password, saltHex, hashHex) {
  const { hash } = await pbkdf2Hash(password, saltHex);
  if (hash.length !== hashHex.length) return false;
  let diff = 0;
  for (let i = 0; i < hash.length; i++) diff |= hash.charCodeAt(i) ^ hashHex.charCodeAt(i);
  return diff === 0;
}

// ============= Sign in with Apple helpers =============
// Apple signs its id_token with RS256 keys published at /auth/keys; we verify
// it with Web Crypto. Token exchange/revocation needs a client_secret: a
// short-lived ES256 JWT signed with the .p8 key from the Apple Developer portal.
let APPLE_JWKS = null, APPLE_JWKS_AT = 0;
async function appleJwks() {
  if (APPLE_JWKS && Date.now() - APPLE_JWKS_AT < 6 * 3600 * 1000) return APPLE_JWKS;
  const r = await fetch('https://appleid.apple.com/auth/keys');
  if (!r.ok) throw new Error('could not fetch Apple keys');
  APPLE_JWKS = (await r.json()).keys || []; APPLE_JWKS_AT = Date.now();
  return APPLE_JWKS;
}
function b64urlJson(part) { return JSON.parse(utf8Decode(b64urlDecode(part))); }
async function verifyAppleIdToken(idToken, audiences) {
  const parts = String(idToken || '').split('.');
  if (parts.length !== 3) throw new Error('malformed Apple token');
  const header = b64urlJson(parts[0]), payload = b64urlJson(parts[1]);
  const jwk = (await appleJwks()).find(k => k.kid === header.kid);
  if (!jwk) throw new Error('unknown Apple signing key');
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64urlDecode(parts[2]), utf8Encode(parts[0] + '.' + parts[1]));
  if (!ok) throw new Error('bad Apple token signature');
  if (payload.iss !== 'https://appleid.apple.com') throw new Error('wrong token issuer');
  if (!audiences.filter(Boolean).includes(payload.aud)) throw new Error('token not issued for this app');
  if (!payload.exp || payload.exp < nowSec()) throw new Error('Apple token expired');
  return payload;
}
async function appleClientSecret(env, clientId) {
  if (!env.APPLE_TEAM_ID || !env.APPLE_KEY_ID || !env.APPLE_PRIVATE_KEY) return null;
  const pem = String(env.APPLE_PRIVATE_KEY).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const iat = nowSec();
  const head = b64urlEncode(utf8Encode(JSON.stringify({ alg: 'ES256', kid: String(env.APPLE_KEY_ID).trim() })));
  const body = b64urlEncode(utf8Encode(JSON.stringify({ iss: String(env.APPLE_TEAM_ID).trim(), iat, exp: iat + 300, aud: 'https://appleid.apple.com', sub: clientId })));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf8Encode(head + '.' + body));
  return head + '.' + body + '.' + b64urlEncode(new Uint8Array(sig));
}
// Exchange the one-time code for a refresh token (needed later to revoke on account deletion).
async function appleRefreshToken(env, clientId, code) {
  const secret = await appleClientSecret(env, clientId);
  if (!secret || !code) return null;
  const r = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: clientId, client_secret: secret, code, grant_type: 'authorization_code' })
  });
  if (!r.ok) return null;
  const d = await r.json();
  return d.refresh_token || null;
}

function uuid() { return crypto.randomUUID(); }

// (TTS voice-persona system — Aura-2/Edge TTS/FreeTTS.org relay, R2 TTS
// cache, and the daily pre-cache cron — removed. The app now plays only
// the real recorded BSB audio Bible; see /api/audio-bible/ below.)
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // CORS — allow your own domains
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    };
    function json(obj, status) {
      return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } });
    }
    // The deploy token can't run D1 migrations, so tables added after the
    // first setup are created here on first use (cheap no-op afterwards).
    async function ensureUserState() {
      if (!env.DB || globalThis.__userStateReady) return;
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS user_state (user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, data TEXT NOT NULL DEFAULT '{}', updated_at TEXT NOT NULL)").run();
      globalThis.__userStateReady = true;
    }
    async function requireSession(req) {
      if (!env.SESSION_SECRET) return null;
      const authz = req.headers.get('Authorization') || '';
      const token = authz.replace(/^Bearer\s+/i, '').trim();
      if (!token) return null;
      return verifySession(token, env.SESSION_SECRET);
    }

    // Handle preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    // ============= API ROUTES =============

    // Health check
    if (url.pathname === '/api/health') {
      return json({
        status: 'ok',
        hasAudioBucket: !!env.LIBRARY_BUCKET,
        hasDatabase: !!env.DB,
        hasAuth: !!env.SESSION_SECRET,
        hasGoogleSignIn: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
        hasAppleSignIn: !!env.APPLE_SERVICES_ID,
        timestamp: new Date().toISOString()
      });
    }


    // ============= AUTH: EMAIL + PASSWORD =============
    if (url.pathname === '/api/auth/signup' && request.method === 'POST') {
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      if (!env.SESSION_SECRET) return json({ error: 'auth not configured yet' }, 501);
      try {
        const { email, password, name } = await request.json();
        if (!email || !password) return json({ error: 'Email and password required.' }, 400);
        if (password.length < 6) return json({ error: 'Password must be at least 6 characters.' }, 400);
        const normEmail = String(email).trim().toLowerCase();
        const existing = await env.DB.prepare('SELECT id FROM users WHERE email = ?').bind(normEmail).first();
        if (existing) return json({ error: 'An account with that email already exists.' }, 409);
        const { hash, salt } = await pbkdf2Hash(password);
        const uid = uuid();
        await env.DB.prepare('INSERT INTO users (id, email, name, password_hash, password_salt) VALUES (?,?,?,?,?)')
          .bind(uid, normEmail, name || null, hash, salt).run();
        const user = { id: uid, email: normEmail, name: name || null };
        const token = await issueSession(user, env.SESSION_SECRET);

        // Send welcome email via Resend (fire and forget — don't block signup on email failure)
        if (env.RESEND_API_KEY) {
          fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${env.RESEND_API_KEY}`,
              'Content-Type': 'application/json'
            },
            body: JSON.stringify({
              from: 'welcome@swrvonthego.pro',
              to: normEmail,
              subject: 'Welcome to SWRV Kingdom Bible',
              html: `
                <div style="font-family: Georgia, serif; color: #3a2810; line-height: 1.6;">
                  <h1 style="color: #604d1d; margin-bottom: 20px;">Welcome to SWRV Kingdom Bible</h1>
                  <p>Hello${name ? ' ' + name : ''},</p>
                  <p>Your account has been created successfully. You're now part of a community of Bible scholars and spiritual seekers exploring the Kingdom of God through deep textual study.</p>

                  <h2 style="color: #604d1d; font-size: 18px; margin-top: 25px;">Account Security</h2>
                  <ul>
                    <li><strong>Your password:</strong> Keep this secure and never share it. Only SWRV Kingdom Bible will ask for it.</li>
                    <li><strong>Password reset:</strong> Forgot your password? Sign in and look for the "Forgot password?" link, or contact us at swrvonthego@gmail.com</li>
                    <li><strong>Email verification:</strong> This email confirms your account is active and ready to use.</li>
                  </ul>

                  <h2 style="color: #604d1d; font-size: 18px; margin-top: 25px;">Getting Started</h2>
                  <p>Your account gives you access to:</p>
                  <ul>
                    <li>Save your reading progress across all devices</li>
                    <li>Create and organize notes on any verse</li>
                    <li>Bookmark verses and passages for easy reference</li>
                    <li>Highlight and meditate on verses in repeat mode</li>
                  </ul>

                  <h2 style="color: #604d1d; font-size: 18px; margin-top: 25px;">Visit Our Website</h2>
                  <p>Learn more about our mission and resources at <a href="https://www.swrvonthego.pro" style="color: #604d1d; text-decoration: none; font-weight: bold;">www.swrvonthego.pro</a></p>

                  <p style="margin-top: 30px; color: #5c4628; font-size: 14px;">
                    If you have any questions or need support, reach out to us at swrvonthego@gmail.com<br>
                    <strong>SWRV Kingdom Bible Team</strong>
                  </p>
                </div>
              `
            })
          }).catch(e => console.error('Welcome email failed:', e));
        }

        return json({ token, user });
      } catch (err) {
        return json({ error: 'Signup failed', detail: err.message }, 500);
      }
    }

    if (url.pathname === '/api/auth/login' && request.method === 'POST') {
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      if (!env.SESSION_SECRET) return json({ error: 'auth not configured yet' }, 501);
      try {
        const { email, password } = await request.json();
        if (!email || !password) return json({ error: 'Email and password required.' }, 400);
        const normEmail = String(email).trim().toLowerCase();
        const row = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(normEmail).first();
        if (!row || !row.password_hash) return json({ error: 'Invalid email or password.' }, 401);
        const ok = await verifyPassword(password, row.password_salt, row.password_hash);
        if (!ok) return json({ error: 'Invalid email or password.' }, 401);
        const user = { id: row.id, email: row.email, name: row.name };
        const token = await issueSession(user, env.SESSION_SECRET);
        return json({ token, user });
      } catch (err) {
        return json({ error: 'Login failed', detail: err.message }, 500);
      }
    }

    // ============= AUTH: GOOGLE (native OAuth, no third-party auth vendor) =============
    if (url.pathname === '/api/auth/google/start' && request.method === 'GET') {
      if (!env.GOOGLE_CLIENT_ID) return json({ error: 'Google sign-in not configured yet' }, 501);
      const redirectUri = url.origin + '/api/auth/google/callback';
      const ts = String(nowSec());
      const state = ts + '.' + (await hmacHex(ts, env.SESSION_SECRET || 'dev-only'));
      const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
      authUrl.searchParams.set('client_id', String(env.GOOGLE_CLIENT_ID).trim());
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('scope', 'openid email profile');
      authUrl.searchParams.set('state', state);
      authUrl.searchParams.set('prompt', 'select_account');
      return Response.redirect(authUrl.toString(), 302);
    }

    if (url.pathname === '/api/auth/google/callback' && request.method === 'GET') {
      function errRedirect(msg) {
        const dest = new URL(url.origin + '/');
        dest.searchParams.set('auth_error', msg);
        return Response.redirect(dest.toString(), 302);
      }
      if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return errRedirect('Google sign-in is not configured yet.');
      if (!env.DB || !env.SESSION_SECRET) return errRedirect('Account system is not configured yet.');
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state') || '';
      const [ts, sig] = state.split('.');
      const expectedSig = ts ? await hmacHex(ts, env.SESSION_SECRET) : null;
      const fresh = ts && (nowSec() - parseInt(ts, 10) < 600);
      if (!code || !fresh || sig !== expectedSig) return errRedirect('Sign-in link expired — please try again.');
      try {
        const redirectUri = url.origin + '/api/auth/google/callback';
        const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            code, client_id: String(env.GOOGLE_CLIENT_ID).trim(), client_secret: String(env.GOOGLE_CLIENT_SECRET).trim(),
            redirect_uri: redirectUri, grant_type: 'authorization_code'
          })
        });
        if (!tokenRes.ok) {
          // Surface Google's actual OAuth error code (e.g. invalid_client,
          // redirect_uri_mismatch) instead of a generic message — that
          // generic message was making every failure indistinguishable,
          // so a real misconfiguration looked identical to a fluke.
          let detail = '';
          try { const eb = await tokenRes.json(); detail = eb.error || ''; } catch (e) {}
          return errRedirect('Google sign-in failed' + (detail ? ' (' + detail + ')' : '') + '.');
        }
        const tokenData = await tokenRes.json();
        const uinfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
          headers: { Authorization: `Bearer ${tokenData.access_token}` }
        });
        if (!uinfoRes.ok) return errRedirect('Could not read your Google profile.');
        const profile = await uinfoRes.json();
        const normEmail = (profile.email || '').toLowerCase();

        let row = await env.DB.prepare('SELECT * FROM users WHERE google_sub = ?').bind(profile.sub).first();
        if (!row && normEmail) {
          row = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(normEmail).first();
          if (row) await env.DB.prepare('UPDATE users SET google_sub = ? WHERE id = ?').bind(profile.sub, row.id).run();
        }
        if (!row) {
          const uid = uuid();
          await env.DB.prepare('INSERT INTO users (id, email, name, google_sub) VALUES (?,?,?,?)')
            .bind(uid, normEmail, profile.name || null, profile.sub).run();
          row = { id: uid, email: normEmail, name: profile.name || null };
        }
        const token = await issueSession({ id: row.id, email: row.email, name: row.name }, env.SESSION_SECRET);
        const dest = new URL(url.origin + '/');
        dest.searchParams.set('auth_token', token);
        return Response.redirect(dest.toString(), 302);
      } catch (err) {
        return errRedirect('Google sign-in failed (' + String(err.message || err).slice(0, 120) + ').');
      }
    }

    // ============= AUTH: SIGN IN WITH APPLE =============
    // Web: /start redirects to Apple; Apple POSTs back (form_post) to /callback.
    // Native iOS: the app gets an identityToken from the system sheet and
    // POSTs it to /native. Either way we verify Apple's signed token ourselves.
    const APPLE_BUNDLE_ID = String(env.APPLE_BUNDLE_ID || 'com.swrvonthego.bible').trim();
    async function ensureAppleTable() {
      if (!env.DB || globalThis.__appleReady) return;
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS apple_accounts (apple_sub TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE, client_id TEXT, refresh_token TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')))").run();
      globalThis.__appleReady = true;
    }
    async function appleUser(claims, fullName, clientId, code) {
      await ensureAppleTable();
      const sub = claims.sub, email = String(claims.email || '').toLowerCase();
      const verified = claims.email_verified === true || claims.email_verified === 'true';
      let link = await env.DB.prepare('SELECT user_id FROM apple_accounts WHERE apple_sub = ?').bind(sub).first();
      let row = link ? await env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(link.user_id).first() : null;
      if (!row && email && verified) row = await env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();
      if (!row) {
        const uid = uuid();
        // Apple may hide the real address behind a private relay email; that is fine to store.
        await env.DB.prepare('INSERT INTO users (id, email, name) VALUES (?,?,?)').bind(uid, email || (sub + '@privaterelay.appleid.com'), fullName || null).run();
        row = { id: uid, email: email, name: fullName || null };
      } else if (!row.name && fullName) {
        await env.DB.prepare('UPDATE users SET name = ? WHERE id = ?').bind(fullName, row.id).run();
        row.name = fullName;
      }
      const refresh = await appleRefreshToken(env, clientId, code).catch(() => null);
      await env.DB.prepare('INSERT INTO apple_accounts (apple_sub, user_id, client_id, refresh_token) VALUES (?,?,?,?) ON CONFLICT(apple_sub) DO UPDATE SET client_id = excluded.client_id, refresh_token = COALESCE(excluded.refresh_token, apple_accounts.refresh_token)')
        .bind(sub, row.id, clientId, refresh).run();
      return row;
    }

    if (url.pathname === '/api/auth/apple/start' && request.method === 'GET') {
      if (!env.APPLE_SERVICES_ID) {
        const dest = new URL(url.origin + '/'); dest.searchParams.set('auth_error', 'Sign in with Apple is not set up yet.');
        return Response.redirect(dest.toString(), 302);
      }
      const ts = String(nowSec());
      const state = ts + '.' + (await hmacHex('apple.' + ts, env.SESSION_SECRET || 'dev-only'));
      const a = new URL('https://appleid.apple.com/auth/authorize');
      a.searchParams.set('client_id', String(env.APPLE_SERVICES_ID).trim());
      a.searchParams.set('redirect_uri', url.origin + '/api/auth/apple/callback');
      a.searchParams.set('response_type', 'code id_token');
      a.searchParams.set('response_mode', 'form_post');   // required by Apple when asking for name/email
      a.searchParams.set('scope', 'name email');
      a.searchParams.set('state', state);
      return Response.redirect(a.toString(), 302);
    }

    if (url.pathname === '/api/auth/apple/callback' && request.method === 'POST') {
      const back = (q) => { const d = new URL(url.origin + '/'); for (const k in q) d.searchParams.set(k, q[k]); return Response.redirect(d.toString(), 303); };
      if (!env.APPLE_SERVICES_ID) return back({ auth_error: 'Sign in with Apple is not set up yet.' });
      if (!env.DB || !env.SESSION_SECRET) return back({ auth_error: 'Account system is not configured yet.' });
      try {
        const form = await request.formData();
        if (form.get('error')) return back({ auth_error: form.get('error') === 'user_cancelled_authorize' ? 'Sign in with Apple was cancelled.' : 'Sign in with Apple failed.' });
        const [ts, sig] = String(form.get('state') || '').split('.');
        const good = ts && sig === await hmacHex('apple.' + ts, env.SESSION_SECRET) && (nowSec() - parseInt(ts, 10) < 600);
        if (!good) return back({ auth_error: 'Sign-in link expired — please try again.' });
        const clientId = String(env.APPLE_SERVICES_ID).trim();
        const claims = await verifyAppleIdToken(form.get('id_token'), [clientId]);
        let fullName = null;
        try { const u = JSON.parse(form.get('user') || 'null'); if (u && u.name) fullName = [u.name.firstName, u.name.lastName].filter(Boolean).join(' ') || null; } catch (e) {}
        const row = await appleUser(claims, fullName, clientId, form.get('code'));
        const token = await issueSession({ id: row.id, email: row.email, name: row.name }, env.SESSION_SECRET);
        return back({ auth_token: token });
      } catch (err) {
        return back({ auth_error: 'Sign in with Apple failed (' + String(err.message || err).slice(0, 100) + ').' });
      }
    }

    if (url.pathname === '/api/auth/apple/native' && request.method === 'POST') {
      if (!env.DB || !env.SESSION_SECRET) return json({ error: 'Account system is not configured yet.' }, 501);
      try {
        const b = await request.json();
        const claims = await verifyAppleIdToken(b.identityToken, [APPLE_BUNDLE_ID, env.APPLE_SERVICES_ID && String(env.APPLE_SERVICES_ID).trim()]);
        const fullName = [b.givenName, b.familyName].filter(Boolean).join(' ') || null;
        const row = await appleUser(claims, fullName, claims.aud, b.authorizationCode);
        const token = await issueSession({ id: row.id, email: row.email, name: row.name }, env.SESSION_SECRET);
        return json({ token, user: { id: row.id, email: row.email, name: row.name } });
      } catch (err) {
        return json({ error: 'Sign in with Apple failed: ' + String(err.message || err).slice(0, 120) }, 401);
      }
    }

    if (url.pathname === '/api/auth/me' && request.method === 'GET') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      return json({ user: { id: session.uid, email: session.email, name: session.name } });
    }

    // ============= NOTES =============
    if (url.pathname === '/api/notes' && request.method === 'GET') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      const book = url.searchParams.get('book');
      const chapter = parseInt(url.searchParams.get('chapter'), 10);
      const verseParam = url.searchParams.get('verse');
      let q = 'SELECT id, body, updated_at FROM notes WHERE user_id = ? AND book = ? AND chapter = ?';
      const binds = [session.uid, book, chapter];
      if (verseParam !== null && verseParam !== '') { q += ' AND verse = ?'; binds.push(parseInt(verseParam, 10)); }
      else { q += ' AND verse IS NULL'; }
      q += ' ORDER BY updated_at DESC LIMIT 1';
      const row = await env.DB.prepare(q).bind(...binds).first();
      return json({ note: row || null });
    }

    if (url.pathname === '/api/notes' && request.method === 'POST') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      const { book, chapter, verse, body, noteId } = await request.json();
      if (noteId) {
        await env.DB.prepare("UPDATE notes SET body = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?")
          .bind(body, noteId, session.uid).run();
        return json({ id: noteId });
      }
      const id = uuid();
      await env.DB.prepare('INSERT INTO notes (id, user_id, book, chapter, verse, body) VALUES (?,?,?,?,?,?)')
        .bind(id, session.uid, book, chapter, verse ?? null, body).run();
      return json({ id });
    }

    if (url.pathname === '/api/notes' && request.method === 'DELETE') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      const { noteId } = await request.json();
      await env.DB.prepare('DELETE FROM notes WHERE id = ? AND user_id = ?').bind(noteId, session.uid).run();
      return json({ deleted: true });
    }

    // ============= BOOKMARKS (toggle) =============
    if (url.pathname === '/api/bookmarks' && request.method === 'POST') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      const { book, chapter, verse, label } = await request.json();
      let q = 'SELECT id FROM bookmarks WHERE user_id = ? AND book = ? AND chapter = ?';
      const binds = [session.uid, book, chapter];
      if (verse !== null && verse !== undefined) { q += ' AND verse = ?'; binds.push(verse); } else { q += ' AND verse IS NULL'; }
      const existing = await env.DB.prepare(q).bind(...binds).first();
      if (existing) {
        await env.DB.prepare('DELETE FROM bookmarks WHERE id = ?').bind(existing.id).run();
        return json({ bookmarked: false });
      }
      const id = uuid();
      await env.DB.prepare('INSERT INTO bookmarks (id, user_id, book, chapter, verse, label) VALUES (?,?,?,?,?,?)')
        .bind(id, session.uid, book, chapter, verse ?? null, label ?? null).run();
      return json({ bookmarked: true });
    }

    // ============= READING PROGRESS =============
    if (url.pathname === '/api/progress' && request.method === 'POST') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      const { book, chapter, verse } = await request.json();
      const id = uuid();
      await env.DB.prepare(`
        INSERT INTO reading_progress (id, user_id, book, chapter, verse, updated_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(user_id, book) DO UPDATE SET chapter=excluded.chapter, verse=excluded.verse, updated_at=datetime('now')
      `).bind(id, session.uid, book, chapter, verse ?? null).run();
      return json({ saved: true });
    }

    if (url.pathname === '/api/progress/latest' && request.method === 'GET') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      const row = await env.DB.prepare('SELECT book, chapter, verse FROM reading_progress WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
        .bind(session.uid).first();
      return json({ progress: row || null });
    }

    // ============= DELETE ACCOUNT =============
    // Apple 5.1.1(v): users who can create an account must be able to delete it
    // in-app. Now that auth + data both live in our own D1 database, this is a
    // direct delete — no third-party admin API or service-role key needed.
    // ============= SYNC (whole reader state, one row per user) =============
    if (url.pathname === '/api/sync' && (request.method === 'GET' || request.method === 'POST')) {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      await ensureUserState();
      if (request.method === 'GET') {
        const row = await env.DB.prepare('SELECT data, updated_at FROM user_state WHERE user_id = ?').bind(session.uid).first();
        let data = null;
        try { data = row ? JSON.parse(row.data) : null; } catch (e) {}
        return json({ data, updated_at: row ? row.updated_at : null });
      }
      const raw = await request.text();
      if (raw.length > 2000000) return json({ error: 'too large' }, 413);
      let body;
      try { body = JSON.parse(raw); } catch (e) { return json({ error: 'bad json' }, 400); }
      if (!body || typeof body.data !== 'object' || body.data === null) return json({ error: 'missing data' }, 400);
      const updated = new Date().toISOString();
      await env.DB.prepare('INSERT INTO user_state (user_id, data, updated_at) VALUES (?,?,?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at')
        .bind(session.uid, JSON.stringify(body.data), updated).run();
      return json({ ok: true, updated_at: updated });
    }

    if (url.pathname === '/api/delete-account' && request.method === 'POST') {
      const session = await requireSession(request);
      if (!session) return json({ error: 'not signed in' }, 401);
      if (!env.DB) return json({ error: 'database not configured yet' }, 501);
      try {
        await ensureUserState();
        // Apple requires revoking Sign in with Apple tokens when an account is deleted.
        try {
          const links = await env.DB.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='apple_accounts'").first();
          if (links) {
            const a = await env.DB.prepare('SELECT client_id, refresh_token FROM apple_accounts WHERE user_id = ?').bind(session.uid).first();
            if (a && a.refresh_token && a.client_id) {
              const secret = await appleClientSecret(env, a.client_id);
              if (secret) await fetch('https://appleid.apple.com/auth/revoke', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({ client_id: a.client_id, client_secret: secret, token: a.refresh_token, token_type_hint: 'refresh_token' }) });
            }
            await env.DB.prepare('DELETE FROM apple_accounts WHERE user_id = ?').bind(session.uid).run();
          }
        } catch (e) { /* never block deletion on Apple's endpoint */ }
        await env.DB.batch([
          env.DB.prepare('DELETE FROM notes WHERE user_id = ?').bind(session.uid),
          env.DB.prepare('DELETE FROM bookmarks WHERE user_id = ?').bind(session.uid),
          env.DB.prepare('DELETE FROM reading_progress WHERE user_id = ?').bind(session.uid),
          env.DB.prepare('DELETE FROM user_state WHERE user_id = ?').bind(session.uid),
          env.DB.prepare('DELETE FROM users WHERE id = ?').bind(session.uid),
        ]);
        return json({ deleted: true });
      } catch (err) {
        return json({ error: 'delete-account failed', detail: err.message }, 500);
      }
    }

    // ============= LIBRARY DATA (served from R2, not bundled) =============
    // Large library texts live in R2 instead of the static-assets bundle —
    // see .assetsignore (excludes data/jubilees.js from the deploy's asset
    // upload) and the "Sync library data to R2" deploy step (keeps the R2
    // object in sync with the git-tracked file on every push). The client
    // still just does <script src="data/jubilees.js">, unaware anything
    // changed — this route transparently serves that exact path from R2.
    if (url.pathname === '/data/jubilees.js' && request.method === 'GET') {
      if (!env.LIBRARY_BUCKET) {
        return new Response('// Library bucket not configured', { status: 500, headers: { 'Content-Type': 'application/javascript' } });
      }
      const obj = await env.LIBRARY_BUCKET.get('jubilees.js');
      if (!obj) {
        return new Response('// jubilees.js not yet synced to R2', { status: 404, headers: { 'Content-Type': 'application/javascript' } });
      }
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('Content-Type', 'application/javascript; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=3600'); // short cache, not immutable — no query-string versioning on this path
      return new Response(obj.body, { headers });
    }

    // BSB audio Bible manifest — same R2-not-bundled pattern as jubilees.js.
    // Built by tools/build-audio-manifest.mjs (deploy workflow) from the
    // ACTUAL R2 object keys, not a guessed naming pattern, and only ever
    // written when every book/chapter validates against the canon — so its
    // mere presence in R2 already means the audio behind it is complete.
    if (url.pathname === '/data/bsb-audio-manifest.json' && request.method === 'GET') {
      if (!env.LIBRARY_BUCKET) return json({ error: 'Library bucket not configured' }, 500);
      const obj = await env.LIBRARY_BUCKET.get('bsb-audio-manifest.json');
      if (!obj) return json({ error: 'audio manifest not yet built' }, 404);
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=3600');
      return new Response(obj.body, { headers, status: 200 });
    }

    // Per-verse alignment timings, one file per book (e.g.
    // /data/bsb-timings/Genesis.json). Split per-book deliberately: the full
    // set is ~31,100 verse spans, which is too much to pull on every page
    // load, but a single book is small enough to fetch lazily when that book
    // is opened. Produced by the alignment pipeline; absent until a book has
    // actually been aligned, and the client treats 404 as "no per-verse sync
    // for this book yet" rather than an error.
    if (url.pathname.startsWith('/data/bsb-timings/') && request.method === 'GET') {
      if (!env.LIBRARY_BUCKET) return json({ error: 'Library bucket not configured' }, 500);
      const name = decodeURIComponent(url.pathname.slice('/data/bsb-timings/'.length));
      if (!name || name.includes('/') || name.includes('..') || !/^[A-Za-z0-9]+\.json$/.test(name)) {
        return json({ error: 'invalid timings name' }, 400);
      }
      const obj = await env.LIBRARY_BUCKET.get('bsb-timings/' + name);
      if (!obj) return json({ error: 'timings not available for this book' }, 404);
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('Content-Type', 'application/json; charset=utf-8');
      headers.set('Cache-Control', 'public, max-age=86400');
      return new Response(obj.body, { status: 200, headers });
    }

    // BSB audio Bible chapter files — streamed straight from R2 with Range
    // support, required for the browser's native <audio> element to be able
    // to seek/scrub rather than only ever play from the start. Key is
    // whatever the manifest gave the client (e.g.
    // "ENGBERO1DA/ENGBERO1DA_A01_GEN_001.mp3"), passed through unmodified —
    // this route never lists or guesses keys, only serves exactly what the
    // manifest already validated exists.
    if (url.pathname.startsWith('/api/audio-bible/') && request.method === 'GET') {
      if (!env.LIBRARY_BUCKET) return json({ error: 'Library bucket not configured' }, 500);
      const key = decodeURIComponent(url.pathname.slice('/api/audio-bible/'.length));
      if (!key || key.includes('..')) return json({ error: 'invalid key' }, 400);
      const obj = await env.LIBRARY_BUCKET.get(key, { range: request.headers, onlyIf: request.headers });
      if (!obj) return json({ error: 'audio file not found' }, 404);
      const headers = new Headers();
      obj.writeHttpMetadata(headers);
      headers.set('etag', obj.httpEtag);
      headers.set('Accept-Ranges', 'bytes');
      headers.set('Cache-Control', 'public, max-age=604800, immutable'); // audio files never change once uploaded
      if (!('body' in obj)) {
        // A conditional header (If-None-Match etc.) was satisfied — no body.
        return new Response(null, { status: 304, headers });
      }
      if (obj.range) {
        const total = obj.size;
        const start = 'offset' in obj.range ? obj.range.offset : Math.max(0, total - (obj.range.suffix || 0));
        const len = 'length' in obj.range ? obj.range.length : (obj.range.suffix || total - start);
        headers.set('Content-Range', `bytes ${start}-${start + len - 1}/${total}`);
        return new Response(obj.body, { status: 206, headers });
      }
      return new Response(obj.body, { status: 200, headers });
    }

    // Internal-only R2 object listing, used exclusively by the deploy
    // pipeline's tools/build-audio-manifest.mjs to discover the real BSB
    // audio file keys and build the manifest above from actual bucket
    // contents rather than a guessed naming pattern. Gated behind
    // SESSION_SECRET as a plain shared-secret check (not a user session
    // token) so bucket contents can't be enumerated by the public — this
    // is deliberately the only route in the app that lists rather than
    // serves a specific known key.
    if (url.pathname === '/api/internal/r2-list' && request.method === 'GET') {
      if (!env.LIBRARY_BUCKET) return json({ error: 'Library bucket not configured' }, 500);
      if (!env.SESSION_SECRET) return json({ error: 'listing not configured' }, 503);
      const authz = request.headers.get('Authorization') || '';
      const token = authz.replace(/^Bearer\s+/i, '').trim();
      if (!token || token !== env.SESSION_SECRET) return json({ error: 'unauthorized' }, 401);
      const prefix = url.searchParams.get('prefix') || '';
      const cursor = url.searchParams.get('cursor') || undefined;
      const listed = await env.LIBRARY_BUCKET.list({ prefix, cursor, limit: 1000 });
      return json({
        objects: listed.objects.map(o => ({ key: o.key, size: o.size })),
        truncated: listed.truncated,
        cursor: listed.truncated ? listed.cursor : undefined,
      });
    }

    // ============= STATIC ASSETS =============
    // Fall through to Cloudflare's static asset binding
    if (!env.ASSETS) {
      return new Response('Static assets binding not configured', { status: 500 });
    }
  }
};
