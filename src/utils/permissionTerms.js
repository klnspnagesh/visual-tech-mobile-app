// Page names: swaps a renamed page's built-in name for the sponsor's name.
//
// Pages are renamed per integration and per sponsor (web: Settings > User
// Setup > Page Names). /api/Permissions/effective returns those names as
// `labels`, keyed by the same path the permission tree uses:
//   { "workOrders": "Job", "workOrders.list.create": "New Job" }
// The tree's top-level keys are the pages; a page's built-in name is its
// humanized key ("workOrders" -> "Work Orders"). With workOrders -> "Job":
//
//   "Work Orders"               -> "Jobs"
//   "Create Work Order"         -> "Create Job"
//   "No matching work order"    -> "No matching job"
//
// Only whole words are replaced, plural before singular, keeping the
// original's case style. Same rules as visual-tech-web's
// src/common/utils/permission_terms.js - keep the two in step.
//
// Display text only: never feed a renamed string back into logic that
// compares titles (route titles, Strings.* switches).

export const humanizeKey = key =>
  String(key ?? '')
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();

// English grammar, not configuration: words with no plural, and irregular
// ones, looked up by the name's LAST word ("Field Staff", "Sales Person").
const UNCOUNTABLE = new Set([
  'staff', 'personnel', 'equipment', 'information', 'data', 'software',
  'hardware', 'maintenance', 'support', 'feedback', 'furniture', 'news', 'media',
]);
const IRREGULAR = {person: 'people', man: 'men', woman: 'women', child: 'children'};
const IRREGULAR_SINGULAR = Object.fromEntries(
  Object.entries(IRREGULAR).map(([s, p]) => [p, s]),
);

// Swaps the last word via `table`, keeping its case style; null if no entry.
const swapLastWord = (w, table) => {
  const m = w.match(/^(.*?)([A-Za-z]+)$/);
  const next = m && table[m[2].toLowerCase()];
  if (!next) return null;
  const last = m[2];
  const cased =
    last === last.toUpperCase() && last.length > 1
      ? next.toUpperCase()
      : last[0] === last[0].toUpperCase()
        ? next[0].toUpperCase() + next.slice(1)
        : next;
  return m[1] + cased;
};

const lastWordIn = (w, set) => set.has((w.match(/([A-Za-z]+)$/)?.[1] || '').toLowerCase());

export const singularOf = word => {
  const w = String(word ?? '').trim();
  if (lastWordIn(w, UNCOUNTABLE)) return w;
  const irregular = swapLastWord(w, IRREGULAR_SINGULAR);
  if (irregular) return irregular;
  if (/ies$/i.test(w)) return w.replace(/ies$/i, 'y');
  if (/(ss|us)$/i.test(w)) return w;
  if (/(x|z|ch|sh|ss)es$/i.test(w)) return w.replace(/es$/i, '');
  if (/s$/i.test(w)) return w.replace(/s$/i, '');
  return w;
};

export const pluralOf = word => {
  const w = String(word ?? '').trim();
  if (lastWordIn(w, UNCOUNTABLE) || lastWordIn(w, new Set(Object.keys(IRREGULAR_SINGULAR)))) {
    return w;
  }
  const irregular = swapLastWord(w, IRREGULAR);
  if (irregular) return irregular;
  if (/[^aeiou]y$/i.test(w)) return w.replace(/y$/i, 'ies');
  if (/(s|x|z|ch|sh)$/i.test(w)) return /(ss|us)$/i.test(w) ? `${w}es` : w;
  return `${w}s`;
};

const escapeRegExp = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---- Bad input never breaks a screen -----------------------------------
// Names come from the server and from AsyncStorage, so anything can arrive.
// Whatever doesn't look like { "a.b.c": "Name" } is dropped, and a dropped
// name means the screen shows its built-in text.
const MAX_LABEL_LENGTH = 100;
const PATH_PATTERN = /^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z0-9_]+)*$/;
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

