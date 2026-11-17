import { asObject, mergeScreenPreferences, screenLabel, screenVisible, screenOrder } from '../src/utils/screenPreferences';

// The same rules as the web's screen_preferences.js: integration -> sponsor -> division -> role -> user,
// the most specific level wins setting by setting; no name in code.
describe('screen preferences', () => {
  const integration = {
    'parts.searchBy.all': { label: 'All', order: 1 },
    'parts.searchBy.partNumber': { label: 'Part #', order: 2 },
    'parts.searchBy.mfg': { label: 'Mfg', order: 4 },
  };

  it('the most specific level wins, setting by setting', () => {
    const prefs = mergeScreenPreferences({
      integration,
      sponsor: { 'parts.searchBy.partNumber': { label: 'Item #' } },
      division: { 'parts.searchBy.mfg': { visible: false } },
      user: { 'parts.searchBy.partNumber': { label: 'SKU' } },
    });
    expect(screenLabel('parts.searchBy.partNumber', prefs)).toBe('SKU');
    expect(screenOrder('parts.searchBy.partNumber', prefs)).toBe(2); // order kept from the integration
    expect(screenVisible('parts.searchBy.mfg', prefs)).toBe(false); // hidden by the division
    expect(screenVisible('parts.searchBy.all', prefs)).toBe(true);
  });

  it('a key no level names has no name and is not shown (nothing written in code)', () => {
    const prefs = mergeScreenPreferences({ integration });
    expect(screenLabel('parts.searchBy.description', prefs)).toBe('');
    expect(screenVisible('parts.searchBy.description', prefs)).toBe(false);
    expect(screenVisible('parts.searchBy.all', {})).toBe(false);
  });

  it('levels may arrive as JSON strings; junk counts as empty', () => {
    const prefs = mergeScreenPreferences({ integration: JSON.stringify(integration), sponsor: 'not json', role: [1, 2] });
    expect(screenLabel('parts.searchBy.all', prefs)).toBe('All');
    expect(asObject(null)).toEqual({});
    expect(asObject('[]')).toEqual({});
  });

  it('labels are trimmed; order falls back when unset', () => {
    const prefs = mergeScreenPreferences({ sponsor: { k: { label: '  Part #  ' } } });
    expect(screenLabel('k', prefs)).toBe('Part #');
    expect(screenOrder('k', prefs, 7)).toBe(7);
  });
});
