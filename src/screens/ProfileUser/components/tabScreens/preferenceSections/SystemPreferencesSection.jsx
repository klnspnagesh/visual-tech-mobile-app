import React from 'react';
import { View, Text, Switch } from 'react-native';
import PreferencesIcon from '../../../../../assets/Images/Preferences.svg';
import Colors from '../../../../../utils/Colors';
import { UserMainHeader } from '../../utils/UserMainHeader';
import { SYSTEM_DROPDOWN_FIELDS, COLOR_FIELDS } from '../../utils/UserPreferenceFields';
import { PreferenceDropdownField } from './PreferenceDropdownField';
import { styles } from './PreferenceStyles';

export const SystemPreferencesSection = ({
  formValues,
  onChange,
  expanded,
  onToggle,
  activeDropdownId,
  onDropDownActive,
}) => {
  const colorsDisabled = formValues.useDefaultColors;

  return (
    <View style={styles.section}>
      <UserMainHeader
        Icon={PreferencesIcon}
        title="System Preferences"
        showAdd={false}
        expanded={expanded}
        onToggle={onToggle}
      />
      {expanded && (
        <>
          {SYSTEM_DROPDOWN_FIELDS.map(field => (
            <PreferenceDropdownField
              key={field.key}
              field={field}
              value={formValues[field.key]}
              onChange={onChange}
              activeDropdownId={activeDropdownId}
              onDropDownActive={onDropDownActive}
            />
          ))}

          <View style={styles.colorsHeaderRow}>
            <Text style={styles.colorsHeaderTitle}>System Colors</Text>
            <View style={styles.useDefaultColorsRow}>
              <Text style={styles.useDefaultColorsLabel}>Use default colors</Text>
              <Switch
                value={formValues.useDefaultColors}
                onValueChange={val => onChange('useDefaultColors', val)}
                trackColor={{ true: Colors.blue7 }}
              />
            </View>
          </View>

          {COLOR_FIELDS.map(field => (
            <View key={field.key} style={styles.colorFieldWrapper}>
              <Text style={styles.fieldLabel}>{field.label}</Text>
              <View style={[styles.colorBox, colorsDisabled && styles.colorBoxDisabled]}>
                <View style={[styles.colorSwatch, { backgroundColor: formValues[field.key] }]} />
                <Text style={[styles.colorHexText, colorsDisabled && styles.colorHexTextDisabled]}>
                  {formValues[field.key]}
                </Text>
              </View>
            </View>
          ))}
        </>
      )}
    </View>
  );
};

export default SystemPreferencesSection;
