import React, {useMemo, useState} from 'react';
import {
  Modal,
  View,
  StyleSheet,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import {Calendar} from 'react-native-calendars';
import moment from 'moment';
import Icon from 'react-native-vector-icons/Ionicons';
import {scale} from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import {work_order_test_ids} from '../../../../utils/AutomationTestId';
import DynamicButton from '../../../../components/DynamicButton';
import DynamicButtonGroup from '../../../../components/molecules/DynamicButtonGroup';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import {useThemeColors} from '../../../../theme';
import ResetIcon from '../../../../assets/Images/Refresh.svg';
import ApplyIcon from '../../../../assets/Images/CheckmarkFilled.svg';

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

const getDefaultPeriods = () => {
  const today = moment().format('YYYY-MM-DD');
  return [{start: today, end: today}];
};

const WoCalendarModal = ({visible, onClose, onApply, initialDates = []}) => {
  const {width, height} = useWindowDimensions();
  const themeColors = useThemeColors();
  const isLandscape = width > height;


  const [isApplying, setIsApplying] = useState(false);

  const [periods, setPeriods] = useState(() =>
    initialDates.length
      ? [...new Set(initialDates.map(date => moment(date).format('YYYY-MM-DD')))]
          .sort()
          .map(date => ({start: date, end: date}))
      : getDefaultPeriods(),
  );

  const markedDates = useMemo(() => {
    return periods.reduce((acc, period) => {
      const {start, end} = period;
      if (!end) {
        acc[start] = {
          startingDay: true,
          endingDay: true,
          color: Colors.blue7,
          textColor: Colors.white,
        };
        return acc;
      }
      const days = buildDateRange(start, end);
      days.forEach((date, index) => {
        acc[date] = {
          startingDay: index === 0,
          endingDay: index === days.length - 1,
          color: Colors.blue7,
          textColor: Colors.white,
        };
      });
      return acc;
    }, {});
  }, [periods]);

  const onDayPress = day => {
    const dateStr = day.dateString;

    setPeriods(prev => {
      const last = prev[prev.length - 1];

      if (last && !last.end) {
        if (dateStr === last.start) {
          return prev.slice(0, -1);
        }
        const start = moment(dateStr).isBefore(last.start) ? dateStr : last.start;
        const end = moment(dateStr).isBefore(last.start) ? last.start : dateStr;
        return [...prev.slice(0, -1), {start, end}];
      }

      const existingIndex = prev.findIndex(p =>
        moment(dateStr).isBetween(p.start, p.end, 'day', '[]'),
      );
      if (existingIndex !== -1) {
        return prev.filter((_, i) => i !== existingIndex);
      }

      return [...prev, {start: dateStr, end: null}];
    });
  };

  const handleReset = () => setPeriods(getDefaultPeriods());

  const totalSelectedDays = useMemo(
    () =>
      periods.reduce((count, period) => {
        if (!period.end) {
          return count + 1;
        }
        return count + buildDateRange(period.start, period.end).length;
      }, 0),
    [periods],
  );

  const handleApply = async () => {
    const dates = [
      ...new Set(
        periods.flatMap(period =>
          period.end ? buildDateRange(period.start, period.end) : [period.start],
        ),
      ),
    ].sort();
    try {
      setIsApplying(true);

      await onApply?.(dates);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View
          style={[
            styles.sheetContainer,
            {maxHeight: isLandscape ? '95%' : '80%', width: '100%'},
          ]}>
          {/* <View style={styles.grabber} /> */}

          {/* The bar is the sheet's top edge (same corners as the sheet); the
              drag handle is drawn on it below. */}
          <ModalHeader
            title="Select Dates"
            onClose={onClose}
            closeDisabled={isApplying}
            closeTestID={work_order_test_ids.work_order_list_calendar_close}
            closeIcon={
              <Icon name="close" size={scale(20)} color={isApplying ? Colors.gray4 : Colors.modalHeaderText} />
            }
            // inset={{top: 0, horizontal: scale(16)}}
            // radius={0}
            inset={{top: scale(8), horizontal: scale(16)}}
            radius={16}
            style={styles.modalHeaderBar}
          />
          <View
            pointerEvents="none"
            style={[styles.dragHandle, {backgroundColor: themeColors.headerText}]}
          />

          <View style={styles.calendarWrapper}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Calendar
                markedDates={markedDates}
                markingType="period"
                onDayPress={onDayPress}
                theme={{
                  selectedDayBackgroundColor: Colors.blue7,
                  todayTextColor: Colors.blue7,
                  arrowColor: Colors.blue7,
                }}
              />
            </ScrollView>
          </View>

          <DynamicButtonGroup style={styles.footer}>
            <DynamicButton
              testID={work_order_test_ids.work_order_list_calendar_reset}
              title="Reset"
              Icon={ResetIcon}
              onPress={handleReset}
              disabled={isApplying}
            />
            <DynamicButton
              testID={work_order_test_ids.work_order_list_calendar_apply}
              title={`Apply${totalSelectedDays > 0 ? ` (${totalSelectedDays})` : ''}`}
              Icon={ApplyIcon}
              onPress={handleApply}
              loading={isApplying}
            />
          </DynamicButtonGroup>
        </View>
      </View>
    </Modal>
  );
};

export default React.memo(WoCalendarModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  sheetContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: scale(16),
    paddingTop: scale(8),
    paddingBottom: scale(16),
  },
  modalHeaderBar: {
    // Room above the title for the drag handle.
    paddingTop: scale(14),
  },
  // Sits on the header bar, in its text colour (set inline).
  dragHandle: {
    position: 'absolute',
    top: scale(6),
    left: '50%',
    marginLeft: -20,
    width: 40,
    height: 4,
    borderRadius: 2,
    opacity: 0.6,
  },
  grabber: {
    alignSelf: 'center',
    width: scale(40),
    height: scale(4),
    borderRadius: 2,
    backgroundColor: Colors.gray4,
    marginBottom: scale(8),
  },
  title: {
    fontSize: scale(18),
    fontWeight: '700',
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    flexShrink: 1,
  },
  calendarWrapper: {
    flexShrink: 1,
  },
  footer: {
    marginTop: 10,
    flexShrink: 0,
  },
});
