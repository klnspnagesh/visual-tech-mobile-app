import React from 'react';
import { View } from 'react-native';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import { CUSTOMER_FIELDS, CONTACT_FIELDS } from '../../utils/WarrantyFields';
import SectionHeader from './SectionHeader';
import { styles } from '../../WarrantyStyles';
import { create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';

const CustomerSection = React.memo(function CustomerSection({
  canAddWarrantyCustomer,
  customerExpanded,
  onToggleExpand,
  activeDropdownId,
  customerValues,
  onChange,
  highlightedFields,
  primaryContact,
  onAddCustomer,
}) {
  return (
    <View style={styles.section}>
      <SectionHeader
        Icon={PersonsIcon}
        title="Customer"
        showAdd={canAddWarrantyCustomer}
        onAddPress={onAddCustomer}
        expanded={customerExpanded}
        onToggle={onToggleExpand}
        disabled={Boolean(activeDropdownId)}
      />
      {customerExpanded && CUSTOMER_FIELDS.map(field => (
        <CustomTextInputField
          key={field.key}
          label={field.label}
          required={field.required}
          placeholder={field.placeholder ?? 'Input Value'}
          value={customerValues[field.key] ?? ''}
          onChangeText={val => onChange(field.key, val)}
          keyboardType={field.keyboardType}
          multiline={false}
          editable={field.editable && !activeDropdownId}
          rightIconRequire={field.rightIconRequire}
          LogoComponent={field.LogoComponent}
          errorBorder={highlightedFields.includes(field.key)}
          testID={create_warranty_screen_test_ids.field(field.key)}
        />
      ))}
      {/* {customerExpanded && CONTACT_FIELDS.map(field => (
        <CustomTextInputField
          key={field.key}
          label={field.label}
          placeholder="—"
          value={
            field.key === 'contactName'
              ? (primaryContact.name || `${primaryContact.first_name ?? ''} ${primaryContact.last_name ?? ''}`.trim()) || ''
              : field.key === 'contactPhone'
              ? primaryContact.telephone ?? ''
              : primaryContact.email ?? ''
          }
          onChangeText={() => {}}
          keyboardType={field.keyboardType}
          multiline={false}
          editable={false}
        />
      ))} */}
    </View>
  );
});

export default CustomerSection;
