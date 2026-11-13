/**
 * Labor "Total Hours" counts an open record up to "now" and ticks every second
 * while it does. These tests pin when the total is running (an open record at the
 * latest start time, not a clock-out) and that the text only ticks then.
 *
 * Stored times use the app's convention: local wall-clock time written as UTC
 * (see nowInStoredTimeConvention), so the system time below is set in local time.
 */
import React from 'react';
import ReactTestRenderer, {act} from 'react-test-renderer';
import {
  calculateTotalSeconds,
  findOpenItem,
  formatHM,
  hasOpenRecord,
} from '../src/screens/Labors/laborTotals';
import LaborTotalHoursText from '../src/screens/Labors/LaborTotalHoursText';

const at = (hh, mm, ss = 0) =>
  `2026-11-13T${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}.000Z`;

const closed = (start, end, status = 'Working') => ({start_time: start, end_time: end, status});
const open = (start, status = 'Working') => ({start_time: start, end_time: null, status});

beforeEach(() => {
  jest.useFakeTimers();
  // 10:00:00 local == at(10, 0) in the stored convention
  jest.setSystemTime(new Date(2026, 10, 13, 10, 0, 0));
});

afterEach(() => {
  jest.useRealTimers();
});

describe('findOpenItem / hasOpenRecord', () => {
  it('returns the record at the latest start time that has no end time', () => {
    const running = open(at(9, 30));
    const items = [closed(at(8, 0), at(9, 30)), running];
    expect(findOpenItem(items)).toBe(running);
    expect(hasOpenRecord(items)).toBe(true);
  });

  it('is not running when the latest record is a clock out', () => {
    const items = [closed(at(8, 0), at(9, 30)), open(at(9, 30), 'Clock Out')];
    expect(findOpenItem(items)).toBeNull();
    expect(hasOpenRecord(items)).toBe(false);
  });

  it('is not running when a clock out shares the latest start time', () => {
    const items = [open(at(9, 30), 'Working'), open(at(9, 30), ' clock out ')];
    expect(hasOpenRecord(items)).toBe(false);
  });

  it('finds the open record when a closed one shares the latest start time', () => {
    const running = open(at(9, 30));
    const items = [closed(at(9, 30), at(9, 30), 'Clock In'), running];
    expect(findOpenItem(items)).toBe(running);
  });

  it('ignores an open record that is not the latest', () => {
    const items = [open(at(8, 0)), closed(at(9, 0), at(9, 30))];
    expect(hasOpenRecord(items)).toBe(false);
  });

  it('handles empty input', () => {
    expect(hasOpenRecord([])).toBe(false);
    expect(hasOpenRecord(undefined)).toBe(false);
  });
});

describe('calculateTotalSeconds', () => {
  it('counts the open record up to now', () => {
    const items = [closed(at(8, 0), at(9, 0)), open(at(9, 30))];
    // 1h closed + 30m open
    expect(calculateTotalSeconds(items)).toBe(5400);
  });

  it('does not add now when the latest record is a clock out', () => {
    const items = [closed(at(8, 0), at(9, 0)), open(at(9, 30), 'Clock Out')];
    expect(calculateTotalSeconds(items)).toBe(3600);
  });
});

describe('LaborTotalHoursText', () => {
  const textOf = renderer => renderer.root.findByType(require('react-native').Text).props.children;

  const render = props => {
    let renderer;
    act(() => {
      renderer = ReactTestRenderer.create(<LaborTotalHoursText {...props} />);
    });
    return renderer;
  };

  const advance = ms => {
    act(() => {
      jest.advanceTimersByTime(ms);
    });
  };

  it('ticks every second while a record is open', () => {
    const renderer = render({items: [open(at(9, 0))]});
    expect(textOf(renderer)).toBe('01:00:00');
    advance(1000);
    expect(textOf(renderer)).toBe('01:00:01');
    advance(2000);
    expect(textOf(renderer)).toBe('01:00:03');
  });

  it('stays fixed after a clock out', () => {
    const renderer = render({items: [closed(at(8, 0), at(9, 0)), open(at(9, 0), 'Clock Out')]});
    expect(textOf(renderer)).toBe('01:00:00');
    advance(5000);
    expect(textOf(renderer)).toBe('01:00:00');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('shows the baseline without ticking when one is set', () => {
    const renderer = render({items: [open(at(9, 0))], baselineSeconds: 120});
    expect(textOf(renderer)).toBe('00:02:00');
    advance(5000);
    expect(textOf(renderer)).toBe('00:02:00');
    expect(jest.getTimerCount()).toBe(0);
  });

  it('does not run a timer while disabled', () => {
    render({items: [open(at(9, 0))], enabled: false});
    expect(jest.getTimerCount()).toBe(0);
  });

  it('stops ticking once the data shows a clock out', () => {
    const renderer = render({items: [open(at(9, 0))]});
    expect(jest.getTimerCount()).toBe(1);
    act(() => {
      renderer.update(
        <LaborTotalHoursText items={[closed(at(9, 0), at(10, 0)), open(at(10, 0), 'Clock Out')]} />,
      );
    });
    expect(jest.getTimerCount()).toBe(0);
    expect(textOf(renderer)).toBe('01:00:00');
  });

  it('accepts a custom format, e.g. HH:MM, and moves on at the minute', () => {
    const renderer = render({items: [open(at(9, 0))], format: formatHM});
    expect(textOf(renderer)).toBe('01:00');
    advance(59000);
    expect(textOf(renderer)).toBe('01:00');
    advance(1000);
    expect(textOf(renderer)).toBe('01:01');
  });
});
