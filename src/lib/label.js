// Automatic label reading: sends the label photo to Claude and gets the bottle details back as JSON.
//
// Two ways to connect (Backup → Label reading):
//  - "host":   through php/label.php on your own web host. The API key stays on the host; the phone only
//              knows an access code. Best for sharing the app with friends.
//  - "direct": straight to the Claude API with your own API key, stored on this phone only.
//
// The SDK is loaded on first use only, so it doesn't slow down starting the app.
import { IN_CLAUDE, cap, ls } from './platform.js';

export const MODELS = {
  'claude-opus-5-5': 'Claude Opus 5.5 (best, ~€0.02 per label)',
  'claude-sonnet-5-5': 'Claude Sonnet 5.5 (~€0.01 per label)',
  'claude-haiku-5-5': 'Claude Haiku 5.5 (cheapest, ~€0.001 per label)'
};
export const DEFAULT_MODEL = 'claude-opus-5-5';

// Models with server-side refusal fallbacks (Haiku has none).
const SUPPORTS_FALLBACKS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5']);

const KEY = 'labelReading';
export function getLabelSettings() {
  const saved = JSON.parse(ls.get(KEY) || '{}');
  return {
    mode: saved.mode || (import.meta.env.VITE_LABEL_API ? 'host' : 'off'), // off | host | direct
    hostUrl: saved.hostUrl || import.meta.env.VITE_LABEL_API || '',
    accessCode: saved.accessCode || '',
    apiKey: saved.apiKey || '',
    model: saved.model || DEFAULT_MODEL,
    auto: saved.auto ?? true // read the label automatically after taking a photo
  };
}
export const saveLabelSettings = (s) => ls.set(KEY, JSON.stringify(s));

// How this person prefers to identify bottles; the others stay available as secondary buttons.
export const IDENTIFY_METHODS = {
  claude: IN_CLAUDE ? 'Claude: reads the label automatically (uses your Claude plan)' : 'Claude: reads the label automatically (paid, needs setup)',
  lens: 'Google Lens: search with the photo, paste the name back (free)',
  images: 'Google Images: search by name or barcode (free)'
};
export function getIdentifyMethod() {
  const saved = ls.get('identifyWith');
  if (saved && IDENTIFY_METHODS[saved]) return saved;
  // Inside Claude, label reading comes with the viewer's subscription. On the website it needs setup,
  // so the free Google Images search is the default there.
  return labelReadingReady() ? 'claude' : 'images';
}
export const setIdentifyMethod = (m) => ls.set('identifyWith', m);
export function labelReadingReady(s = getLabelSettings()) {
  if (IN_CLAUDE) return true;
  return (s.mode === 'host' && !!s.hostUrl) || (s.mode === 'direct' && !!s.apiKey);
}

// Every field is a string; "" means "not on the label / not sure".
const labelSchema = (z) => z.object({
  is_whisky_label: z.boolean(),
  distillery: z.string(),
  name: z.string(),
  age: z.string(),
  vintage: z.string(),
  abv: z.string(),
  cask: z.string(),
  bottler: z.string(),
  type: z.string(),
  region: z.string(),
  country: z.string(),
  volume: z.string(),
  extra: z.string()
});

const PROMPT = `This is a photo of a whisky bottle or its label, taken by someone at a tasting or in a shop.
Read the label and fill in the fields. Use only what you can read on the label or know for certain from it;
use "" for anything you cannot see or are unsure about. Do not guess ages, strengths or casks.

- distillery: distillery or brand as written, e.g. "Ardbeg", "The Macallan", "Buffalo Trace".
- name: edition or expression without the distillery and without the age, e.g. "Uigeadail", "Sherry Oak", "Distillers Edition". "" if the bottle is only called by its age.
- age: the age statement in years as digits only, e.g. "12". "" if there is no age statement.
- vintage: distillation year as 4 digits, e.g. "2010", if shown.
- abv: alcohol percentage as a number with a dot, e.g. "46" or "54.2".
- cask: cask type or finish, e.g. "Oloroso sherry", "Ex-bourbon", "PX finish", plus cask number if shown.
- bottler: independent bottler (e.g. "Signatory Vintage", "Gordon & MacPhail") or "Official bottling (OB)" when bottled by the distillery itself.
- type: one of Single malt, Blended malt, Blended, Single grain, Single pot still, Bourbon, Rye, Tennessee, American single malt, Other.
- region: e.g. Islay, Speyside, Highlands, Islands, Campbeltown, Lowlands, Kentucky. "" if not known.
- country: e.g. Scotland, Ireland, USA, Japan, Netherlands.
- volume: e.g. "70 cl".
- extra: other useful details from the label in a few words (batch, bottled year, number of bottles, "non chill-filtered", "cask strength").
- is_whisky_label: false if the photo shows no whisky label at all.`;

