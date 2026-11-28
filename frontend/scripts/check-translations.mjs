/**
 * Translation checker – run with:  npm run check:i18n
 *
 * 1. Every translation key used in the source code exists in BOTH ur and en files.
 * 2. Keys built at runtime (statuses, categories, actions …) exist for every known value.
 * 3. Urdu and English contain the same keys (ignoring English plural forms).
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');
const load = (lang) => JSON.parse(readFileSync(join(root, 'locales', lang, 'translation.json'), 'utf8'));
const dict = { ur: load('ur'), en: load('en') };

const flatten = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) => (v && typeof v === 'object' ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]));
const flat = { ur: new Set(flatten(dict.ur)), en: new Set(flatten(dict.en)) };

// "key" is satisfied by key, key_one/key_other (plural) or key_<context>.
const has = (lang, key) => flat[lang].has(key) || flat[lang].has(`${key}_other`) || flat[lang].has(`${key}_one`);

// ---- 1. static keys from source --------------------------------------------------------
const NS = Object.keys(dict.en).join('|');
const keyPattern = new RegExp(`['"\`]((?:${NS})\\.[a-zA-Z][\\w.-]*)['"\`]`, 'g');
const files = [];
const walk = (dir) =>
  readdirSync(dir).forEach((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(jsx?|mjs)$/.test(name)) files.push(path);
  });
walk(root);

// Permission names look like keys but aren't translations.
const IGNORE = new Set(['requests.create', 'requests.respond', 'requests.viewAll', 'requests.viewOwn', 'assistant.use']);
const used = new Set();
for (const file of files) {
  for (const match of readFileSync(file, 'utf8').matchAll(keyPattern)) {
    if (!match[1].endsWith('.') && !IGNORE.has(match[1])) used.add(match[1]);
  }
}

// ---- 2. dynamic key families ------------------------------------------------------------
const actions = ['accept', 'reject', 'propose', 'complete', 'acceptProposal', 'cancel'];
const dynamic = [
  ...['farmer', 'owner', 'admin'].flatMap((r) => [`roles.${r}`, `roles.${r}Portal`]),
  ...['sunny', 'partly-cloudy', 'cloudy', 'fog', 'rain', 'storm'].map((c) => `weather.conditions.${c}`),
  ...['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'].map((d) => `weather.directions.${d}`),
  ...actions.flatMap((a) => [`requests.actions.${a}`, `requests.actionDone.${a}`, `requests.actionTitle.${a}`, `requests.messageHint.${a}`]),
  ...['submitted', 'response', 'supplied'].map((s) => `requests.progress.${s}`),
  ...['details', 'farm', 'wells', 'requests'].map((s) => `admin.tabs.${s}`),
  ...['gps', 'farm', 'pick', 'manual', 'default'].map((s) => `nearby.source.${s}`),
  ...['requests', 'weather', 'irrigation', 'market', 'recommendations'].flatMap((k) => [`settings.notify.${k}`, `settings.notify.${k}Hint`]),
  'settings.theme_light',
  'settings.theme_dark',
  ...['up', 'down', 'flat'].map((d) => `market.trend.${d}`),
  ...['name', 'harvest', 'progress', 'area'].map((s) => `crops.sort.${s}`),
  ...['Loam', 'Clay Loam', 'Sandy Loam', 'unknown'].map((s) => `soil.types.${s}`),
  ...['tubewell', 'water', 'fertilizer', 'equipment', 'pesticide', 'seed', 'farmer'].flatMap((c) => [`map.categories.${c}`, `map.categoriesShort.${c}`]),
  ...[
    'request_created', 'request_accepted', 'request_rejected', 'request_proposed', 'request_completed', 'request_cancelled', 'request_proposal_accepted',
    'tubewell_registered', 'tubewell_updated', 'tubewell_availability', 'tubewell_activated', 'tubewell_deactivated', 'tubewell_assigned', 'tubewell_verified',
    'user_registered', 'user_updated', 'user_activated', 'user_deactivated',
  ].map((a) => `activity.${a}`),
  ...[
    'lowMoisture', 'fog', 'newRequest', 'requestAccepted', 'requestRejected', 'requestProposed', 'requestCompleted', 'requestCancelled',
    'requestCancelledByFarmer', 'proposalAccepted', 'pendingVerification', 'linkedWells', 'verifyWell',
  ].flatMap((n) => [`notifications.${n}Title`, `notifications.${n}Message`]),
];

// Enum values shown through tv() / <Badge value>.
const VALUES = [
  'Wheat', 'Rice', 'Cotton', 'Maize', 'Sugarcane', 'Potato', 'Mustard', 'Onion', 'Gram', 'Berseem', 'Vegetables', 'Fruit orchards', 'Tomato', 'Maize (fodder)',
  'Rice (Super Basmati)', 'Rice (IRRI-6)', 'Cotton (Phutti)', 'Gram (Chickpea)',
  'Sowing', 'Germination', 'Vegetative', 'Flowering', 'Maturity', 'Harvest', 'Healthy', 'Needs attention', 'Critical',
  'High', 'Medium', 'Low', 'Moderate', 'Optimal', 'Unknown', 'Scheduled', 'Completed', 'Skipped',
  'Pending', 'Accepted', 'Rejected', 'Alternative Proposed', 'Cancelled', 'Available', 'Unavailable', 'Temporarily disabled', 'Busy', 'Closed',
  'Operational', 'Under maintenance', 'Not working', 'Electric', 'Solar', 'Diesel', 'Flood', 'Furrow', 'Drip', 'Sprinkler',
  'Own tube well', 'Rented tube well', 'Canal', 'Own tube well (Electric)', 'Running', 'Idle', 'Too dry', 'Too wet',
  'Irrigation', 'Fertilizer', 'Pest & Disease', 'Weather', 'Soil Health', 'Market', 'Grain', 'Cash crop', 'Oilseed', 'Pulse', 'Vegetable',
  'Loam', 'Clay Loam', 'Sandy Loam', 'active', 'inactive', 'verified', 'pending_verification',
  'Faisalabad', 'Faisalabad, Punjab', 'Lahore', 'Multan', 'Okara', 'Sahiwal', 'Sargodha', 'Gujranwala', 'Jhang', 'Bahawalpur', 'Rahim Yar Khan',
  'Hyderabad', 'Larkana', 'Peshawar', 'Mardan', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
].map((v) => `values.${v}`);

const required = [...new Set([...used, ...dynamic, ...VALUES])];
let problems = 0;
for (const lang of ['ur', 'en']) {
  const missing = required.filter((k) => !has(lang, k));
  if (missing.length) {
    problems += missing.length;
    console.log(`\n✗ Missing in ${lang} (${missing.length}):\n  ${missing.join('\n  ')}`);
  }
}

// ---- 3. same keys in both languages (normalising plural/context suffixes) ----------------
const base = (k) => k.replace(/_(one|other)$/, '');
const urKeys = new Set([...flat.ur].map(base));
const enKeys = new Set([...flat.en].map(base));
const onlyEn = [...enKeys].filter((k) => !urKeys.has(k));
const onlyUr = [...urKeys].filter((k) => !enKeys.has(k));
if (onlyEn.length) console.log(`\n⚠ Only in en (${onlyEn.length}):\n  ${onlyEn.join('\n  ')}`);
if (onlyUr.length) console.log(`\n⚠ Only in ur (${onlyUr.length}):\n  ${onlyUr.join('\n  ')}`);
problems += onlyEn.length + onlyUr.length;

console.log(`\nChecked ${required.length} keys used by the app · ur: ${flat.ur.size} entries · en: ${flat.en.size} entries`);
if (problems) {
  console.log(`✗ ${problems} problem(s) found`);
  process.exit(1);
}
console.log('✓ All translations present in Urdu and English');
