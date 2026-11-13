// Customer survey (kiosk) logic, kept free of React so it can be unit tested:
// reading a survey from GetPublicSurvey, skip logic, the required check, paging
// and the SubmitSurveyResponse body. The contract is VT Survey v2 (/api/Survey).
//
// A question arrives in one of two shapes, and both are read here:
//   - the contract's compact shape: { question_id, type, title, require,
//     choices: [{ text }], scale, range: { min, max, step }, rows, columns, logic }
//   - the survey builder's saved shape: { id, type, text, choices: [{ id, text }],
//     columns, scale, labels, options: { require, sliderScale, scaleMin, ... } }
// Answers are sent the way the web respondent page sends them: choice TEXTS (not
// ids), a matrix as { row text: column text }, a ranking as texts in order,
// star rating and slider as numbers, text and signature as strings.

export const QUESTION_TYPES = {
  MULTIPLE_CHOICE: 'multiple_choice',
  CHECKBOX: 'checkbox',
  DROPDOWN: 'dropdown',
  COMMENT_BOX: 'comment_box',
  SINGLE_TEXT: 'single_text',
  STAR_RATING: 'star_rating',
  SLIDER: 'slider',
  MATRIX_RATING: 'matrix_rating',
  RANKING: 'ranking',
  SIGNATURE: 'signature',
};

export const SUPPORTED_TYPES = Object.values(QUESTION_TYPES);

export const LOGIC_ACTIONS = {
  SKIP_TO: 'skip_to',
  END_SURVEY: 'end_survey',
  DISQUALIFY: 'disqualify',
};

export const KIOSK_SOURCE = 'mobile_kiosk';

const T = QUESTION_TYPES;
const TEXT_TYPES = [T.COMMENT_BOX, T.SINGLE_TEXT, T.SIGNATURE];
const SINGLE_PICK_TYPES = [T.MULTIPLE_CHOICE, T.DROPDOWN];
const NUMBER_TYPES = [T.STAR_RATING, T.SLIDER];

export const parseJson = value => {
  if (typeof value !== 'string') return value ?? null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
};

const textOf = item => (typeof item === 'string' || typeof item === 'number' ? String(item) : item?.text ?? '');

const textList = list =>
  Array.isArray(list) ? list.map(textOf).map(s => s.trim()).filter(Boolean) : [];

const num = (value, fallback) => {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
};

// A slider's range: the contract's `range`, else the builder's "Adjust slider
// scale" options, else 0-100. A reversed range is put the right way round.
const sliderRange = raw => {
  const o = raw?.options || {};
  const r = raw?.range;
  let min;
  let max;
  let step;
  if (r && typeof r === 'object') {
    min = num(r.min, 0);
    max = num(r.max, 100);
    step = num(r.step, 1);
  } else if (o.sliderScale) {
    min = num(o.scaleMin, 0);
    max = num(o.scaleMax, 100);
    step = num(o.stepSize, 1);
  } else {
    min = 0;
    max = 100;
    step = 1;
  }
  if (min > max) [min, max] = [max, min];
  if (!(step > 0)) step = 1;
  return { min, max, step };
};

const starScale = raw => {
  const n = Math.round(num(raw?.scale ?? raw?.options?.scale, 5));
  return Math.min(10, Math.max(1, n));
};

/** One question from GetPublicSurvey, in the one shape the kiosk screen uses. */
export const normalizeQuestion = (raw, index) => {
  const type = String(raw?.type || '');
  const o = raw?.options || {};
  const isMatrix = type === T.MATRIX_RATING;
  const range = type === T.SLIDER ? sliderRange(raw) : null;
  const labels = raw?.labels || (raw?.range && (raw.range.left || raw.range.right) ? raw.range : null);
  return {
    id: String(raw?.question_id ?? raw?.id ?? `q${index + 1}`),
    type,
    supported: SUPPORTED_TYPES.includes(type),
    title: String(raw?.title ?? raw?.text ?? ''),
    description: raw?.description ? String(raw.description) : '',
    required: !!(raw?.require ?? raw?.required ?? o.require),
    requireMessage: o.requireMessage ? String(o.requireMessage) : '',
    choices: isMatrix ? [] : textList(raw?.choices),
    rows: isMatrix ? textList(raw?.rows?.length ? raw.rows : raw?.choices) : [],
    columns: isMatrix ? textList(raw?.columns) : [],
    scale: type === T.STAR_RATING ? starScale(raw) : null,
    range,
    labels: labels
      ? { left: labels.left ? String(labels.left) : '', right: labels.right ? String(labels.right) : '' }
      : null,
    placeholder: raw?.placeholder ? String(raw.placeholder) : '',
    logic: Array.isArray(raw?.logic) ? raw.logic.filter(r => r && r.when != null && r.action) : [],
    // Optional grouping: consecutive questions with the same `page` (or `group`)
    // value share one screen. Without it each question is its own page.
    page: raw?.page ?? raw?.group ?? null,
  };
};

