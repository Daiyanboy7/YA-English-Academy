// ============================================================================
// YA English Academy — Shared Supabase & Session Configuration
// Replace the two values below with your Project URL and Anon Public Key
// from Supabase Dashboard -> Project Settings -> API
// ============================================================================

const SUPABASE_URL = 'https://bnvxktpdzjjqyahzxkmf.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_7qlU-gBgYCTg-QIyfDC6jA_313ekcIj';

const YA_SESSION_KEY = 'ya_academy_session';
const YA_WINDOW_PREFIX = 'YA_ACADEMY_SESSION:';
const YA_STORAGE_BUCKET = 'academy-docs';

/**
 * Checks whether the user has replaced placeholder Supabase credentials.
 * @returns {boolean}
 */
function isSupabaseConfigured() {
  return (
    typeof SUPABASE_URL === 'string' &&
    typeof SUPABASE_ANON_KEY === 'string' &&
    SUPABASE_URL.startsWith('https://') &&
    !SUPABASE_URL.includes('YOUR_SUPABASE_URL') &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes('YOUR_SUPABASE_ANON_KEY')
  );
}

/**
 * Initializes and returns the shared Supabase v2 client.
 * @returns {object|null}
 */
function getSupabaseClient() {
  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('Supabase JS v2 SDK failed to load.');
    return null;
  }
  if (!isSupabaseConfigured()) {
    return null;
  }
  if (!window.__yaSupabaseClient) {
    window.__yaSupabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return window.__yaSupabaseClient;
}

/**
 * Reads the logged-in user session from localStorage (with window.name fallback for file://).
 * @returns {object|null}
 */
function getSession() {
  let raw = null;
  try {
    raw = localStorage.getItem(YA_SESSION_KEY);
  } catch (err) {
    raw = null;
  }

  if (!raw && typeof window.name === 'string' && window.name.startsWith(YA_WINDOW_PREFIX)) {
    raw = window.name.slice(YA_WINDOW_PREFIX.length);
  }

  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.login_id || !parsed.role) return null;
    return parsed;
  } catch (err) {
    return null;
  }
}

/**
 * Persists a sanitized user session to localStorage (excludes password).
 * Also mirrors to window.name when running via local file:// URLs.
 * @param {object} user
 */
function setSession(user) {
  const sessionData = {
    id: user.id,
    login_id: user.login_id,
    full_name: user.full_name,
    role: user.role,
    batch: user.batch || null,
    logged_in_at: new Date().toISOString()
  };
  const serialized = JSON.stringify(sessionData);
  let storedInLocal = false;
  try {
    localStorage.setItem(YA_SESSION_KEY, serialized);
    storedInLocal = localStorage.getItem(YA_SESSION_KEY) === serialized;
  } catch (err) {
    storedInLocal = false;
  }
  if (!storedInLocal || window.location.protocol === 'file:') {
    window.name = YA_WINDOW_PREFIX + serialized;
  }
  return sessionData;
}

/**
 * Clears the active session and redirects to login.html.
 */
function logout() {
  try {
    localStorage.removeItem(YA_SESSION_KEY);
  } catch (err) {
    // Ignore storage errors
  }
  if (typeof window.name === 'string' && window.name.startsWith(YA_WINDOW_PREFIX)) {
    window.name = '';
  }
  window.location.replace('login.html');
}

/**
 * Protects dashboard pages. Redirects unauthorized users to login.html.
 * @param {'student'|'admin'} requiredRole
 * @returns {object|null}
 */
function requireAuth(requiredRole) {
  const session = getSession();
  if (!session) {
    window.location.replace('login.html');
    return null;
  }
  if (requiredRole && session.role !== requiredRole) {
    window.location.replace('login.html');
    return null;
  }
  return session;
}

/**
 * Escapes HTML entities to prevent XSS when rendering database values.
 * @param {string} str
 * @returns {string}
 */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Returns styled HTML pill for SSC, HSC, or All batch tags.
 * @param {string} batch
 * @returns {string}
 */
function renderBatchPill(batch) {
  const safe = escapeHtml(batch || 'General');
  if (batch === 'SSC') {
    return '<span class="inline-flex items-center rounded-full bg-[#1B6B4A] px-2.5 py-0.5 text-xs font-bold text-white">SSC</span>';
  }
  if (batch === 'HSC') {
    return '<span class="inline-flex items-center rounded-full bg-[#1358C7] px-2.5 py-0.5 text-xs font-bold text-white">HSC</span>';
  }
  if (batch === 'All') {
    return '<span class="inline-flex items-center rounded-full border border-[#E3BA6A] bg-[#0A2347] px-2.5 py-0.5 text-xs font-bold text-[#E3BA6A]">All Batches</span>';
  }
  return `<span class="inline-flex items-center rounded-full border border-[#2A466E] bg-[#0A2347] px-2.5 py-0.5 text-xs font-bold text-[#D6DFEC]">${safe}</span>`;
}