// One name, cleaned; null when it isn't usable.
export const cleanLabel = value => {
  if (typeof value !== 'string') return null;
  const label = value.replace(CONTROL_CHARS, ' ').replace(/\s+/g, ' ').trim();
  return label && label.length <= MAX_LABEL_LENGTH ? label : null;
};

// The usable part of a label map, or null when nothing in it is usable.
export const sanitizeLabels = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  try {
    Object.keys(raw).forEach(path => {
      if (!PATH_PATTERN.test(path)) return;
      const label = cleanLabel(raw[path]);
      if (label) out[path] = label;
    });
  } catch {
    return null;
  }
  return Object.keys(out).length ? out : null;
};

// { "parts.card.header": ["warehouse", "partNumber", ...] } - the sponsor's
// order of a node's visible children, by node key (data.order of
// /api/Permissions/effective). Anything that is not a list of keys is dropped,
// so a bad value means "built-in order", never a crash. null when empty.
export const sanitizeOrder = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const out = {};
  Object.keys(raw).forEach(path => {
    const keys = raw[path];
    if (!PATH_PATTERN.test(path) || !Array.isArray(keys)) return;
    const clean = keys.filter(k => typeof k === 'string' && k.trim());
    if (clean.length) out[path] = clean;
  });
  return Object.keys(out).length ? out : null;
};

// A version the server bumps on changes: a number or a non-empty string.
export const sanitizeVersion = value =>
  (typeof value === 'number' && Number.isFinite(value)) ||
  (typeof value === 'string' && value.trim())
    ? value
    : null;

// Pages whose built-in name is an everyday word that also appears in text
// about other things ("Work Order Settings", "Dashboard Setup"). Renaming
// them still renames their own title (pageTitle / usePageTitle), but they
// are not swapped inside free text.
export const NOT_SWAPPED_IN_TEXT = new Set([
  'settings', 'dashboard', 'reports', 'communication', 'userProfileSettings',
]);

const sentenceCase = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
// An abbreviation ("WO", "WOs") keeps its capitals in lower-case text.
const isAbbreviation = s => /^[A-Z0-9 ]*[A-Z][A-Z0-9 ]*[A-Z][A-Z0-9 ]*s?$/.test(s);

const buildPairs = labels => {
  const pairs = [];
  Object.entries(labels || {}).forEach(([path, label]) => {
    if (!label || path.includes('.')) return; // pages only, not their objects
    if (NOT_SWAPPED_IN_TEXT.has(path)) return;
    const builtIn = humanizeKey(path);
    // A page name shorter than 3 letters would match everyday words.
    if (!builtIn || builtIn.replace(/ /g, '').length < 3) return;
    if (builtIn === label) return;
    const fromPlural = pluralOf(singularOf(builtIn));
    const fromSingular = singularOf(builtIn);
    const toSingular = singularOf(label);
    const toPlural = pluralOf(toSingular);
    // A built-in name with no plural ("Equipment") reads as singular in most
    // text ("Equipment Type"), so it takes the new singular.
    pairs.push({from: fromPlural, to: fromSingular === fromPlural ? toSingular : toPlural});
    if (fromSingular !== fromPlural) {
      pairs.push({from: fromSingular, to: toSingular});
    } else if (!/s$/i.test(fromSingular)) {
      // ...and still shows up with an "s" in places ("Equipments").
      pairs.push({from: `${fromSingular}s`, to: toPlural});
    }
    // Some built-in text runs the words together ("Workorder").
    if (fromSingular.includes(' ')) {
      pairs.push({from: fromPlural.replace(/ /g, ''), to: toPlural});
      pairs.push({from: fromSingular.replace(/ /g, ''), to: toSingular});
    }
  });
  pairs.sort((a, b) => b.from.length - a.from.length);
  const seen = new Set();
  return pairs
    .flatMap(p => {
      const keep = isAbbreviation(p.to);
      return [
        p,
        {from: p.from.toLowerCase(), to: keep ? p.to : p.to.toLowerCase()},
        {from: sentenceCase(p.from), to: keep ? p.to : sentenceCase(p.to)},
        {from: p.from.toUpperCase(), to: p.to.toUpperCase()},
      ];
    })
    .filter(({from}) => !seen.has(from) && seen.add(from));
};

