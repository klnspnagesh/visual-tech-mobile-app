/**
 * Customer survey kiosk: the pure logic (src/screens/survey/surveyLogic.js).
 * Skip logic must agree with the server's rules in the VT Survey v2 contract,
 * or the device would ask questions the server then throws away (or refuse a
 * submit the server would accept).
 */
import {
  buildPages,
  buildSubmitBody,
  evaluateFlow,
  isAnswered,
  KIOSK_SOURCE,
  matchingRule,
  missingRequired,
  normalizeQuestion,
  normalizeSurvey,
  pageText,
  resultPage,
  shapeAnswers,
  toServerId,
} from '../src/screens/survey/surveyLogic';

const q = (id, type, extra = {}) => normalizeQuestion({ question_id: id, type, title: id, ...extra }, 0);
const choices = (...texts) => texts.map(text => ({ text }));

// q1 on time? No -> skip to q4; Yes -> continue. q2 N/A disqualifies.
const flowSurvey = () => [
  q('q1', 'multiple_choice', {
    require: true,
    choices: choices('Yes', 'No'),
    logic: [{ when: 'No', action: 'skip_to', target: 'q4' }],
  }),
  q('q2', 'dropdown', {
    require: true,
    choices: choices('Good', 'Bad', 'N/A'),
    logic: [{ when: 'N/A', action: 'disqualify' }],
  }),
  q('q3', 'star_rating', { require: true, scale: 5 }),
  q('q4', 'checkbox', {
    choices: choices('Price', 'Speed', 'Other'),
    logic: [{ when: 'Other', action: 'end_survey' }],
  }),
  q('q5', 'comment_box', { require: true }),
];

describe('normalizeQuestion', () => {
  it('reads the contract compact shape', () => {
    const n = normalizeQuestion(
      { question_id: 'q9', type: 'slider', title: 'How likely?', require: true, range: { min: 10, max: 0 } },
      0,
    );
    expect(n).toMatchObject({ id: 'q9', title: 'How likely?', required: true, supported: true });
    // A reversed range is put the right way round.
    expect(n.range).toEqual({ min: 0, max: 10, step: 1 });
  });

  it('reads the survey builder saved shape', () => {
    const n = normalizeQuestion(
      {
        id: 'abc',
        type: 'matrix_rating',
        text: 'Rate us',
        choices: [{ id: 'r1', text: 'Speed' }, { id: 'r2', text: ' ' }],
        columns: [{ id: 'c1', text: 'Poor' }, { id: 'c2', text: 'Good' }],
        options: { require: true, requireMessage: 'Please rate every row' },
      },
      3,
    );
    expect(n).toMatchObject({
      id: 'abc',
      title: 'Rate us',
      required: true,
      requireMessage: 'Please rate every row',
      rows: ['Speed'],
      columns: ['Poor', 'Good'],
    });
  });

  it('marks types the kiosk cannot draw as unsupported and falls back to a positional id', () => {
    const n = normalizeQuestion({ type: 'best_worst', text: 'x' }, 4);
    expect(n.id).toBe('q5');
    expect(n.supported).toBe(false);
  });

  it('clamps a star scale and defaults it to 5', () => {
    expect(q('a', 'star_rating').scale).toBe(5);
    expect(q('a', 'star_rating', { scale: 40 }).scale).toBe(10);
  });
});

describe('normalizeSurvey', () => {
  it('parses JSON-string fields and reads the password flag under any of its names', () => {
    const s = normalizeSurvey({
      name: 'After visit',
      questions: JSON.stringify([{ question_id: 'q1', type: 'single_text', title: 'Name' }]),
      settings: JSON.stringify({ disqualification_page: { title: 'Bye', message: 'Not a fit' } }),
      thank_you_page: '{"title":"Thanks"}',
      password_required: true,
    });
    expect(s.questions).toHaveLength(1);
    expect(s.requiresPassword).toBe(true);
    expect(s.thankYouPage).toEqual({ title: 'Thanks' });
    expect(s.disqualificationPage).toEqual({ title: 'Bye', message: 'Not a fit' });
    expect(normalizeSurvey({ requires_password: true }).requiresPassword).toBe(true);
    expect(normalizeSurvey({}).requiresPassword).toBe(false);
  });
});

