import { fillScannedAdditionalFields } from '../src/utils/fillScannedAdditionalFields';

// /Equipment/upload/dataplate response for the AccuTemp E62083D15000200 plate.
const ACCUTEMP_SCAN = {
  Type: '',
  'Model Number': 'E62083D15000200',
  'Serial Number': '65000',
  Manufacturer: 'AccuTemp Products, Inc.',
  Volts: '208',
  Amps: '42',
  Capacity: '15 KW',
  Note: 'MFG DATE 05/21',
};

const field = (field_id, name, control_type = 'Character', extra = {}) => ({
  field_id,
  name,
  control_type,
  additional: true,
  create: true,
  value: '',
  ...extra,
});

const valueOf = (fields, id) => fields.find(f => f.field_id === id)?.value;

describe('fillScannedAdditionalFields', () => {
  it('fills volts, amps and capacity fields by label', () => {
    const { fields, filledIds } = fillScannedAdditionalFields(
      [field(1, 'Voltage'), field(2, 'Amps'), field(3, 'Capacity'), field(4, 'Gas Type')],
      ACCUTEMP_SCAN,
    );
    expect(valueOf(fields, 1)).toBe('208');
    expect(valueOf(fields, 2)).toBe('42');
    expect(valueOf(fields, 3)).toBe('15 KW');
    expect(valueOf(fields, 4)).toBe('');
    expect(filledIds).toEqual([1, 2, 3]);
  });

  it('keeps only the number for Numeric and integer fields', () => {
    const { fields } = fillScannedAdditionalFields(
      [field(1, 'KW', 'Numeric'), field(2, 'Rated Current', 'integer')],
      { Capacity: '15.5 KW', Amps: '42.7' },
    );
    expect(valueOf(fields, 1)).toBe('15.5');
    expect(valueOf(fields, 2)).toBe('42');
  });

  it('overwrites an existing value', () => {
    const { fields } = fillScannedAdditionalFields([field(1, 'Volts', 'Character', { value: '115' })], ACCUTEMP_SCAN);
    expect(valueOf(fields, 1)).toBe('208');
  });

  it('matches whole label words only', () => {
    const { fields } = fillScannedAdditionalFields([field(1, 'Clamp Size'), field(2, 'Ampoule')], ACCUTEMP_SCAN);
    expect(valueOf(fields, 1)).toBe('');
    expect(valueOf(fields, 2)).toBe('');
  });

  it('skips date and dropdown fields', () => {
    const { fields } = fillScannedAdditionalFields(
      [field(1, 'Volts', 'Date'), field(2, 'Volts', 'Browse')],
      ACCUTEMP_SCAN,
    );
    expect(valueOf(fields, 1)).toBe('');
    expect(valueOf(fields, 2)).toBe('');
  });

  it('skips fields the current mode may not write', () => {
    const { fields, filledIds } = fillScannedAdditionalFields(
      [field(1, 'Volts', 'Character', { create: false })],
      ACCUTEMP_SCAN,
      f => f.create,
    );
    expect(valueOf(fields, 1)).toBe('');
    expect(filledIds).toEqual([]);
  });

  it('cuts the value to the field length', () => {
    const { fields } = fillScannedAdditionalFields(
      [field(1, 'Capacity', 'Character', { characterlength: '2' })],
      ACCUTEMP_SCAN,
    );
    expect(valueOf(fields, 1)).toBe('15');
  });

  it('reads the offline parser keys', () => {
    const { fields } = fillScannedAdditionalFields(
      [field(1, 'Volts'), field(2, 'Capacity')],
      { volts: '115V', capacity: '24000 BTU/HR' },
    );
    expect(valueOf(fields, 1)).toBe('115V');
    expect(valueOf(fields, 2)).toBe('24000 BTU/HR');
  });
});
