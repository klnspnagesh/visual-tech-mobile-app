import React, {useState} from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  Switch,
  useWindowDimensions,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import {scale} from '../../../../utils/Responsive';
import Colors from '../../../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import ClipboardIcon from '../../../../assets/Images/clipboard.svg';
import InvoiceIcon from '../../../../assets/Images/InvoiceFilled.svg';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import BriefCaseIcon from '../../../../assets/Images/BriefCase.svg';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';
import ModalHeader from '../../../../components/molecules/ModalHeader';

const SORT_OPTIONS = ['Date', 'Work Order Number', 'Status', 'Call Type'];

const WORK_TYPE_ICONS = [
  {key: 'task', Icon: ClipboardIcon},
  {key: 'billing', Icon: InvoiceIcon},
  {key: 'technician', Icon: PersonsIcon},
  {key: 'job', Icon: BriefCaseIcon},
  {key: 'schedule', Icon: CalendarIcon},
];

const DropdownField = ({label, value, placeholder, onPress, testID}) => (
  <View style={styles.fieldGroup}>
    <Text style={styles.label}>{label}</Text>
    <Pressable
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      style={styles.dropdown}
      onPress={onPress}>
      <Text style={value ? styles.dropdownValue : styles.placeholder}>
        {value || placeholder}
      </Text>
      <Icon name="chevron-down" size={scale(16)} color={Colors.black3} />
    </Pressable>
  </View>
);

