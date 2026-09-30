import React, { useState } from 'react';
import { StyleSheet, ScrollView } from 'react-native';
import { DATE_RANGE_OPTIONS, PARTS_TOGGLE_FIELDS, LABOR_TOGGLE_FIELDS } from '../utils/UserPreferenceFields';
import { SystemPreferencesSection } from './preferenceSections/SystemPreferencesSection';
import { CommunicationPreferencesSection } from './preferenceSections/CommunicationPreferencesSection';
import { PartsPreferencesSection } from './preferenceSections/PartsPreferencesSection';
import { LaborPreferencesSection } from './preferenceSections/LaborPreferencesSection';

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
  const [activeDropdownId, setActiveDropdownId] = useState(null);

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  return (
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <SystemPreferencesSection
        formValues={formValues}
        onChange={handleChange}
        expanded={systemExpanded}
        onToggle={() => setSystemExpanded(v => !v)}
        activeDropdownId={activeDropdownId}
        onDropDownActive={setActiveDropdownId}
      />

      <CommunicationPreferencesSection
        formValues={formValues}
        onChange={handleChange}
        expanded={commsExpanded}
        onToggle={() => setCommsExpanded(v => !v)}
      />

      <PartsPreferencesSection
        formValues={formValues}
        onChange={handleChange}
        expanded={partsExpanded}
        onToggle={() => setPartsExpanded(v => !v)}
        activeDropdownId={activeDropdownId}
        onDropDownActive={setActiveDropdownId}
      />

      <LaborPreferencesSection
        formValues={formValues}
        onChange={handleChange}
        expanded={laborExpanded}
        onToggle={() => setLaborExpanded(v => !v)}
        activeDropdownId={activeDropdownId}
        onDropDownActive={setActiveDropdownId}
      />
    </ScrollView>
  );
};

export default UserPreferencesScreen;

const styles = StyleSheet.create({
  scrollContent: {
    paddingBottom: 32,
  },
});
