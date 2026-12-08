import React, {useEffect, useMemo, useRef, useState} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {Calendar} from 'react-native-calendars';
import moment from 'moment';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {work_order_test_ids} from '../../../../utils/AutomationTestId';

// The month calendar in the Filters sheet: a blue bar with the picked days over
// the month. Tap days to pick them (e.g. the 7th, 14th, 21st and 28th); press
// and hold a day, then tap another, to pick every day between. The sheet's
// Search filters the list by them.

export const CALENDAR_CARD_LABELS = {
  START: 'Start Date',
  END: 'End Date',
  DAYS: 'days',
};

// The bar for days that aren't one run: "4 days: Dec 07, 14, 21, 28" (the
// month again only when it changes).
const listDays = days => {
  let lastMonth = null;
  const parts = days.map(day => {
    const date = moment(day);
    const month = date.format('MMM YYYY');
    const text = month === lastMonth ? date.format('DD') : date.format('MMM DD');
    lastMonth = month;
    return text;
  });
  return `${days.length} ${CALENDAR_CARD_LABELS.DAYS}: ${parts.join(', ')}`;
};

// Every day follows the one before (sorted days).
const isOneRun = days =>
  days.every((day, i) => i === 0 || moment(day).diff(moment(days[i - 1]), 'days') === 1);

const buildDateRange = (start, end) => {
  const dates = [];
  let cursor = moment(start);
  const last = moment(end);
  while (cursor.isSameOrBefore(last, 'day')) {
    dates.push(cursor.format('YYYY-MM-DD'));
    cursor = cursor.add(1, 'day');
  }
  return dates;
};

/** What the calendar opens on: the days the list uses, or today when it uses none. */
export const initialPicks = initialDates =>
  initialDates?.length ? initialDates : [moment().format('YYYY-MM-DD')];

// 'YYYY-MM-DD', once each, in order.
const toDays = dates => [...new Set((dates || []).map(date => moment(date).format('YYYY-MM-DD')))].sort();

/**
 * initialDates: the days the list uses now; onChange(dates): the picked days,
 * each time they change; resetSignal: changes when the sheet's Reset is tapped.
 */
const WoDateCalendar = ({initialDates = [], onChange, resetSignal = 0}) => {
  // The days the list uses; none: today picked (as the list shows today by default).
  const [days, setDays] = useState(() => toDays(initialPicks(initialDates)));
  const [rangeStart, setRangeStart] = useState(null);
  // Opens on the month of the first picked day (e.g. a filter on next month's days).
  const [openMonth] = useState(() => days[0]);
  // Tells the sheet the picked days, each time they change (not on first show).
  const shownRef = useRef(false);
  // The sheet's Reset: back to how it opens with no date filter - today picked.
  const resetRef = useRef(resetSignal);
  useEffect(() => {
    if (resetRef.current === resetSignal) return;
    resetRef.current = resetSignal;
    setDays(initialPicks([]));
    setRangeStart(null);
  }, [resetSignal]);
  useEffect(() => {
    if (!shownRef.current) {
      shownRef.current = true;
      return;
    }
    onChange?.(days);
  }, [days, onChange]);

  // Picked days in blue; days next to each other join into one band.
  const markedDates = useMemo(() => {
    const picked = new Set(days);
    const acc = {};
    days.forEach(day => {
      const prev = moment(day).subtract(1, 'day').format('YYYY-MM-DD');
      const next = moment(day).add(1, 'day').format('YYYY-MM-DD');
      acc[day] = {
        startingDay: !picked.has(prev),
        endingDay: !picked.has(next),
        color: Colors.blue7,
        textColor: Colors.white,
      };
    });
    // The held day, waiting for the range's other end.
    if (rangeStart) {
      acc[rangeStart] = {startingDay: true, endingDay: true, color: Colors.blue7, textColor: Colors.white};
    }
    return acc;
  }, [days, rangeStart]);

  // A tap picks or drops a day; after a press and hold, it picks the range.
  const onDayPress = day => {
    const dateStr = day.dateString;
    if (rangeStart) {
      const [start, end] = [rangeStart, dateStr].sort();
      setDays(prev => [...new Set([...prev, ...buildDateRange(start, end)])].sort());
      setRangeStart(null);
      return;
    }
    setDays(prev => (prev.includes(dateStr) ? prev.filter(d => d !== dateStr) : [...prev, dateStr].sort()));
  };
  // Press and hold: the range's first day (again: cancelled).
  const onDayLongPress = day => {
    const dateStr = day.dateString;
    setRangeStart(prev => (prev === dateStr ? null : dateStr));
  };

  // The bar: first -> last for one day or one run; otherwise the days listed.
  const asList = days.length > 1 && !isOneRun(days);
  const showDate = date => moment(date).format('MMM DD, YYYY');

  return (
    <View style={styles.card}>
      <View style={styles.bar}>
        {asList ? (
          <Text
            testID={work_order_test_ids.work_order_list_filter_start_date}
            style={styles.barText}
            numberOfLines={2}>
            {listDays(days)}
          </Text>
        ) : (
          <>
            <Text
              testID={work_order_test_ids.work_order_list_filter_start_date}
              style={styles.barText}
              numberOfLines={1}>
              {days.length ? showDate(days[0]) : CALENDAR_CARD_LABELS.START}
            </Text>
            <Icon name="arrow-forward" size={theme.iconSize.xs} color={Colors.white} />
            <Text
              testID={work_order_test_ids.work_order_list_filter_end_date}
              style={styles.barText}
              numberOfLines={1}>
              {days.length ? showDate(days[days.length - 1]) : CALENDAR_CARD_LABELS.END}
            </Text>
          </>
        )}
      </View>
      <Calendar
        testID={work_order_test_ids.work_order_list_filter_calendar}
        initialDate={openMonth}
        markedDates={markedDates}
        markingType="period"
        onDayPress={onDayPress}
        onDayLongPress={onDayLongPress}
        hideExtraDays={true}
        theme={{
          selectedDayBackgroundColor: Colors.blue7,
          todayTextColor: Colors.blue7,
          arrowColor: Colors.black3,
          monthTextColor: Colors.black3,
          textMonthFontWeight: 'bold',
          textMonthFontSize: theme.fontSize.sm,
          textDayFontSize: theme.fontSize.xs,
          textDayHeaderFontSize: theme.fontSize.xs,
        }}
      />
    </View>
  );
};

export default React.memo(WoDateCalendar);

const styles = StyleSheet.create({
  // A card: the blue bar over the month.
  card: {
    marginTop: theme.spacing.md,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.sm,
    backgroundColor: Colors.blue7,
  },
  barText: {
    flexShrink: 1,
    color: Colors.white,
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.medium,
  },
});