const WoFilterModal = ({visible, onClose, onApply}) => {
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;

  const [selectedSort, setSelectedSort] = useState('Date');
  const [search, setSearch] = useState('');
  const [showAllFilters, setShowAllFilters] = useState(true);
  const [selectedWorkType, setSelectedWorkType] = useState(null);
  const [workType, setWorkType] = useState(null);
  const [callType, setCallType] = useState(null);
  const [status, setStatus] = useState(null);
  const [startDate, setStartDate] = useState(null);
  const [endDate, setEndDate] = useState(null);
  const [activeDateField, setActiveDateField] = useState(null);

  const handleReset = () => {
    setSelectedSort('Date');
    setSearch('');
    setSelectedWorkType(null);
    setWorkType(null);
    setCallType(null);
    setStatus(null);
    setStartDate(null);
    setEndDate(null);
  };

  const handleApply = () => {
    onApply?.({
      sort: selectedSort,
      search,
      showAllFilters,
      workTypeCategory: selectedWorkType,
      workType,
      callType,
      status,
      startDate,
      endDate,
    });
    onClose();
  };

  const handleDateConfirm = date => {
    if (activeDateField === 'start') {
      setStartDate(date);
    } else if (activeDateField === 'end') {
      setEndDate(date);
    }
    setActiveDateField(null);
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={[
            styles.sheetContainer,
            {
              maxHeight: isLandscape ? '95%' : '88%',
              width: '100%',
            },
          ]}>
          <View style={styles.grabber} />

          {/* HEADER */}
          <ModalHeader
            title="Filters"
            onClose={onClose}
            closeTestID={work_order_test_ids.work_order_list_filter_close}
            closeIcon={
              <Icon name="close" size={scale(20)} color={Colors.modalHeaderText} />
            }
            inset={{top: 0, horizontal: scale(16)}}
            radius={0}
            style={styles.modalHeaderBar}
          />
          {/* <View style={styles.header}> */}
          {/*   <Text style={styles.title}>Filters</Text> */}
          {/*   <Pressable */}
          {/*     testID={work_order_test_ids.work_order_list_filter_close} */}
          {/*     accessible={true} */}
          {/*     accessibilityLabel={work_order_test_ids.work_order_list_filter_close} */}
          {/*     onPress={onClose} */}
          {/*     hitSlop={8}> */}
          {/*     <Icon name="close" size={scale(20)} color={Colors.black3} /> */}
              {/* <Icon name="close" size={scale(20)} color={Colors.modalHeaderText} /> */}
          {/*   </Pressable> */}
          {/* </View> */}

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{paddingBottom: scale(20)}}>
            {/* Sort By */}
            <Text style={styles.sectionTitle}>Sort by</Text>
            <View style={styles.chipRow}>
              {SORT_OPTIONS.map(item => (
                <Pressable
                  key={item}
                  testID={work_order_test_ids.work_order_list_filter_sort_option(item)}
                  accessible={true}
                  accessibilityLabel={work_order_test_ids.work_order_list_filter_sort_option(item)}
                  onPress={() => setSelectedSort(item)}
                  style={[styles.chip, selectedSort === item && styles.chipActive]}>
                  <Text
                    style={[
                      styles.chipText,
                      selectedSort === item && styles.chipTextActive,
                    ]}>
                    {item}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Search */}
            <Text style={styles.sectionTitle}>Search</Text>
            <TextInput
              testID={work_order_test_ids.work_order_list_filter_search_input}
              accessible={true}
              accessibilityLabel={work_order_test_ids.work_order_list_filter_search_input}
              value={search}
              onChangeText={setSearch}
              placeholder="Input Value"
              placeholderTextColor={Colors.searchColor}
              style={styles.searchInput}
            />

            {/* Show all filters toggle */}
            <View style={styles.toggleRow}>
              <Text style={styles.toggleLabel}>Show all Filters</Text>
              <Switch
                testID={work_order_test_ids.work_order_list_filter_show_all_toggle}
                accessible={true}
                accessibilityLabel={work_order_test_ids.work_order_list_filter_show_all_toggle}
                value={showAllFilters}
                onValueChange={setShowAllFilters}
                trackColor={{true: Colors.blue7}}
              />
            </View>

            {showAllFilters && (
              <>
                {/* View Work Types */}
                <Text style={styles.sectionTitle}>View Work Types</Text>
                <View style={styles.iconRow}>
                  {WORK_TYPE_ICONS.map(({key, Icon: TypeIcon}) => (
                    <Pressable
                      key={key}
                      testID={work_order_test_ids.work_order_list_filter_work_type_icon(key)}
                      accessible={true}
                      accessibilityLabel={work_order_test_ids.work_order_list_filter_work_type_icon(key)}
                      style={[
                        styles.workTypeIconBtn,
                        selectedWorkType === key && styles.workTypeIconBtnActive,
                      ]}
                      onPress={() =>
                        setSelectedWorkType(prev => (prev === key ? null : key))
                      }>
                      <TypeIcon width={20} height={20} />
                    </Pressable>
                  ))}
                </View>

                <DropdownField
                  label="Work Types"
                  value={workType}
                  placeholder="Select Type"
                  onPress={() => {}}
                  testID={work_order_test_ids.work_order_list_filter_work_types_dropdown}
                />
                <DropdownField
                  label="Call Types"
                  value={callType}
                  placeholder="Select Type"
                  onPress={() => {}}
                  testID={work_order_test_ids.work_order_list_filter_call_types_dropdown}
                />
                <DropdownField
                  label="Status"
                  value={status}
                  placeholder="Select Status"
                  onPress={() => {}}
                  testID={work_order_test_ids.work_order_list_filter_status_dropdown}
                />

                {/* Date range */}
                <View style={styles.dateRangeBar}>
                  <Pressable
                    testID={work_order_test_ids.work_order_list_filter_start_date}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.work_order_list_filter_start_date}
                    style={styles.dateRangeField}
                    onPress={() => setActiveDateField('start')}>
                    <Text style={styles.dateRangeText}>
                      {startDate ? moment(startDate).format('MMM DD, YYYY') : 'Start Date'}
                    </Text>
                  </Pressable>
                  <Icon name="arrow-forward" size={scale(14)} color={Colors.white} />
                  <Pressable
                    testID={work_order_test_ids.work_order_list_filter_end_date}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.work_order_list_filter_end_date}
                    style={styles.dateRangeField}
                    onPress={() => setActiveDateField('end')}>
                    <Text style={styles.dateRangeText}>
                      {endDate ? moment(endDate).format('MMM DD, YYYY') : 'End Date'}
                    </Text>
                  </Pressable>
                  <Pressable
                    testID={work_order_test_ids.work_order_list_filter_date_reset}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.work_order_list_filter_date_reset}
                    onPress={() => { setStartDate(null); setEndDate(null); }}>
                    <Text style={styles.resetLink}>Reset</Text>
                  </Pressable>
                </View>
              </>
            )}
          </ScrollView>

          {/* Search button */}
          <Pressable
            testID={work_order_test_ids.work_order_list_filter_apply}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_list_filter_apply}
            style={styles.applyBtn}
            onPress={handleApply}>
            <Text style={styles.applyText}>Search</Text>
            <Icon name="search" size={scale(16)} color={Colors.black3} style={{marginLeft: scale(8)}} />
          </Pressable>
        </KeyboardAvoidingView>
      </View>

      {activeDateField && (
        <DateTimePickerModal
          isVisible={!!activeDateField}
          mode="date"
          date={
            (activeDateField === 'start' ? startDate : endDate) || new Date()
          }
          onConfirm={handleDateConfirm}
          onCancel={() => setActiveDateField(null)}
        />
      )}
    </Modal>
  );
};

