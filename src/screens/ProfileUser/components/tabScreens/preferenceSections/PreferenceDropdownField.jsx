import React from 'react';
import { View, Text } from 'react-native';
import CustomSearchDropdown from '../../../../../components/CustomSearchDropdown';
import { styles } from './PreferenceStyles';

export const PreferenceDropdownField = ({ field, value, onChange, activeDropdownId, onDropDownActive }) => (
  <View style={styles.dropdownWrapper}>
    <Text style={styles.fieldLabel}>{field.label}</Text>
    <CustomSearchDropdown
      dropDownLabel={field.key}
      data={field.options}
      dropdownNameLabel="label"
      dropdownIdLabel="value"
      value={value?.label ?? ''}
      onItemSelect={item => onChange(field.key, item)}
      placeholder={field.placeholder}
      activeDropdownId={activeDropdownId}
      onDropDownActive={onDropDownActive}
      setActiveDropdownId={onDropDownActive}
    />
  </View>
);

export default PreferenceDropdownField;