/** labels -> [{ from, to }] rename pairs, longest first. Never throws. */
export const buildRenamePairs = labels => {
  try {
    return buildPairs(sanitizeLabels(labels));
  } catch {
    return [];
  }
};

/**
 * The name set for one node ("workOrders.list.create" -> "New Job"), or null
 * when it still has its built-in name (the humanized last path segment).
 */
export const ownNodeLabel = (labels, path) => {
  if (typeof path !== 'string' || !labels || typeof labels !== 'object') return null;
  const label = cleanLabel(labels[path]);
  if (!label) return null;
  return label === humanizeKey(String(path).split('.').pop()) ? null : label;
};

// One regex per pairs list. All names are swapped in a single pass, so a
// replacement is never matched again by a later pair.
const matchers = new WeakMap();

const matcherFor = pairs => {
  let m = matchers.get(pairs);
  if (!m) {
    const lookup = new Map(pairs.map(({from, to}) => [from, to]));
    const alternatives = [...lookup.keys()]
      .sort((a, b) => b.length - a.length)
      .map(escapeRegExp)
      .join('|');
    // "a"/"an" right before a name is captured too, so it can follow the new
    // name ("a work order" -> "an inspection").
    m = {lookup, regex: new RegExp(`\\b(?:(a|an|A|An|AN) )?(${alternatives})\\b`, 'g')};
    matchers.set(pairs, m);
  }
  return m;
};

const swapNames = (text, pairs) => {
  const {lookup, regex} = matcherFor(pairs);
  regex.lastIndex = 0;
  return text.replace(regex, (match, article, name) => {
    const to = lookup.get(name) ?? name;
    if (!article) return to;
    const wantsAn = /^[aeiou]/i.test(to);
    if (wantsAn === /^an$/i.test(article)) return `${article} ${to}`;
    const upper =
      article === 'AN' ||
      (article === 'A' && /[A-Z]{2}/.test(to) && to === to.toUpperCase());
    const fixed = upper
      ? wantsAn ? 'AN' : 'A'
      : article[0] === 'A'
        ? wantsAn ? 'An' : 'A'
        : wantsAn ? 'an' : 'a';
    return `${fixed} ${to}`;
  });
};

/** Built-in text with every renamed page swapped in. Never throws. */
export const applyRenames = (text, pairs) => {
  if (typeof text !== 'string' || !Array.isArray(pairs) || !pairs.length) return text;
  try {
    return swapNames(text, pairs);
  } catch {
    return text;
  }
};

/**
 * A page's name by its key, for new code:
 *   termFor(labels, 'workOrders')                   -> 'Job'
 *   termFor(labels, 'workOrders', { plural: true }) -> 'Jobs'
 *   termFor(labels, 'workOrders', { lower: true })  -> 'job'
 * Built-in name (humanized key) when the page isn't renamed.
 */
export const termFor = (labels, pageKey, {plural = false, lower = false} = {}) => {
  const own = labels && typeof labels === 'object' ? cleanLabel(labels[pageKey]) : null;
  const name = own || humanizeKey(pageKey);
  const singular = singularOf(name);
  const out = plural ? pluralOf(singular) : singular;
  return lower ? out.toLowerCase() : out;
};

/**
 * A screen title for a page: the sponsor's name for `pageKey` exactly as
 * set when renamed, otherwise the built-in title with page renames applied.
 */
export const pageTitleFor = (labels, pairs, pageKey, builtIn) =>
  ownNodeLabel(labels, pageKey) || applyRenames(builtIn, pairs);
