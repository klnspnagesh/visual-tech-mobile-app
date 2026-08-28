import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch } from 'react-native';
import CustomDropdown from '../../equipment/CustomDropDown';
import PreferencesIcon from '../../../assets/Images/Preferences.svg';
import ChatIcon from '../../../assets/Images/ChatOutline.svg';
import PartsIcon from '../../../assets/Images/parts_Outline.svg';
import LaborIcon from '../../../assets/Images/TimeLog.svg';
import CustomTextInputField from '../../../components/CustomTextInputField';
import Colors from '../../../utils/Colors';
import { FontsFamily, FontsValues } from '../../../utils/Values';
import { SectionHeader } from '../../warranty/CreateWarrantyScreen';
import {
  DATE_RANGE_OPTIONS,
  COLOR_FIELDS,
  SYSTEM_DROPDOWN_FIELDS,
  PARTS_DROPDOWN_FIELDS,
  LABOR_DROPDOWN_FIELDS,
  PARTS_TOGGLE_FIELDS,
  LABOR_TOGGLE_FIELDS,
} from './UserPreferenceFields';

const DEFAULT_FORM_VALUES = {
  dateRange: DATE_RANGE_OPTIONS[0],
  viewMode: null,
  useDefaultColors: true,
  primaryColor: '#4189CD',
  secondaryColor: '#FFFFFF',
  tertiaryColor: '#1A60A3',
  notificationEmail: '',
  notificationPrompt: '',
  partsSearch: null,
  defaultStockLocation: null,
  stockSourcePriority: null,
  lowStock: null,
  timesheetView: null,
  laborTime: null,
  ...Object.fromEntries(PARTS_TOGGLE_FIELDS.map(field => [field.key, false])),
  ...Object.fromEntries(LABOR_TOGGLE_FIELDS.map(field => [field.key, false])),
};

const UserPreferencesScreen = () => {
  const [formValues, setFormValues] = useState(DEFAULT_FORM_VALUES);
  const [systemExpanded, setSystemExpanded] = useState(true);
  const [commsExpanded, setCommsExpanded] = useState(true);
  const [partsExpanded, setPartsExpanded] = useState(true);
  const [laborExpanded, setLaborExpanded] = useState(true);

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  const colorsDisabled = formValues.useDefaultColors;

  const renderDropdownField = field => (
    <View key={field.key}>
      <Text style={styles.fieldLabel}>{field.label}</Text>
      <CustomDropdown
        style={styles.dropdownWrapper}
        placeholderStyle={styles.dropdownPlaceholder}
        selectedTextStyle={styles.dropdownSelectedText}
        iconStyle={styles.dropdownIcon}
        data={field.options}
        labelField="label"
        valueField="value"
        value={formValues[field.key]}
        onChange={item => handleChange(field.key, item)}
        placeholder={field.placeholder}
        renderItem={item => <Text style={styles.dropdownItemText}>{item.label}</Text>}
      />
    </View>
  );

  const renderToggleField = field => (
    <View key={field.key} style={styles.toggleRow}>
      <View style={styles.toggleTextBlock}>
        <Text style={styles.toggleTitle}>{field.title}</Text>
        <Text style={styles.toggleSubtitle}>{field.subtitle}</Text>
      </View>
      <Switch
        value={!!formValues[field.key]}
        onValueChange={val => handleChange(field.key, val)}
        trackColor={{ true: Colors.blue7 }}
      />
    </View>
  );

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={styles.section}>
        <SectionHeader
          Icon={PreferencesIcon}
          title="System Preferences"
          showAdd={false}
          expanded={systemExpanded}
          onToggle={() => setSystemExpanded(v => !v)}
        />
        {systemExpanded && (
          <>
            {SYSTEM_DROPDOWN_FIELDS.map(renderDropdownField)}

            <View style={styles.colorsHeaderRow}>
              <Text style={styles.colorsHeaderTitle}>System Colors</Text>
              <View style={styles.useDefaultColorsRow}>
                <Text style={styles.useDefaultColorsLabel}>Use default colors</Text>
                <Switch
                  value={formValues.useDefaultColors}
                  onValueChange={val => handleChange('useDefaultColors', val)}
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

      <View style={styles.section}>
        <SectionHeader
          Icon={ChatIcon}
          title="Communication Preferences"
          showAdd={false}
          expanded={commsExpanded}
          onToggle={() => setCommsExpanded(v => !v)}
        />
        {commsExpanded && (
          <>
            <CustomTextInputField
              label="Default Workflow notification Email"
              placeholder="Input Value"
              value={formValues.notificationEmail}
              onChangeText={val => handleChange('notificationEmail', val)}
              keyboardType="email-address"
              multiline={false}
            />
            <CustomTextInputField
              label="Default Workflows Notification Prompt"
              placeholder="Hello! Steps XYZ have been completed. Please review Work Order #.work_order_id when you get a chance."
              value={formValues.notificationPrompt}
              onChangeText={val => handleChange('notificationPrompt', val)}
              multiline
            />
          </>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader
          Icon={PartsIcon}
          title="Parts Preferences"
          showAdd={false}
          expanded={partsExpanded}
          onToggle={() => setPartsExpanded(v => !v)}
        />
        {partsExpanded && (
          <>
            {PARTS_DROPDOWN_FIELDS.map(renderDropdownField)}
            <Text style={styles.subheading}>Adding Parts to Jobs</Text>
            {PARTS_TOGGLE_FIELDS.map(renderToggleField)}
          </>
        )}
      </View>

      <View style={styles.section}>
        <SectionHeader
          Icon={LaborIcon}
          title="Labor Preferences"
          showAdd={false}
          expanded={laborExpanded}
          onToggle={() => setLaborExpanded(v => !v)}
        />
        {laborExpanded && (
          <>
            {LABOR_DROPDOWN_FIELDS.map(renderDropdownField)}
            <Text style={styles.subheading}>Reminders</Text>
            {LABOR_TOGGLE_FIELDS.map(renderToggleField)}
          </>
        )}
      </View>
    </ScrollView>
  );
};

export default UserPreferencesScreen;

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
  },
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  fieldLabel: {
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.5,
    color: Colors.black,
    fontSize: FontsValues.SEMIMEDIUM,
    marginVertical: 4,
  },
  dropdownWrapper: {
    marginBottom: 12,
  },
  dropdownPlaceholder: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.Placeholder,
  },
  dropdownSelectedText: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
  },
  dropdownIcon: {
    fontSize: 18,
    color: Colors.gray6,
  },
  dropdownItemText: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
  },
  colorsHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  colorsHeaderTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black,
  },
  useDefaultColorsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  useDefaultColorsLabel: {
    marginRight: 8,
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.black,
  },
  colorFieldWrapper: {
    marginTop: 8,
  },
  colorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  colorBoxDisabled: {
    backgroundColor: Colors.gray6_5,
  },
  colorSwatch: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: Colors.gray5,
    marginRight: 10,
  },
  colorHexText: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black,
  },
  colorHexTextDisabled: {
    color: Colors.gray4,
  },
  subheading: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black,
    textDecorationLine: 'underline',
    marginTop: 10,
    marginBottom: 6,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 8,
  },
  toggleTextBlock: {
    flex: 1,
    paddingRight: 12,
  },
  toggleTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black,
  },
  toggleSubtitle: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.gray3,
    marginTop: 2,
  },
});