/** The GetPublicSurvey `data`, with its JSON-string fields parsed. */
export const normalizeSurvey = data => {
  const settings = parseJson(data?.settings) || {};
  const questions = (parseJson(data?.questions) || []).map(normalizeQuestion);
  return {
    code: data?.code ?? null,
    name: String(data?.name ?? ''),
    description: String(data?.description ?? ''),
    questions,
    settings,
    requiresPassword: !!(data?.requires_password ?? data?.password_required ?? data?.has_password),
    passwordLabel: data?.password_label ? String(data.password_label) : '',
    thankYouPage: parseJson(data?.thank_you_page) || null,
    disqualificationPage: settings?.disqualification_page || null,
  };
};

// ─── Skip logic ──────────────────────────────────────────────────────────────

const ruleMatches = (q, value, when) => {
  if (q.type === T.CHECKBOX) return Array.isArray(value) && value.includes(when);
  if (SINGLE_PICK_TYPES.includes(q.type)) return value === when;
  return false;
};

/** The first logic rule of `q` that the answer `value` triggers, or null. */
export const matchingRule = (q, value) =>
  (q?.logic || []).find(rule => ruleMatches(q, value, String(rule.when))) || null;

/**
 * Walks the questions in order the way the server does (contract rule 4):
 * `skip_to` jumps forward to a later question (a missing or earlier target is
 * ignored), `end_survey` stops after this question, `disqualify` stops and marks
 * the response disqualified. Unanswered questions trigger nothing, so everything
 * after the last answered rule is still reached.
 */
export const evaluateFlow = (questions, answers) => {
  const reachedIds = [];
  let disqualified = false;
  let endedBy = null;
  let i = 0;
  while (i < questions.length) {
    const q = questions[i];
    reachedIds.push(q.id);
    const rule = matchingRule(q, answers?.[q.id]);
    if (rule?.action === LOGIC_ACTIONS.DISQUALIFY) {
      disqualified = true;
      endedBy = q.id;
      break;
    }
    if (rule?.action === LOGIC_ACTIONS.END_SURVEY) {
      endedBy = q.id;
      break;
    }
    if (rule?.action === LOGIC_ACTIONS.SKIP_TO) {
      const target = questions.findIndex(x => x.id === String(rule.target));
      if (target > i) {
        i = target;
        continue;
      }
    }
    i += 1;
  }
  return { reachedIds, disqualified, endedBy };
};

// ─── Required check ──────────────────────────────────────────────────────────

/** Whether `value` counts as an answer to `q`. */
export const isAnswered = (q, value) => {
  if (q.type === T.MATRIX_RATING) {
    return q.rows.length > 0 && q.rows.every(row => value?.[row] != null);
  }
  // A ranking always has an order: the one shown until the customer moves a row.
  if (q.type === T.RANKING) return Array.isArray(value) ? value.length > 0 : q.choices.length > 0;
  if (q.type === T.CHECKBOX) return Array.isArray(value) && value.length > 0;
  if (NUMBER_TYPES.includes(q.type)) return typeof value === 'number' && Number.isFinite(value);
  return typeof value === 'string' ? value.trim() !== '' : value != null;
};

/**
 * The required questions in `subset` (default: every reached question) that
 * still need an answer. Skipped questions are never required, and a
 * disqualified response skips the check entirely (contract rule 4).
 * Question types the kiosk cannot render are left to the server.
 */
