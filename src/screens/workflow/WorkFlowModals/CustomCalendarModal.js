import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  FlatList,
  InteractionManager,
} from 'react-native';
import {
  daysOfMonth,
  daysOfWeek,
  monthsOfYear,
  Varaitions,
} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {HandleModeChange} from '../../../utils/OrientationChange';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {theme} from '../../../theme';


const ITEM_HEIGHT = 40;

const ScrollPicker = ({
  data,
  selectedValue,
  onValueChange,
  type,
  numericUnit,
}) => {
  const listRef = React.useRef(null);
  const isCalendarGrid = type === 'daysOfMonth';

  useEffect(() => {
    if (!isCalendarGrid && listRef.current && data.length > 0) {
      const index = data.findIndex(
        item => item.toString() === selectedValue.toString(),
      );

      if (index !== -1) {
        InteractionManager.runAfterInteractions(() => {
          setTimeout(() => {
            try {
              listRef.current.scrollToIndex({
                index,
                animated: true,
                viewPosition: 0.4,
              });
            } catch (err) {}
          }, 150);
        });
      }
    }
  }, [selectedValue, type]);

  return (
    <FlatList
      ref={listRef}
      data={data}
      keyExtractor={item => item.toString()}
      style={
        numericUnit !== 'Day' ? styles.scrollPicker : styles.dayscrollPicker
      }
      contentContainerStyle={[
        styles.scrollPickerContent,
        isCalendarGrid && styles.gridContent,
      ]}
      showsVerticalScrollIndicator={false}
      scrollEnabled={!isCalendarGrid}
      numColumns={isCalendarGrid ? 7 : 1}
      initialNumToRender={20}
      getItemLayout={
        !isCalendarGrid
          ? (_data, index) => ({
              length: ITEM_HEIGHT,
             offset: ITEM_HEIGHT * index,
              index,
            })
          : undefined
      }
      renderItem={({item}) => (
        <Pressable
          testID={workflow_modal_test_ids.workflow_calendar_picker_item(numericUnit, item)}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_calendar_picker_item(numericUnit, item)}
          onPress={() => onValueChange(item)}
          style={[
            isCalendarGrid && styles.calendarCell,
            selectedValue === item && isCalendarGrid && styles.selectedCell,
          ]}>
          {/* A day number in a fixed-width grid cell shrinks to fit at a large text size. */}
          <Text
            numberOfLines={isCalendarGrid ? 1 : undefined}
            adjustsFontSizeToFit={isCalendarGrid}
            minimumFontScale={0.5}
            style={[
              styles.scrollItem,
              selectedValue === item && styles.scrollItemSelected,
            ]}>
            {item}
          </Text>
        </Pressable>
      )}
      onScrollToIndexFailed={(info) => {
        listRef.current?.scrollToOffset({
          offset: ITEM_HEIGHT * info.index,
          animated: true,
        });
      }}
    />
  );
};

