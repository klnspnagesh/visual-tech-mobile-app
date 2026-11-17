import { searchLocalParts, PART_SEARCH_BY } from '../src/utils/partSearch';

const parts = [
  { part_number: 'A1670', description: 'Acorn nut', manufacturer_code: 'ZI' },
  { part_number: '6710-B', description: 'Capacitor', manufacturer_code: 'ZI' },
  { part_number: '67', description: 'Blower', manufacturer_code: 'CO' },
  { part_number: 'X-200', description: 'Gasket 67 mm', manufacturer_code: 'CO' },
  { part_number: 'Q-1', description: 'O ring', manufacturer_code: 'M67', manufacturer_description: '' },
  { part_number: 'N-9', description: 'Fan', manufacturer_code: '', manufacturer_description: 'Carrier' },
];
const numbers = (rows) => rows.map((r) => r.part_number);

describe('parts search (offline, and the rules the server uses)', () => {
  it('All: the text anywhere, exact first, then starts with, then contains in the original order', () => {
    expect(numbers(searchLocalParts(parts, '67'))).toEqual(['67', '6710-B', 'A1670', 'X-200', 'Q-1']);
  });

  it('Part #, Description and Mfg each search only their own field', () => {
    expect(numbers(searchLocalParts(parts, '67', 'part_number'))).toEqual(['67', '6710-B', 'A1670']);
    expect(numbers(searchLocalParts(parts, '67', 'description'))).toEqual(['X-200']);
    expect(numbers(searchLocalParts(parts, '67', 'mfg'))).toEqual(['Q-1']);
    expect(numbers(searchLocalParts(parts, 'carrier', 'mfg'))).toEqual(['N-9']);
  });

  it('is case-insensitive and ignores surrounding spaces', () => {
    expect(numbers(searchLocalParts(parts, '  CAPACITOR '))).toEqual(['6710-B']);
  });

  it('a part with a blank mfg code is still found (not dropped)', () => {
    expect(numbers(searchLocalParts(parts, 'fan'))).toEqual(['N-9']);
  });

  it('blank text returns every row; unknown searchBy means All; bad input does not throw', () => {
    expect(searchLocalParts(parts, '   ')).toHaveLength(parts.length);
    expect(numbers(searchLocalParts(parts, 'gasket', 'nonsense'))).toEqual(['X-200']);
    expect(searchLocalParts(null, '67')).toEqual([]);
    expect(searchLocalParts([{ part_number: null }], '67')).toEqual([]);
  });

  it('the chips are keys only (names come from screen preferences); All = empty = no searchBy sent', () => {
    expect(PART_SEARCH_BY[0]).toEqual({ value: '', key: 'parts.searchBy.all' });
    PART_SEARCH_BY.forEach((opt) => {
      expect(opt.key).toMatch(/^parts\.searchBy\./);
      expect(opt).not.toHaveProperty('label');
    });
  });
});
