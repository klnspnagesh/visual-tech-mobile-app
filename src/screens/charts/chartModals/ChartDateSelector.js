import React, {useCallback, useState} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';

import {theme} from '../../../theme';
import { scale } from '../../../utils/Responsive';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CancelIcon from '../../../assets/Images/CloseMain.svg';
import SaveIcon from '../../../assets/Images/save.svg';
import Colors from '../../../utils/Colors';
import {charts_test_ids} from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const formatDisplay = date => {
  if (!date) return 'MM/DD/YYYY';
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
};

const ChartDateSelector = ({
  visible,
  fromDate,
  toDate,
  specificDates = [],
  onApply,
  onClose,
  fontSize,
}) => {
  const [localFrom, setLocalFrom] = useState(fromDate ?? null);
  const [localTo, setLocalTo] = useState(toDate ?? null);
  const [localSpecificDates, setLocalSpecificDates] = useState(specificDates ?? []);
  const [activePicker, setActivePicker] = useState(null); // 'from' | 'to' | 'specific'
  const [dateError, setDateError] = useState(null);

  const handlePickerConfirm = useCallback(
    date => {
      // Normalize to local noon to prevent UTC midnight from shifting the date
      // across a day boundary in UTC+ timezones (e.g. May 20 UTC → May 21 local)
      const normalized = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12, 0, 0);
      switch (activePicker) {
        case 'from':
          setLocalFrom(normalized);
          setLocalSpecificDates([]);
          setDateError(localTo && normalized > localTo ? 'From date should not exceed To date.' : null);
          break;
        case 'to':
          setLocalTo(normalized);
          setLocalSpecificDates([]);
          setDateError(localFrom && localFrom > normalized ? 'From date should not exceed To date.' : null);
          break;
        case 'specific': {
          const formatted = formatDisplay(normalized);
          setLocalFrom(null);
          setLocalTo(null);
          setDateError(null);
          setLocalSpecificDates(prev => {
            const alreadyExists = prev.some(d => formatDisplay(d) === formatted);
            if (alreadyExists) return prev;
            return [...prev, normalized];
          });
          break;
        }
      }
      setActivePicker(null);
    },
    [activePicker, localFrom, localTo],
  );

  const handlePickerCancel = useCallback(() => setActivePicker(null), []);

  const removeSpecificDate = useCallback(index => {
    setLocalSpecificDates(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleReset = useCallback(() => {
    setLocalFrom(null);
    setLocalTo(null);
    setLocalSpecificDates([]);
    setDateError(null);
  }, []);

  const handleClose = useCallback(() => {
    setLocalFrom(fromDate ?? null);
    setLocalTo(toDate ?? null);
    setLocalSpecificDates(specificDates ?? []);
    setDateError(null);
    onClose();
  }, [onClose, fromDate, toDate, specificDates]);

  const handleSave = useCallback(() => {
    if (localFrom && localTo && localFrom > localTo) {
      setDateError('From date should not exceed To date.');
      return;
    }
    let type;
    if (localSpecificDates.length > 0) {
      type = 'specificdate';
    } else if (localFrom || localTo) {
      type = 'daterange';
    } else {
      type = 'initial';
    }
    onApply(type, localFrom, localTo, localSpecificDates);
  }, [onApply, localFrom, localTo, localSpecificDates]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={handleClose}>
      <View style={styles.backdrop}>
        <View style={styles.container}>
          {/* Header */}
          <ModalHeader
            title="Date Range Selection"
            onClose={handleClose}
            closeTestID={charts_test_ids.chart_date_selector_close}
            radius={12}
            style={styles.headerBar}
          />
          {/* <View style={styles.header}> */}
          {/*   <Text style={styles.headerTitle(fontSize)}>Date Range Selection</Text> */}
          {/*   <Pressable */}
          {/*     testID={charts_test_ids.chart_date_selector_close} */}
          {/*     accessible={true} */}
          {/*     accessibilityLabel={charts_test_ids.chart_date_selector_close} */}
          {/*     onPress={handleClose} hitSlop={8}> */}
          {/*     <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
          {/*   </Pressable> */}
          {/* </View> */}

          {/* Body: scrolls when large text makes it taller than the screen */}
          <ScrollView style={styles.bodyScroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
            {/* From / To inputs */}
            <View style={styles.dateRow}>
              <View style={styles.dateCol}>
                <Text style={styles.fieldLabel(fontSize)}>From</Text>
                <Pressable
                  testID={charts_test_ids.chart_date_selector_from}
                  accessible={true}
                  accessibilityLabel={charts_test_ids.chart_date_selector_from}
                  style={styles.dateInput}
                  onPress={() => setActivePicker('from')}>
                  <Text style={styles.dateValue(fontSize, !localFrom)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                    {formatDisplay(localFrom)}
                  </Text>
                  <MaterialIcons name="calendar-today" size={theme.iconSize.xs} />
                </Pressable>
              </View>

              <View style={styles.dateCol}>
                <Text style={styles.fieldLabel(fontSize)}>To</Text>
                <Pressable
                  testID={charts_test_ids.chart_date_selector_to}
                  accessible={true}
                  accessibilityLabel={charts_test_ids.chart_date_selector_to}
                  style={styles.dateInput}
                  onPress={() => setActivePicker('to')}>
                  <Text style={styles.dateValue(fontSize, !localTo)} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
                    {formatDisplay(localTo)}
                  </Text>
                  <MaterialIcons name="calendar-today" size={theme.iconSize.xs} />
                </Pressable>
              </View>
            </View>

            {dateError ? (
              <Text style={styles.errorText(fontSize)}>{dateError}</Text>
            ) : null}

            {/* Specific / Multiple Dates */}
            <View style={styles.specificSection}>
              <Text style={styles.fieldLabel(fontSize)}>Specific Dates</Text>
              <View style={styles.specificInputBox}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipsContainer}>
                  {localSpecificDates.length === 0 ? (
                    <Text style={styles.placeholderText(fontSize)}>MM/DD/YYYY</Text>
                  ) : (
                    localSpecificDates.map((date, index) => (
                      <View key={index} style={styles.dateChip}>
                        <Text style={styles.dateChipText(fontSize)}>
                          {formatDisplay(date)}
                        </Text>
                        <Pressable
                          testID={charts_test_ids.chart_date_selector_remove_chip(index)}
                          accessible={true}
                          accessibilityLabel={charts_test_ids.chart_date_selector_remove_chip(index)}
                          onPress={() => removeSpecificDate(index)}
                          hitSlop={6}>
                          <CloseIcon width={theme.iconSize.px14} height={theme.iconSize.px14} />
                        </Pressable>
                      </View>
                    ))
                  )}
                </ScrollView>
                <Pressable
                  testID={charts_test_ids.chart_date_selector_open_calendar}
                  accessible={true}
                  accessibilityLabel={charts_test_ids.chart_date_selector_open_calendar}
                  style={styles.calendarBtn}
                  onPress={() => setActivePicker('specific')}
                  hitSlop={6}>
                  <MaterialIcons name="calendar-today" size={theme.iconSize.xs} />
                </Pressable>
              </View>
            </View>
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <Pressable
              testID={charts_test_ids.chart_date_selector_reset}
              accessible={true}
              accessibilityLabel={charts_test_ids.chart_date_selector_reset}
              style={styles.resetBtn} onPress={handleReset}>
              <Text style={styles.resetText(fontSize)}>Reset</Text>
              <MaterialIcons name="refresh" size={theme.iconSize.xs} color={Colors.blue7} />
            </Pressable>

            <View style={styles.footerRight}>
              <Pressable
                testID={charts_test_ids.chart_date_selector_cancel}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_date_selector_cancel}
                style={styles.cancelBtn} onPress={handleClose}>
                <Text style={styles.cancelText(fontSize)}>Cancel</Text>
                <CancelIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
              <Pressable
                testID={charts_test_ids.chart_date_selector_save}
                accessible={true}
                accessibilityLabel={charts_test_ids.chart_date_selector_save}
                style={styles.saveBtn} onPress={handleSave}>
                <Text style={styles.saveText(fontSize)}>Save</Text>
                <SaveIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
            </View>
          </View>
        </View>
      </View>

      <DateTimePickerModal
        isVisible={activePicker !== null}
        mode="date"
        date={
          activePicker === 'from'
            ? (localFrom ?? new Date())
            : activePicker === 'to'
            ? (localTo ?? new Date())
            : new Date()
        }
        onConfirm={handlePickerConfirm}
        onCancel={handlePickerCancel}
      />
    </Modal>
  );
};

export default ChartDateSelector;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: Colors.white,
    borderRadius: 12,
    width: '88%',
    maxWidth: 420,
    maxHeight: '90%',
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1.5,
    borderBottomColor: Colors.gray5,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  // ModalHeader override: keep the old header's padding, no gap below.
  headerBar: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 0,
  },
  headerTitle: fontSize => ({
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
    color: Colors.black,
    // color: Colors.modalHeaderText,
  }),
  bodyScroll: {
    flexGrow: 0,
  },
  body: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  dateRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 14,
  },
  dateCol: {
    flex: 1,
  },
  fieldLabel: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray10,
    marginBottom: 4,
  }),
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  dateValue: (fontSize, isPlaceholder) => ({
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: isPlaceholder ? Colors.gray10 : Colors.black,
  }),
  errorText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.red,
    marginBottom: 8,
  }),
  specificSection: {
    marginBottom: 14,
  },
  specificInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    minHeight: 38,
  },
  chipsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexGrow: 1,
  },
  placeholderText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray10,
  }),
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 6,
  },
  dateChipText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
  }),
  calendarBtn: {
    paddingLeft: 8,
  },
  footer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.gray5,
  },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  resetText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
  }),
  footerRight: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: scale(6),
    borderRadius: 6,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
  },
  cancelText: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.black2,
  }),
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: scale(6),
    borderRadius: 6,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
    paddingHorizontal: scale(10),
  },
  saveText: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    letterSpacing: 0.5,
    color: Colors.black2,
  }),
});