describe('skip logic', () => {
  it('reaches every question when nothing triggers a rule', () => {
    expect(evaluateFlow(flowSurvey(), {})).toEqual({
      reachedIds: ['q1', 'q2', 'q3', 'q4', 'q5'],
      disqualified: false,
      endedBy: null,
    });
  });

  it('skip_to jumps forward and hides the questions in between', () => {
    expect(evaluateFlow(flowSurvey(), { q1: 'No' }).reachedIds).toEqual(['q1', 'q4', 'q5']);
  });

  it('end_survey on a checkbox fires when the picked set contains the choice', () => {
    const flow = evaluateFlow(flowSurvey(), { q1: 'No', q4: ['Price', 'Other'] });
    expect(flow.reachedIds).toEqual(['q1', 'q4']);
    expect(flow.endedBy).toBe('q4');
    expect(flow.disqualified).toBe(false);
  });

  it('disqualify stops the survey and marks it disqualified', () => {
    const flow = evaluateFlow(flowSurvey(), { q1: 'Yes', q2: 'N/A' });
    expect(flow).toEqual({ reachedIds: ['q1', 'q2'], disqualified: true, endedBy: 'q2' });
  });

  it('ignores a skip_to whose target is earlier or missing', () => {
    const qs = [
      q('a', 'multiple_choice', { choices: choices('x'), logic: [{ when: 'x', action: 'skip_to', target: 'zzz' }] }),
      q('b', 'multiple_choice', { choices: choices('y'), logic: [{ when: 'y', action: 'skip_to', target: 'a' }] }),
      q('c', 'single_text'),
    ];
    expect(evaluateFlow(qs, { a: 'x', b: 'y' }).reachedIds).toEqual(['a', 'b', 'c']);
  });

  it('uses the first matching rule only', () => {
    const question = q('a', 'checkbox', {
      logic: [
        { when: 'x', action: 'end_survey' },
        { when: 'y', action: 'disqualify' },
      ],
    });
    expect(matchingRule(question, ['y', 'x']).action).toBe('end_survey');
    expect(matchingRule(question, ['z'])).toBeNull();
  });

  it('never applies logic to question types without choices', () => {
    const question = q('a', 'single_text', { logic: [{ when: 'x', action: 'disqualify' }] });
    expect(matchingRule(question, 'x')).toBeNull();
  });
});

describe('required check', () => {
  it('lists unanswered required questions that were reached', () => {
    expect(missingRequired(flowSurvey(), {})).toEqual(['q1', 'q2', 'q3', 'q5']);
  });

  it('does not require skipped questions', () => {
    expect(missingRequired(flowSurvey(), { q1: 'No' })).toEqual(['q5']);
  });

  it('skips the check entirely for a disqualified response', () => {
    expect(missingRequired(flowSurvey(), { q1: 'Yes', q2: 'N/A' })).toEqual([]);
  });

  it('can be limited to one page', () => {
    expect(missingRequired(flowSurvey(), {}, undefined, ['q3'])).toEqual(['q3']);
  });

  it('knows what an answer is for each type', () => {
    const matrix = q('m', 'matrix_rating', { rows: ['A', 'B'], columns: ['1', '2'] });
    expect(isAnswered(matrix, { A: '1' })).toBe(false);
    expect(isAnswered(matrix, { A: '1', B: '2' })).toBe(true);
    expect(isAnswered(q('s', 'slider'), undefined)).toBe(false);
    expect(isAnswered(q('s', 'slider'), 0)).toBe(true);
    expect(isAnswered(q('t', 'single_text'), '   ')).toBe(false);
    expect(isAnswered(q('c', 'checkbox'), [])).toBe(false);
    expect(isAnswered(q('r', 'ranking', { choices: choices('a', 'b') }), undefined)).toBe(true);
  });

  it('leaves unsupported question types to the server', () => {
    expect(missingRequired([q('x', 'best_worst', { require: true })], {})).toEqual([]);
  });
});