async function blobToBase64(blob) {
  const buf = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function makeClient(s) {
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  if (s.mode === 'host') {
    // label.php adds the real API key; it only needs the access code.
    return new Anthropic({
      apiKey: 'handled-by-label-php',
      baseURL: s.hostUrl.replace(/\/+$/, ''),
      defaultHeaders: { 'x-access-code': s.accessCode },
      dangerouslyAllowBrowser: true, // no real key in the browser in this mode
      maxRetries: 1,
      timeout: 60_000
    });
  }
  // Direct mode: the key is the user's own, stored only on their phone.
  return new Anthropic({ apiKey: s.apiKey, dangerouslyAllowBrowser: true, maxRetries: 1, timeout: 60_000 });
}

/** Reads a label photo (JPEG Blob). Returns the parsed fields; throws with a readable message on failure. */
export async function readLabel(photo, s = getLabelSettings()) {
  if (IN_CLAUDE) return readLabelInClaude(photo);
  if (!labelReadingReady(s)) throw new Error('Label reading is not set up (Backup → Label reading).');
  const { default: Anthropic } = await import('@anthropic-ai/sdk');
  const { betaZodOutputFormat } = await import('@anthropic-ai/sdk/helpers/beta/zod');
  const { z } = await import('zod');
  const client = await makeClient(s);
  const model = s.model || DEFAULT_MODEL;
  const fallback = SUPPORTS_FALLBACKS.has(model);

  let response;
  try {
    response = await client.beta.messages.parse({
      model,
      max_tokens: 4000,
      // Reading a label is a simple task: low effort keeps it fast and cheap.
      output_config: { effort: 'low', format: betaZodOutputFormat(labelSchema(z)) },
      ...(fallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: await blobToBase64(photo) } },
            { type: 'text', text: PROMPT }
          ]
        }
      ]
    });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw new Error(s.mode === 'host' ? 'The web host rejected the request (check the access code, or the API key in label-config.php).' : 'Invalid API key.');
    if (e instanceof Anthropic.PermissionDeniedError) throw new Error(s.mode === 'host' ? 'Wrong access code.' : 'This API key may not use this model.');
    if (e instanceof Anthropic.RateLimitError) throw new Error('Too many requests right now. Try again in a minute.');
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new Error('Label reading took too long. Try again.');
    if (e instanceof Anthropic.APIConnectionError) throw new Error(navigator.onLine ? 'Could not reach the label service.' : 'No internet connection. Try again later.');
    if (e instanceof Anthropic.APIError) throw new Error(`Label service error ${e.status ?? ''}: ${e.message}`.trim());
    throw e;
  }

  if (response.stop_reason === 'refusal') throw new Error('The photo could not be read.');
  if (response.stop_reason === 'max_tokens' || !response.parsed_output) throw new Error('Could not read the label. Try a sharper photo.');
  const out = response.parsed_output;
  if (!out.is_whisky_label) throw new Error('No whisky label found in this photo.');
  return out;
}

// ---- Inside Claude: ask Claude through the page's `sample` service, on the viewer's own plan ----
const FIELDS = ['distillery', 'name', 'age', 'vintage', 'abv', 'cask', 'bottler', 'type', 'region', 'country', 'volume', 'extra'];
const JSON_PROMPT = `${PROMPT}

Answer with one JSON object with exactly these keys, all strings except is_whisky_label (a boolean):
is_whisky_label, ${FIELDS.join(', ')}.`;

async function readLabelInClaude(photo) {
  const sample = await cap('sample');
  if (!sample) throw new Error('Label reading is not available here. Open the app in Claude while signed in.');
  let out;
  try {
    const image = typeof photo === 'string' ? await (await fetch(photo)).blob() : photo; // saved photos are /_blob/ URLs
    out = await sample.json(JSON_PROMPT, { images: [image], modelTier: 'default', effort: 'low' });
  } catch (e) {
    const code = e?.code;
    if (code === 'not_granted') throw new Error('Label reading needs your permission. Tap Read label again and allow it.');
    if (code === 'rate_limited') throw new Error(e.reason === 'usage_limit' ? 'Your Claude usage limit is reached. Try again later or use Google Images.' : 'Too many requests right now. Try again in a minute.');
    if (code === 'images_unavailable') throw new Error('Reading photos is not available on this Claude plan or app.');
    if (code === 'image_rejected') throw new Error('Claude could not use this photo. Try another one.');
    if (code === 'refused') throw new Error('The photo could not be read.');
    if (code === 'invalid_json') throw new Error('Could not read the label. Try a sharper photo.');
    if (code === 'cancelled') throw new Error('Label reading was cancelled.');
    throw new Error(`Label reading failed${e?.message ? `: ${e.message}` : '.'}`);
  }
  if (!out || typeof out !== 'object') throw new Error('Could not read the label. Try a sharper photo.');
  // The answer is not validated by the platform: keep only string fields we know.
  const clean = { is_whisky_label: out.is_whisky_label !== false };
  for (const k of FIELDS) clean[k] = typeof out[k] === 'string' || typeof out[k] === 'number' ? String(out[k]).slice(0, 200) : '';
  if (!clean.is_whisky_label) throw new Error('No whisky label found in this photo.');
  return clean;
}