const CustomCalendarModal = ({
  visible,
  onClose,
  onConfirm,
  numericUnit,
  numericType,
  content,
  localDateAndTime,
}) => {
  const currentDate = new Date();
  const currentYear = new Date().getFullYear();
  const currentMonth = monthsOfYear[currentDate.getMonth()];
  const currentDayOfWeek = daysOfWeek[currentDate.getDay()];
  const currentDayOfMonth = currentDate.getDate().toString();

  const [day, setDay] = useState(currentDayOfWeek);
  const [month, setMonth] = useState(currentMonth);
  const [year, setYear] = useState(currentYear.toString());
  const [allDays, setAllDays] = useState(currentDayOfMonth);
  const orientation = HandleModeChange();

  const years = Array.from({length: 200}, (_, i) =>
    (currentYear - 100 + i).toString(),
  );

  const initializeValuesFromContent = (content, numericUnit) => {
    if (content && content !== null) {
      const parts = content.split('/');
      switch (numericUnit) {
        case 'Month/Day/Year':
          setMonth(parts[0]);
          setDay(parts[1]);
          setYear(parts[2]);
          break;
        case 'Day/Month/Year':
          setDay(parts[0]);
          setMonth(parts[1]);
          setYear(parts[2]);
          break;
        case 'Day of the week':
        case 'Day of the week selection':
          setDay(content);
          break;
        case 'Month':
          setMonth(content);
          break;
        case 'Month/Year':
          setMonth(parts[0]);
          setYear(parts[1]);
          break;
        case 'Year':
          setYear(content);
          break;
        case 'Day':
          setAllDays(content);
          break;
        default:
          break;
      }
    } else {
      setYear(currentYear.toString());
      setDay(currentDayOfWeek);
      setMonth(currentMonth);
      setAllDays(currentDayOfMonth);
    }
  };

  useEffect(() => {
    initializeValuesFromContent(content, numericUnit);
  }, [visible, content, numericUnit]);

  return (
    <Modal
      animationType="slide"
      transparent
      visible={visible}
      supportedOrientations={['portrait', 'landscape']}>
      <View style={styles.modalBackdrop}>
        <View
          style={
            numericUnit !== 'Day'
              ? styles.modalContainer
              : styles.daymodalContainer(orientation)
          }>
          {/* <Text style={styles.modalTitle}>{`Select ${numericUnit}`}</Text> */}
          <ModalHeader
            title={`Select ${numericUnit}`}
            centerTitle
            inset={{top: 10, horizontal: 15}}
            radius={12}
            style={styles.modalHeaderBar}
          />
          {/* <View style={styles.header}> */}
          {/*   <Text style={[styles.modalTitle, styles.headerText]}> */}
          {/*     {`Select ${numericUnit}`} */}
          {/*   </Text> */}
          {/* </View> */}
          <View style={styles.pickerRow}>
            {numericUnit === 'Day of the week' ||
            numericUnit === 'Day of the week selection' ? (
              <>
                <ScrollPicker
                  data={daysOfWeek}
                  selectedValue={day}
                  onValueChange={setDay}
                  numericUnit={numericUnit}
                />
              </>
            ) : numericUnit === 'Month' ? (
              <>
                <ScrollPicker
                  data={monthsOfYear}
                  selectedValue={month}
                  onValueChange={setMonth}
                  numericUnit={numericUnit}
                />
              </>
            ) : numericUnit === 'Month/Year' ? (
              <>
                <ScrollPicker
                  data={monthsOfYear}
                  selectedValue={month}
                  onValueChange={setMonth}
                  numericUnit={numericUnit}
                />
                <ScrollPicker
                  data={years}
                  selectedValue={year}
                  onValueChange={setYear}
                  type={'Years'}
                  numericUnit={numericUnit}
                />
              </>
            ) : numericUnit === 'Year' ? (
              <>
                <ScrollPicker
                  data={years}
                  selectedValue={year}
                  onValueChange={setYear}
                  type={'Years'}
                  numericUnit={numericUnit}
                />
              </>
            ) : numericUnit === 'Day' ? (
              <>
                <ScrollPicker
                  data={daysOfMonth}
                  selectedValue={allDays}
                  onValueChange={setAllDays}
                  type={'daysOfMonth'}
                  numericUnit={numericUnit}
                />
              </>
            ) : (
              ''
            )}
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              testID={workflow_modal_test_ids.workflow_calendar_cancel}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_calendar_cancel}
              onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.buttonText}>Cancel</Text>
            </Pressable>
            <Pressable
              testID={workflow_modal_test_ids.workflow_calendar_confirm}
              accessible={true}
              accessibilityLabel={workflow_modal_test_ids.workflow_calendar_confirm}
              onPress={() => {
                onConfirm(allDays, day, month, year);
                onClose();
              }}
              style={styles.confirmButton}>
              <Text style={styles.buttonText}>Done</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default CustomCalendarModal;

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    paddingVertical: 10,
    paddingHorizontal: 15,
    maxHeight: '80%',
  },
  daymodalContainer: orientation => ({
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    paddingVertical: 10,
    paddingHorizontal: 15,
    maxHeight: '80%',
  }),
  modalTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: '600',
    textAlign: 'center',
    // marginBottom: 10,
  },
  // Keeps the old title's gap above the pickers.
  modalHeaderBar: {
    marginBottom: 10,
  },
  // Red header bar, pulled out over the container's padding (paddingVertical
  // 10, paddingHorizontal 15) so it runs edge to edge.
  header: {
    marginTop: -10,
    marginHorizontal: -15,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  pickerRow: {
    flexShrink: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  scrollPicker: {
    flex: 1,
    minHeight: 150,
    marginHorizontal: 2,
  },
  dayscrollPicker: {
    flex: 1,
    marginHorizontal: 2,
  },
  scrollPickerContent: {
    alignItems: 'center',
  },
 scrollItem: {
  height: ITEM_HEIGHT,
  textAlign: 'center',
  textAlignVertical: 'center',
  fontSize: theme.fontSize.base,
  color: '#000',
},
  scrollItemSelected: {
    color: Colors.blue7,
    fontWeight: 'bold',
    fontSize: theme.fontSize.lg,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 'auto',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: Colors.gray3,
    padding: 10,
    marginRight: 5,
    borderRadius: 8,
    alignItems: 'center',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: Colors.blue7,
    padding: 10,
    marginLeft: 5,
    borderRadius: 8,
    alignItems: 'center',
  },
  buttonText: {
    color: 'white',
    fontWeight: '600',
  },
  gridContent: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  calendarCell: {
    width: 40,
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 2,
    borderRadius: 6,
    backgroundColor: '#f2f2f2',
  },
});
