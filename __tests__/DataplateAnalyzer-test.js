import { analyzeDataplate, analyzeDataplateBestEffort, deriveFieldAliases } from '../src/utils/DataplateAnalyzer';

describe('deriveFieldAliases', () => {
  const aliasFor = (arr, key) => arr.filter(e => e.fieldKey === key).map(e => e.alias);

  it('same-line label+value', () => {
    const d = deriveFieldAliases('SERIAL N0. 200123058135\nMODEL N0, 21CGA5', { serialNumber: '200123058135', model: '21CGA5' });
    expect(aliasFor(d, 'serialNumber')).toContain('SERIAL N0');
    expect(aliasFor(d, 'model')).toContain('MODEL N0');
  });

  it('stacked label ABOVE value', () => {
    const d = deriveFieldAliases('MODEL NO.\n21CGA5', { model: '21CGA5' });
    expect(aliasFor(d, 'model')).toContain('MODEL NO');
  });

  it('never emits single-char junk aliases', () => {
    const d = deriveFieldAliases('C US\nCLEVELAND', { manufacturerName: 'CLEVELAND' });
    expect(d.every(e => e.alias.length >= 2)).toBe(true);
  });
});

// Realistic OCR outputs (post row-ordering) that probe known-weak layouts.
// Each case lists the fields a human reads off the plate. We log what the
// parser actually returns so we can see exactly what breaks.
const CASES = [
  {
    name: 'A. merged label+value (OCR dropped the space)',
    text: 'ACME REFRIGERATION\nMODEL XJ4400\nSN8891234\n115VAC 60HZ\nREFRIGERANT R134A',
    expect: { manufacturerName: 'ACME REFRIGERATION', model: 'XJ4400', serialNumber: '8891234' },
  },
  {
    name: 'B. value on the line ABOVE the label',
    text: 'GX-2200-A\nMODEL NO.\n778812\nSERIAL NO.\n120V 60HZ',
    expect: { model: 'GX-2200-A', serialNumber: '778812' },
    // KNOWN LIMITATION: value sits ABOVE its label. Forward label→value
    // stacking is far more common, so a backward look-behind would regress
    // more plates than it fixes. Documented, not asserted.
    skip: true,
  },
  {
    name: 'C. unit-before-number voltage/current ("V 208")',
    text: 'TRUE MFG CO\nMODEL T-49\nSER 9921X\nV 208 PH 3 HZ 60 A 15.2',
    expect: { volts: '208', capacity: '15.2' },
  },
  {
    name: 'D. unlabeled model on a compact plate',
    text: 'HOBART\nAM15\nSN 231145\n208-240V',
    // Model here has no label — the app fills it via best-effort, so test that path.
    bestEffort: true,
    expect: { manufacturerName: 'HOBART', model: 'AM15', serialNumber: '231145' },
  },
  {
    name: 'E. wye / three-phase voltage',
    text: 'SQUARE D\nMODEL QOB120\nSERIAL 5567\n480Y/277V 3PH',
    expect: { volts: '480Y/277' },
  },
  {
    name: 'F. date as MM/YY or week-year code',
    text: 'MANITOWOC\nMODEL SD0322A\nSERIAL 110998877\nMFG DATE 04/24',
    expect: { manufactureDate: '04/24' },
  },
  {
    name: 'G. value separated from label by a junk/cert line',
    text: 'FRYMASTER\nMODEL NO\nNSF LISTED\nH55-2\nSERIAL 8812',
    expect: { model: 'H55-2', serialNumber: '8812' },
  },
  {
    name: 'I. real noisy Pitco gas fryer scan (from device log)',
    text: [
      '15,', 'PREFI', 'JS', "SERIAL 'SAeEa", 'Pio DE SEAIE', 'G18CBO08428',
      'SFSG14', 'Pitco Frialator, Inc.', '552-553 Rt. 3A', 'tio CE SE21E G1',
      'No 0E SEPI', 'CLEARANCES/DEGAGEMENTS/DISTANCIAS MINIM.', 'NONSOABUSTIBUE',
      '552-553 Rt. 3A', 'Bow, NH 03304 USA', '(603) 225-6684',
      'Patent: w.pico.com/patents', 'GAS YPE',
    ].join('\n'),
    bestEffort: true,
    // Model (SFSG14) has no readable label on this scan — not asserted.
    expect: { manufacturerName: 'Pitco Frialator, Inc', serialNumber: 'G18CBO08428' },
  },
  {
    name: 'J. real Cleveland Range scan — comma after label ("MODEL N0, 21CGA5")',
    text: [
      '> CLEVELAND', 'WELBILT', 'Cleveland Range, LTD, Concord, ON, CANADA',
      'MODEL N0, 21CGA5', 'SERIAL N0. 200123058135', 'US',
      'N° DE MODÉLE', 'N°DE SÉRIE', 'ANS Z83.11',
      'VOLTS 120', 'PHASE 1', 'HZ 60', 'AMPS 1', 'NATURAL', 'GAS',
    ].join('\n'),
    bestEffort: true,
    expect: { model: '21CGA5', serialNumber: '200123058135', volts: '120' },
  },
  {
    name: 'H. clean happy-path (should already pass)',
    text: 'CARRIER\nMODEL NO 38TDB048\nSERIAL NO 2521E44567\nVOLTS 208/230\nMFG DATE 2021-06',
    expect: { manufacturerName: 'CARRIER', model: '38TDB048', serialNumber: '2521E44567', volts: '208/230', manufactureDate: '2021-06' },
  },
  {
    name: 'K. Frymaster — letters-only model, truncated "DESIGN" logo text above brand',
    text: [
      'DESIS', 'Frymaster', 'Shreveport, LA USA', 'C US', 'CERTIFIE',
      'SERIAL NO.- 1810KI0011 SERIES- AB WH- 90', 'MODEL- GPCSC GAS-NATURAL',
      'B.T.U.- 1050 IN.WC.MAN.PRESS.- 3.00 B.T.U./HR.-80000',
      'ORIFICE- 3.40 VOLTS- 110-120 60 Hz 1 PHASE AMPS- 5.00',
    ].join('\n'),
    expect: { manufacturerName: 'Frymaster', model: 'GPCSC', serialNumber: '1810KI0011' },
  },
  {
    name: 'L. look-ahead skips unrelated "LABEL- value" rows; file name is not a manufacturer',
    text: [
      'Frymaster-GPCSC-dataplate.png', 'Frymaster',
      'SERIAL NO.- 1810KI0011', 'MODEL-', 'WH- 90', 'GPC5C',
    ].join('\n'),
    expect: { manufacturerName: 'Frymaster', model: 'GPC5C', serialNumber: '1810KI0011' },
  },
  {
    name: 'M. real live-crop scan — spaced file extension, logo glyph glued to brand',
    text: [
      'Frymaster-GPCSC-dataplate. png', 'Open with v', 'PFrymaster', 'Shrevenor', 'Sp (NSE)',
      'Shreveport, LA', 'USA', 'US', 'SERIAL NO.– 1810KIO011', 'MODEL', 'SERIES- AB', 'WH- 90',
      'CERTIE IED', 'MODEL- GPCSC', 'GAS-NATURAL', 'B.T.U,- 1050 IN.WC.MAN. PRESS. - 3.00',
      'ORIFICE- 3.40 VOLTS- 110-120', 'FOOD SERVICE EQUIP.',
    ].join('\n'),
    expect: { manufacturerName: 'Frymaster', model: 'GPCSC' },
  },
];