export const missingRequired = (questions, answers, flow, subsetIds) => {
  const f = flow || evaluateFlow(questions, answers);
  if (f.disqualified) return [];
  const reached = new Set(f.reachedIds);
  const subset = subsetIds ? new Set(subsetIds) : null;
  return questions
    .filter(q => reached.has(q.id) && (!subset || subset.has(q.id)))
    .filter(q => q.required && q.supported && !isAnswered(q, answers?.[q.id]))
    .map(q => q.id);
};

// ─── Paging ──────────────────────────────────────────────────────────────────

/**
 * The reached questions split into pages: consecutive questions sharing a
 * `page` value form one page, a question without one is a page of its own.
 * Recomputed on every answer, so a skipped question's page disappears.
 */
export const buildPages = (questions, reachedIds) => {
  const reached = new Set(reachedIds);
  const pages = [];
  questions
    .filter(q => reached.has(q.id))
    .forEach(q => {
      const last = pages[pages.length - 1];
      if (last && q.page != null && last.key === q.page) {
        last.questionIds.push(q.id);
      } else {
        pages.push({ key: q.page, questionIds: [q.id] });
      }
    });
  return pages.map(({ questionIds }) => questionIds);
};

// ─── Submit body ─────────────────────────────────────────────────────────────

const shapeValue = (q, value) => {
  // A matrix sends the rows that were answered, even when some were not.
  if (q.type === T.MATRIX_RATING) {
    const picked = q.rows.filter(row => value?.[row] != null);
    return picked.length ? Object.fromEntries(picked.map(row => [row, value[row]])) : undefined;
  }
  if (!isAnswered(q, value)) return undefined;
  if (TEXT_TYPES.includes(q.type) || SINGLE_PICK_TYPES.includes(q.type)) {
    return typeof value === 'string' ? value.trim() : value;
  }
  if (q.type === T.CHECKBOX) return q.choices.filter(c => value.includes(c));
  if (q.type === T.RANKING) return Array.isArray(value) ? value : [...q.choices];
  return value;
};

/**
 * The `answers` array for SubmitSurveyResponse: reached questions only (the
 * server drops skipped ones anyway), unanswered ones left out. An untouched
 * ranking is sent in its shown order only when the question is required.
 */
export const shapeAnswers = (questions, answers, flow) => {
  const f = flow || evaluateFlow(questions, answers);
  const reached = new Set(f.reachedIds);
  return questions
    .filter(q => reached.has(q.id) && q.supported)
    .filter(q => !(q.type === T.RANKING && !Array.isArray(answers?.[q.id]) && !q.required))
    .map(q => ({ question_id: q.id, value: shapeValue(q, answers?.[q.id]) }))
    .filter(a => a.value !== undefined);
};

/** A server id, or null for a missing/local (offline, unsynced) one. */
export const toServerId = value => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : null;
};

export const buildSubmitBody = ({
  questions,
  answers,
  startedAt,
  now = new Date(),
  customerId,
  workOrderId,
  customerName,
  password,
  deviceInfo,
}) => {
  const flow = evaluateFlow(questions, answers);
  const started = startedAt instanceof Date ? startedAt : new Date(startedAt);
  const body = {
    answers: shapeAnswers(questions, answers, flow),
    completed: true,
    started_at: started.toISOString(),
    seconds: Math.max(0, Math.round((now.getTime() - started.getTime()) / 1000)),
    customer_id: toServerId(customerId),
    work_order_id: toServerId(workOrderId),
    device_info: deviceInfo || {},
    source: KIOSK_SOURCE,
  };
  if (customerName) body.name = String(customerName);
  if (password) body.password = password;
  return body;
};

/** The SubmitSurveyResponse result, as the screen's end page. */
export const resultPage = (data, survey) => {
  const status = data?.status || 'complete';
  if (status === 'disqualified') {
    return {
      kind: 'disqualified',
      page: parseJson(data?.disqualification_page) || survey?.disqualificationPage || null,
    };
  }
  return { kind: 'complete', page: parseJson(data?.thank_you_page) || survey?.thankYouPage || null };
};

/** Title and message of a thank-you / disqualification page, whatever its keys. */
export const pageText = page => ({
  title: String(page?.title ?? page?.heading ?? '').trim(),
  message: String(page?.message ?? page?.thankYouText ?? page?.text ?? page?.body ?? '').trim(),
});
