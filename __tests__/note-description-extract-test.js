jest.mock('../src/services/StatusChangeService', () => ({
  getCurrentStartedTimesheetWoAndAssignment: jest.fn(),
}));
jest.mock('../src/components/MathTruncHandler', () => ({ MathTruncHandler: jest.fn() }));
jest.mock('../src/components/molecules/ThumbnailReaders/textPreview', () => ({ canReadText: jest.fn() }));

const { extractNoteDescription } = require('../src/screens/workorder/workorder/workOrderUtils/WorkOrderUtils');

describe('extractNoteDescription', () => {
  it('keeps text after an apostrophe in an app-stamped note', () => {
    expect(
      extractNoteDescription(`["Managers couldn't remember what issue has been. Washed parts. " | RCAM | 10/30/2026 | 1:01 PM]`),
    ).toBe("Managers couldn't remember what issue has been. Washed parts. ");
  });

  it('keeps line breaks and apostrophes in the Service Fusion stamp format', () => {
    expect(
      extractNoteDescription(`[1 "Arrived on site.\n\nManagers couldn't remember.\n\nWashed. "   RCAM   10/30/2026   1:01 PM]`),
    ).toBe("Arrived on site.\n\nManagers couldn't remember.\n\nWashed. ");
  });

  it('reads a stamped note with only some stamp parts', () => {
    expect(extractNoteDescription(`["It's fixed" | 10/30/2026]`)).toBe("It's fixed");
  });

  it('reads a stamped note whose tech name has an apostrophe', () => {
    expect(extractNoteDescription(`["Fixed belt" | 99 | Pat O'Brien | 10/30/2026]`)).toBe('Fixed belt');
    expect(
      extractNoteDescription(`["Managers couldn't remember" | 99 | Pat O'Brien | 10/30/2026 | 1:01 PM]`),
    ).toBe("Managers couldn't remember");
    expect(extractNoteDescription(`[1 "Arrived on site" D'ANGELO 10/30/2026 1:01 PM]`)).toBe('Arrived on site');
  });

  it('reads a stamped note without brackets', () => {
    expect(extractNoteDescription(`"it's fine" | RCAM`)).toBe("it's fine");
  });

  it('keeps double quotes inside a stamped note', () => {
    expect(extractNoteDescription(`["Replaced the "main" belt" | RCAM]`)).toBe('Replaced the "main" belt');
  });

  it('returns a plain note unchanged even when it contains quotes', () => {
    expect(extractNoteDescription('Replaced "main" belt, it\'s done')).toBe('Replaced "main" belt, it\'s done');
    expect(extractNoteDescription("'quoted' start and couldn't end")).toBe("'quoted' start and couldn't end");
  });

  it('returns empty input as is', () => {
    expect(extractNoteDescription('')).toBe('');
    expect(extractNoteDescription(null)).toBe(null);
    expect(extractNoteDescription(undefined)).toBe(undefined);
  });
});
