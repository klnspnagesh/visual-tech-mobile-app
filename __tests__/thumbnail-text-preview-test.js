import { Buffer } from 'buffer';
import {
  canReadText,
  decodeText,
  detectTextFormat,
  toPreviewLines,
} from '../src/components/molecules/ThumbnailReaders/textPreview';

describe('text thumbnail reader', () => {
  describe('detectTextFormat', () => {
    it.each([
      [{ file_type: 'text/plain' }, 'txt'],
      [{ file_type: 'text/plain; charset=utf-8' }, 'txt'],
      [{ filename: 'ai_conversation_16.txt' }, 'txt'],
      [{ filename: 'service.log' }, 'log'],
      [{ file_type: 'text/csv', filename: 'parts.csv' }, 'csv'],
      [{ filename: 'export.tsv' }, 'tsv'],
      [{ file_type: 'text/html' }, 'html'],
      [{ filename: 'page.HTM' }, 'html'],
      [{ file_type: 'application/xml' }, 'xml'],
      [{ file_type: 'message/rfc822' }, 'eml'],
      [{ file_type: 'application/octet-stream', filename: 'Re: quote.eml' }, 'eml'],
      [{ filename: 'settings.json' }, 'json'],
      [{ filename: 'config.yml' }, 'yaml'],
      [{ filename: 'unit.ini' }, 'ini'],
      [{ filename: 'README.md' }, 'md'],
      [{ file_type: 'text/vcard' }, 'vcf'],
      [{ filename: 'invite.ics' }, 'ics'],
      [{ file_type: 'application/rtf' }, 'rtf'],
    ])('%j -> %s', (item, format) => {
      expect(detectTextFormat(item)).toBe(format);
      expect(canReadText(item)).toBe(true);
    });

    it('leaves binary types alone', () => {
      expect(canReadText({ file_type: 'application/pdf', filename: 'manual.pdf' })).toBe(false);
      expect(canReadText({ file_type: 'image/jpeg', filename: 'photo.jpg' })).toBe(false);
      expect(canReadText({ file_type: 'video/mp4' })).toBe(false);
      expect(canReadText({})).toBe(false);
    });
  });

  describe('toPreviewLines', () => {
    it('normalises line endings and tabs, and drops leading blank lines', () => {
      expect(toPreviewLines('\r\n\r\nfirst\r\n\tsecond\rthird')).toEqual(['first', '  second', 'third']);
    });

    it('strips a byte order mark and a character cut at the byte limit', () => {
      expect(toPreviewLines('\uFEFFhello wor\uFFFD')).toEqual(['hello wor']);
    });

    it('caps the number of lines and their length', () => {
      const long = Array.from({ length: 30 }, (_, i) => `line ${i} ${'x'.repeat(100)}`).join('\n');
      const lines = toPreviewLines(long, 5);
      expect(lines).toHaveLength(5);
      lines.forEach(line => expect(line.length).toBeLessThanOrEqual(80));
    });

    it('returns null when there is nothing to show', () => {
      expect(toPreviewLines('')).toBeNull();
      expect(toPreviewLines('   \n\n  \t ')).toBeNull();
      expect(toPreviewLines(null)).toBeNull();
    });

    it('shows CSV rows as columns', () => {
      expect(toPreviewLines('Part,Qty,"Unit cost"\nCompressor,1,410.00', 14, 'csv')).toEqual([
        'Part | Qty | Unit cost',
        'Compressor | 1 | 410.00',
      ]);
    });

    it('shows the readable text of HTML, not its markup', () => {
      const html =
        '<html><head><style>p{color:red}</style></head><body><h1>Service report</h1>' +
        '<p>Coil cleaned &amp; tested.</p><script>alert(1)</script></body></html>';
      expect(toPreviewLines(html, 14, 'html')).toEqual(['Service report', 'Coil cleaned & tested.']);
    });

    it('shows the sender, subject, date and body of an email', () => {
      const eml = [
        'From: Dispatch <dispatch@example.com>',
        'Subject: =?utf-8?Q?Unit_down_at_store_12?=',
        'Date: Mon, 19 Oct 2026 09:00:00 -0600',
        'Content-Type: text/plain',
        '',
        'The ice machine is not making ice.',
      ].join('\r\n');
      expect(toPreviewLines(eml, 14, 'eml')).toEqual([
        'From: Dispatch <dispatch@example.com>',
        'Subject: Unit down at store 12',
        'Date: Mon, 19 Oct 2026 09:00:00 -0600',
        '',
        'The ice machine is not making ice.',
      ]);
    });

    it('shows a contact card and a calendar invite by their fields', () => {
      expect(toPreviewLines('BEGIN:VCARD\nFN:Pat Lee\nTEL;TYPE=cell:555-0100\nEND:VCARD', 14, 'vcf')).toEqual([
        'Pat Lee',
        'Tel: 555-0100',
      ]);
      expect(
        toPreviewLines('BEGIN:VEVENT\nSUMMARY:PM visit\nDTSTART:20261021T090000\nLOCATION:Store 12\nEND:VEVENT', 14, 'ics'),
      ).toEqual(['PM visit', 'Starts: 2026-10-21 09:00', 'At: Store 12']);
    });

    it('strips RTF control words', () => {
      expect(toPreviewLines('{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}\\f0 Hello\\par World}', 14, 'rtf')).toEqual([
        'Hello',
        'World',
      ]);
    });
  });

  describe('decodeText', () => {
    const bytesOf = (text, encoding = 'utf8') => Buffer.from(text, encoding).toString('latin1');

    it('decodes UTF-8 bytes', () => {
      expect(decodeText(bytesOf('Temp 25°C — “ok” 😀'))).toBe('Temp 25°C — “ok” 😀');
    });

    it('drops a character cut by the byte limit instead of failing', () => {
      const degree = bytesOf('Temp 25°C');
      expect(decodeText(degree.slice(0, degree.indexOf('°')))).toBe('Temp 25');
      const emoji = bytesOf('Hi 😀');
      expect(decodeText(emoji.slice(0, emoji.length - 1))).toBe('Hi ');
    });

    it('reads a Latin-1 file as Latin-1', () => {
      expect(decodeText(bytesOf('Café 25°C', 'latin1'))).toBe('Café 25°C');
    });

    it('leaves plain ASCII and empty input unchanged', () => {
      expect(decodeText('Pump 3 serviced')).toBe('Pump 3 serviced');
      expect(decodeText(null)).toBe('');
    });
  });
});
