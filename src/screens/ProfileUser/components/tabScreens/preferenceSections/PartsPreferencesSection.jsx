import React from 'react';
import { View, Text } from 'react-native';
import PartsIcon from '../../../../../assets/Images/parts_Outline.svg';
import { UserMainHeader } from '../../utils/UserMainHeader';
import { PARTS_DROPDOWN_FIELDS, PARTS_TOGGLE_FIELDS } from '../../utils/UserPreferenceFields';
import { PreferenceDropdownField } from './PreferenceDropdownField';
import { PreferenceToggleField } from './PreferenceToggleField';
import { styles } from './PreferenceStyles';
import { useRenamedText } from '../../../../../Hooks/usePageNames';

export const PartsPreferencesSection = ({
  formValues,
  onChange,
  expanded,
  onToggle,
  activeDropdownId,
  onDropDownActive,
}) => {

  const rt = useRenamedText();
  return (
  <View style={styles.section}>
    <UserMainHeader
      Icon={PartsIcon}
      title="Parts Preferences"
      showAdd={false}
      expanded={expanded}
      onToggle={onToggle}
    />
    {expanded && (
      <>
        {PARTS_DROPDOWN_FIELDS.map(field => (
          <PreferenceDropdownField
            key={field.key}
            field={field}
            value={formValues[field.key]}
            onChange={onChange}
            activeDropdownId={activeDropdownId}
            onDropDownActive={onDropDownActive}
          />
        ))}
        <Text style={styles.subheading}>{rt('Adding Parts to Jobs')}</Text>
        {PARTS_TOGGLE_FIELDS.map(field => (
          <PreferenceToggleField key={field.key} field={field} value={formValues[field.key]} onChange={onChange} />
        ))}
      </>
    )}
  </View>
  );
};

export default PartsPreferencesSection;
