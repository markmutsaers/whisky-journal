// Where the app runs. Two builds come from the same code:
//  - the website / PWA (npm run build): data in IndexedDB on the phone;
//  - the "inside Claude" version (npm run build:claude): runs as a Claude artifact page, keeps data in
//    Claude's storage (per person), photos in Claude's asset store, and reads labels with the viewer's
//    own Claude subscription.
export const IN_CLAUDE = import.meta.env.VITE_TARGET === 'claude';

// Link to the inside-Claude version, shown on the website. Override at build time with VITE_CLAUDE_APP_URL.
// Friends can only open it once the owner has shared it in Claude (Share menu).
export const CLAUDE_APP_URL = import.meta.env.VITE_CLAUDE_APP_URL || 'https://claude.ai/artifact/3z5VEBBRw6YeKW51Ke1r8A';

// Platform services of the Claude artifact runtime. Resolves null outside Claude or when not available.
const caps = {};
export function cap(name) {
  if (!IN_CLAUDE || !window.claude?.use) return Promise.resolve(null);
  caps[name] ??= window.claude.use(name).catch(() => null);
  return caps[name];
}

// localStorage can be missing or blocked inside Claude: fall back to memory for this visit.
const memory = new Map();
export const ls = {
  get(k) {
    try {
      return localStorage.getItem(k);
    } catch {
      return memory.get(k) ?? null;
    }
  },
  set(k, v) {
    memory.set(k, String(v));
    try {
      localStorage.setItem(k, v);
    } catch {
      /* memory only */
    }
  },
  remove(k) {
    memory.delete(k);
    try {
      localStorage.removeItem(k);
    } catch {
      /* memory only */
    }
  }
};