export default React.memo(WoFilterModal);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'flex-end',
  },
  // Keeps the old header's smaller gap above the first section.
  modalHeaderBar: {
    marginBottom: scale(4),
  },
  sheetContainer: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingHorizontal: scale(16),
    paddingTop: scale(8),
  },
  grabber: {
    alignSelf: 'center',
    width: scale(40),
    height: scale(4),
    borderRadius: 2,
    backgroundColor: Colors.gray4,
    marginBottom: scale(8),
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: scale(4),
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the sheet's paddingHorizontal so the red bar runs edge to edge
    // (it stays below the grabber).
    marginHorizontal: -scale(16),
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  },
  title: {
    fontSize: scale(18),
    fontWeight: '700',
    color: Colors.black3,
    // color: Colors.modalHeaderText,
  },
  sectionTitle: {
    marginTop: scale(14),
    marginBottom: scale(8),
    fontSize: scale(14),
    fontWeight: '600',
    color: Colors.black3,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: scale(8),
  },
  chip: {
    paddingVertical: scale(6),
    paddingHorizontal: scale(12),
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.gray4,
  },
  chipActive: {
    backgroundColor: Colors.blue7,
    borderColor: Colors.blue7,
  },
  chipText: {
    fontSize: scale(12),
    color: Colors.black3,
  },
  chipTextActive: {
    color: Colors.white,
  },
  searchInput: {
    height: scale(42),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    paddingHorizontal: scale(10),
    color: Colors.black3,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: scale(16),
  },
  toggleLabel: {
    fontSize: scale(14),
    fontWeight: '600',
    color: Colors.black3,
  },
  iconRow: {
    flexDirection: 'row',
    gap: scale(10),
  },
  workTypeIconBtn: {
    width: scale(40),
    height: scale(40),
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  workTypeIconBtnActive: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.searchbgColor,
  },
  fieldGroup: {
    marginTop: scale(14),
  },
  label: {
    fontSize: scale(12),
    color: Colors.searchColor,
    marginBottom: scale(4),
  },
  dropdown: {
    minHeight: scale(42),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(10),
  },
  dropdownValue: {
    color: Colors.black3,
    fontSize: scale(13),
  },
  placeholder: {
    color: Colors.searchColor,
    fontSize: scale(13),
  },
  dateRangeBar: {
    marginTop: scale(16),
    backgroundColor: Colors.blue7,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(12),
    paddingVertical: scale(10),
  },
  dateRangeField: {
    flexShrink: 1,
  },
  dateRangeText: {
    color: Colors.white,
    fontSize: scale(12),
    fontWeight: '600',
  },
  resetLink: {
    color: Colors.white,
    fontSize: scale(12),
    textDecorationLine: 'underline',
  },
  applyBtn: {
    marginTop: scale(12),
    marginBottom: scale(8),
    minHeight: scale(48),
    borderRadius: 24,
    borderWidth: 1,
    borderColor: Colors.gray4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyText: {
    fontSize: scale(15),
    fontWeight: '600',
    color: Colors.black3,
  },
});
