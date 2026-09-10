import React from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {FontsValues, FontsFamily, increaseFontSize} from '../../../utils/Values';
import ListIcon from '../../../assets/Images/list.svg';
import ClipboardIcon from '../../../assets/Images/ClipBoardOutline.svg';
import ContactIcon from '../../../assets/Images/user.svg';
import CustomerIcon from '../../../assets/Images/Persons.svg';
import EquipmentIcon from '../../../assets/Images/equipment.svg';
import {global_search_test_ids} from '../../../utils/AutomationTestId';

const FILTER_OPTIONS = [
  {label: 'All', value: 'all', Icon: ListIcon},
  {label: 'Work Orders', value: 'work_orders', Icon: ClipboardIcon},
  {label: 'Customers', value: 'customers', Icon: CustomerIcon},
  {label: 'Contacts', value: 'contacts', Icon: ContactIcon},
  {label: 'Equipment', value: 'equipment', Icon: EquipmentIcon},
];

const INDIVIDUAL_COUNT = FILTER_OPTIONS.filter(o => o.value !== 'all').length;

const GlobalSearchFilterModal = ({visible, onClose, activeFilters, onToggleFilter, fontSize, dropdownTop}) => {
  if (!visible) return null;

  return (
    <>
      <Pressable
        testID={global_search_test_ids.global_search_filter_backdrop}
        accessible={true}
        accessibilityLabel={global_search_test_ids.global_search_filter_backdrop}
        style={[StyleSheet.absoluteFillObject, styles.backdrop]}
        onPress={onClose}
      />
      <View style={[styles.card, {top: dropdownTop}]}>
        <Text style={styles.title}>Filters</Text>
        {FILTER_OPTIONS.map(opt => {
          const isActive =
            opt.value === 'all'
              ? activeFilters.length === INDIVIDUAL_COUNT
              : activeFilters.includes(opt.value);
          return (
            <Pressable
              key={opt.value}
              testID={global_search_test_ids.global_search_filter_option(opt.value)}
              accessible={true}
              accessibilityLabel={global_search_test_ids.global_search_filter_option(opt.value)}
              onPress={() => onToggleFilter(opt.value)}
              style={styles.pill}>
              <opt.Icon
                width={24}
                height={24}
                color={Colors.black3}
                style={styles.pillIcon}
              />
              <Text style={[styles.pillText(fontSize), styles.pillLabel]}>
                {opt.label}
              </Text>
              <View style={[styles.checkbox, isActive && styles.checkboxActive]}>
                {isActive && <Text style={styles.checkmark}>✓</Text>}
              </View>
            </Pressable>
          );
        })}
      </View>
    </>
  );
};

export default GlobalSearchFilterModal;

const styles = StyleSheet.create({
  backdrop: {
    backgroundColor: Colors.modalbgColor,
  },
  card: {
    position: 'absolute',
    right: 10,
    backgroundColor: Colors.white,
    borderRadius: 12,
    width: '58%',
    padding: 10,
    elevation: 8,
    zIndex: 100,
    shadowColor: Colors.shadowColor,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  title: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingVertical: 5,
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  pillActive: {
    backgroundColor: Colors.blue7,
  },
  pillIcon: {
    marginRight: 8,
  },
  pillLabel: {
    flex: 1,
  },
  pillText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black3,
  }),
  pillTextActive: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.white,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Colors.black3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxActive: {
    borderColor: Colors.blue7,
    backgroundColor: Colors.blue7,
  },
  checkmark: {
    fontSize: 11,
    color: Colors.white,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    lineHeight: 14,
  },
});
