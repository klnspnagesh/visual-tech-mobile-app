import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  FlatList,
  InteractionManager,
  Platform,
} from 'react-native';
import {
  daysOfMonth,
  daysOfWeek,
  monthsOfYear,
  Varaitions,
} from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import {HandleModeChange} from '../../../utils/OrientationChange';

const WINDOWWIDTH = Dimensions.get('window').width;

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
      const index = data.findIndex(item => item === selectedValue);
      if (index !== -1) {
        InteractionManager.runAfterInteractions(() => {
          setTimeout(() => {
            try {
              listRef.current.scrollToIndex({
                index:
                  type === 'Years' ? (index === 0 ? index : index - 1) : index,
                animated: true,
                viewPosition: type === 'Years' ? 2.5 : 0.0, // center item safely
              });
            } catch (error) {
              console.warn('scrollToIndex failed', error);
            }
          }, 50); // small delay to allow layout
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
      {...(!isCalendarGrid && {
        initialNumToRender: data.length,
        getItemLayout: (data, index) => ({
          length: 40,
          offset: 40 * index,
          index,
        }),
      })}
      renderItem={({item}) => (
        <TouchableOpacity
          onPress={() => onValueChange(item)}
          style={[
            isCalendarGrid && styles.calendarCell,
            selectedValue === item && isCalendarGrid && styles.selectedCell,
          ]}>
          <Text
            style={[
              styles.scrollItem,
              selectedValue === item && styles.scrollItemSelected,
            ]}>
            {item}
          </Text>
        </TouchableOpacity>
      )}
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
          <Text style={styles.modalTitle}>{`Select ${numericUnit}`}</Text>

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
            <TouchableOpacity onPress={onClose} style={styles.cancelButton}>
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                onConfirm(allDays, day, month, year);
                onClose();
              }}
              style={styles.confirmButton}>
              <Text style={styles.buttonText}>Done</Text>
            </TouchableOpacity>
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
    maxHeight: 350,
  },
  daymodalContainer: orientation => ({
    backgroundColor: 'white',
    borderRadius: 12,
    width: '90%',
    paddingVertical: 10,
    paddingHorizontal: 15,
    height: orientation === Varaitions.LANDSCAPE ? 250 : 330,
  }),
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 10,
  },
  pickerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  scrollPicker: {
    flex: 1,
    height: 150,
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
    paddingVertical: 9,
    fontSize: 16,
    color: '#000',
  },
  scrollItemSelected: {
    color: Colors.blue7,
    fontWeight: 'bold',
    fontSize: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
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
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    margin: 2,
    borderRadius: 6,
    backgroundColor: '#f2f2f2',
  },
});
