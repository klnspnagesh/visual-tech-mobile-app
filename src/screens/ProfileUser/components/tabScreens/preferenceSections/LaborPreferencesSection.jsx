import React from 'react';
import { View, Text } from 'react-native';
import LaborIcon from '../../../../../assets/Images/TimeLog.svg';
import { UserMainHeader } from '../../utils/UserMainHeader';
import { LABOR_DROPDOWN_FIELDS, LABOR_TOGGLE_FIELDS } from '../../utils/UserPreferenceFields';
import { PreferenceDropdownField } from './PreferenceDropdownField';
import { PreferenceToggleField } from './PreferenceToggleField';
import { styles } from './PreferenceStyles';

export const LaborPreferencesSection = ({
  formValues,
  onChange,
  expanded,
  onToggle,
  activeDropdownId,
  onDropDownActive,
}) => (
  <View style={styles.section}>
    <UserMainHeader
      Icon={LaborIcon}
      title="Labor Preferences"
      showAdd={false}
      expanded={expanded}
      onToggle={onToggle}
    />
    {expanded && (
      <>
        {LABOR_DROPDOWN_FIELDS.map(field => (
          <PreferenceDropdownField
            key={field.key}
            field={field}
            value={formValues[field.key]}
            onChange={onChange}
            activeDropdownId={activeDropdownId}
            onDropDownActive={onDropDownActive}
          />
        ))}
        <Text style={styles.subheading}>Reminders</Text>
        {LABOR_TOGGLE_FIELDS.map(field => (
          <PreferenceToggleField key={field.key} field={field} value={formValues[field.key]} onChange={onChange} />
        ))}
      </>
    )}
  </View>
);

export default LaborPreferencesSection;