describe('paging', () => {
  it('puts each question on its own page by default', () => {
    expect(buildPages(flowSurvey(), ['q1', 'q4', 'q5'])).toEqual([['q1'], ['q4'], ['q5']]);
  });

  it('groups consecutive questions sharing a page key, and drops emptied pages', () => {
    const qs = [
      q('a', 'single_text', { page: 1 }),
      q('b', 'single_text', { page: 1 }),
      q('c', 'single_text', { page: 2 }),
      q('d', 'single_text', { page: 3 }),
    ];
    expect(buildPages(qs, ['a', 'b', 'c', 'd'])).toEqual([['a', 'b'], ['c'], ['d']]);
    expect(buildPages(qs, ['a', 'd'])).toEqual([['a'], ['d']]);
  });
});

describe('answer shaping', () => {
  it('sends reached answers only, as texts and numbers', () => {
    const qs = flowSurvey();
    const answers = { q1: 'No', q2: 'Good', q3: 4, q4: ['Speed', 'Price'], q5: '  Great job  ' };
    expect(shapeAnswers(qs, answers)).toEqual([
      { question_id: 'q1', value: 'No' },
      // checkbox picks in the survey's choice order
      { question_id: 'q4', value: ['Price', 'Speed'] },
      { question_id: 'q5', value: 'Great job' },
    ]);
  });

  it('sends the answered rows of a partly answered matrix', () => {
    const matrix = q('m', 'matrix_rating', { rows: ['A', 'B'], columns: ['1', '2'] });
    expect(shapeAnswers([matrix], { m: { B: '2' } })).toEqual([{ question_id: 'm', value: { B: '2' } }]);
  });

  it('sends an untouched ranking in its shown order only when it is required', () => {
    const opt = q('r', 'ranking', { choices: choices('a', 'b') });
    const req = q('r', 'ranking', { choices: choices('a', 'b'), require: true });
    expect(shapeAnswers([opt], {})).toEqual([]);
    expect(shapeAnswers([req], {})).toEqual([{ question_id: 'r', value: ['a', 'b'] }]);
    expect(shapeAnswers([opt], { r: ['b', 'a'] })).toEqual([{ question_id: 'r', value: ['b', 'a'] }]);
  });
});

describe('submit body', () => {
  const startedAt = new Date('2026-11-13T10:00:00Z');
  const now = new Date('2026-11-13T10:01:35Z');

  it('builds the contract body for a kiosk response', () => {
    const body = buildSubmitBody({
      questions: [q('q1', 'single_text')],
      answers: { q1: 'hi' },
      startedAt,
      now,
      customerId: '123',
      workOrderId: 456,
      customerName: 'Jane Doe',
      password: 'pw',
      deviceInfo: { device_type: 'tablet' },
    });
    expect(body).toEqual({
      answers: [{ question_id: 'q1', value: 'hi' }],
      completed: true,
      started_at: '2026-11-13T10:00:00.000Z',
      seconds: 95,
      customer_id: 123,
      work_order_id: 456,
      device_info: { device_type: 'tablet' },
      source: KIOSK_SOURCE,
      name: 'Jane Doe',
      password: 'pw',
    });
    expect(body).not.toHaveProperty('resume_token');
  });

  it('sends null for a local (unsynced) id and never negative seconds', () => {
    const body = buildSubmitBody({ questions: [], answers: {}, startedAt: now, now: startedAt, workOrderId: -12 });
    expect(body.work_order_id).toBeNull();
    expect(body.customer_id).toBeNull();
    expect(body.seconds).toBe(0);
    expect(body).not.toHaveProperty('password');
    expect(toServerId('abc-uuid')).toBeNull();
  });
});

describe('result page', () => {
  const survey = { thankYouPage: { title: 'Thanks!' }, disqualificationPage: { title: 'Sorry' } };

  it('prefers the page the server returned, else the survey settings', () => {
    expect(resultPage({ status: 'complete', thank_you_page: { title: 'Server thanks' } }, survey)).toEqual({
      kind: 'complete',
      page: { title: 'Server thanks' },
    });
    expect(resultPage({ status: 'disqualified' }, survey)).toEqual({
      kind: 'disqualified',
      page: { title: 'Sorry' },
    });
  });

  it('reads a page title and message under the keys the builder uses', () => {
    expect(pageText({ thankYouText: ' Done ' })).toEqual({ title: '', message: 'Done' });
    expect(pageText(null)).toEqual({ title: '', message: '' });
  });
});
