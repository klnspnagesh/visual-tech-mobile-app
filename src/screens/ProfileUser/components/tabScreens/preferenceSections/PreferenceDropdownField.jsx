import React from 'react';
import { View, Text } from 'react-native';
import CustomSearchDropdown from '../../../../../components/CustomSearchDropdown';
import { styles } from './PreferenceStyles';
import { useRenamedText } from '../../../../../Hooks/usePageNames';

export const PreferenceDropdownField = ({ field, value, onChange, activeDropdownId, onDropDownActive }) => {

  const rt = useRenamedText();
  return (
  <View style={styles.dropdownWrapper}>
    <Text style={styles.fieldLabel}>{rt(field.label)}</Text>
    <CustomSearchDropdown
      dropDownLabel={field.key}
      data={field.options}
      dropdownNameLabel="label"
      dropdownIdLabel="value"
      value={value?.label ?? ''}
      onItemSelect={item => onChange(field.key, item)}
      placeholder={rt(field.placeholder)}
      activeDropdownId={activeDropdownId}
      onDropDownActive={onDropDownActive}
      setActiveDropdownId={onDropDownActive}
    />
  </View>
  );
};

export default PreferenceDropdownField;