describe('DataplateAnalyzer field extraction — failure probe', () => {
  for (const c of CASES) {
    (c.skip ? it.skip : it)(c.name, () => {
      const { fields, type, confidence } = (c.bestEffort ? analyzeDataplateBestEffort : analyzeDataplate)(c.text);
      const misses = Object.entries(c.expect)
        .filter(([k, v]) => (fields[k] || '') !== v)
        .map(([k, v]) => `${k}: expected "${v}" got "${fields[k] || ''}"`);
      // eslint-disable-next-line no-console
      console.log(`\n[${c.name}] type=${type} conf=${confidence.toFixed(2)}\n  fields=${JSON.stringify(fields)}\n  ${misses.length ? 'MISS -> ' + misses.join(' | ') : 'OK'}`);
      expect(misses).toEqual([]);
    });
  }
});

describe('AI_Alias — derive from AI response + merge into parser', () => {
  it('deriveFieldAliases infers the label the AI keyed off', () => {
    const text = 'MODEL N0, 21CGA5\nSERIAL N0. 200123058135';
    const aliases = deriveFieldAliases(text, {
      'Model Number': '21CGA5',
      'Serial Number': '200123058135',
    });
    const byField = {};
    aliases.forEach(a => { (byField[a.fieldKey] = byField[a.fieldKey] || []).push(a.alias); });
    expect(byField.model).toContain('MODEL N0');
    expect(byField.serialNumber).toContain('SERIAL N0');
  });

  it('skips values it cannot locate or that have no preceding label', () => {
    // manufacturer sits alone on its line (no label before) -> not derivable
    const aliases = deriveFieldAliases('ACME CORP\nSER 12345', {
      Manufacturer: 'ACME CORP',
      'Serial Number': 'NOTINTEXT',
    });
    expect(aliases).toEqual([]);
  });

  it('does not learn a stray line above an unlabeled manufacturer as its label', () => {
    const text = [
      'HOSHIZAKI ICE MAKER', 'MODEL NUMBER', 'SERIAL NUMBER',
      'NOT BNTENDED FOR OUTDOOR USE', 'ALLY P', 'HOSHIZAKI AMERICA, INC', 'NSF',
    ].join('\n');
    const aliases = deriveFieldAliases(text, { Manufacturer: 'HOSHIZAKI AMERICA, INC.' });
    expect(aliases.filter(a => a.fieldKey === 'manufacturerName')).toEqual([]);
  });

  it('keeps a real same-line manufacturer label', () => {
    const aliases = deriveFieldAliases('MFG: ACME CORP\nSERIAL NO 12345', { Manufacturer: 'ACME CORP' });
    expect(aliases).toContainEqual({ fieldKey: 'manufacturerName', alias: 'MFG' });
  });

  it('rejects a model label learned as a serial label', () => {
    const aliases = deriveFieldAliases('MODEL NO.\n4132W411F', { 'Serial Number': '4132W411F' });
    expect(aliases.filter(a => a.fieldKey === 'serialNumber')).toEqual([]);
  });

  it('learns real volts/capacity labels but not unrelated words', () => {
    const aliases = deriveFieldAliases(
      'INDUCTION MOTOR 115\nVOLTS 208\nREFRIG.CHARGE 18 OZ',
      { Volts: '208', Capacity: '18 OZ' },
    );
    expect(aliases).toContainEqual({ fieldKey: 'volts', alias: 'VOLTS' });
    expect(aliases).toContainEqual({ fieldKey: 'capacity', alias: 'REFRIG.CHARGE' });
    expect(deriveFieldAliases('INDUCTION MOTOR 115', { Volts: '115' })).toEqual([]);
  });

  it('keeps searching past a rejected label for the same value', () => {
    const aliases = deriveFieldAliases('INDUCTION MOTOR 115\nVOLTS 115', { Volts: '115' });
    expect(aliases).toEqual([{ fieldKey: 'volts', alias: 'VOLTS' }]);
  });

  it('a learned alias enables extraction of a label not in the hardcoded lists', () => {
    // "MATRICULE" is not a known serial label, so plain parse misses it...
    const text = 'ACME CORP\nMATRICULE 998877\nMODEL AB12';
    expect(analyzeDataplate(text).fields.serialNumber).toBeFalsy();
    // ...but with the learned alias it extracts correctly.
    const withAlias = analyzeDataplate(text, { serialNumber: ['MATRICULE'] }).fields;
    expect(withAlias.serialNumber).toBe('998877');
  });
});
