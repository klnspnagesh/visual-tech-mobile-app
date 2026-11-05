import React, { useRef } from 'react';
import { View, Pressable, Text } from 'react-native';
import EqptInfoIcon from '../../../../assets/Images/EqptInfo.svg';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import ClockIcon from '../../../../assets/Images/clock.svg';
import { theme } from '../../../../theme';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';
import SectionHeader from './SectionHeader';
import { styles } from '../../WarrantyStyles';
import { formatDateDisplay, formatTimeDisplay } from '../../utils/WarrantyFields';
import { create_warranty_screen_test_ids } from '../../../../utils/AutomationTestId';

const InfoFieldsSection = React.memo(function InfoFieldsSection({
  infoFields,
  infoExpanded,
  onToggleExpand,
  activeDropdownId,
  setActiveDropdownId,
  // (node) => void: scrolls the opened dropdown into view.
  onDropdownOpen,
  infoValues,
  onChange,
  highlightedFields,
  canEditWarrantyInfo,
  manufacturerOptions,
  accountOptions,
  warrantyTypeOptions,
  loadingManufacturerData,
  onManufacturerSelect,
  onDatePress,
  // { [dateFieldKey]: message } shown under that date (Welbilt date rules).
  fieldErrors,
}) {
  const dropdownRefs = useRef({});

  return (
    <View style={styles.section}>
      <SectionHeader
        Icon={EqptInfoIcon}
        title="Info"
        showAdd={false}
        expanded={infoExpanded}
        onToggle={onToggleExpand}
        disabled={Boolean(activeDropdownId)}
      />
      {infoExpanded && infoFields.map(field =>
        field.type === 'dropdown' ? (
          <CustomSearchDropdown
            key={field.key}
            ref={node => { dropdownRefs.current[field.key] = node; }}
            data={
              field.key === 'manufactureCode' ? manufacturerOptions :
              field.key === 'AccountNumber' ? accountOptions :
              field.key === 'warrantyType' ? warrantyTypeOptions :
              field.data
            }
            dropDownLabel={field.label}
            isRequired={field.required}
            placeholder={
              (field.key === 'AccountNumber' || field.key === 'warrantyType') && loadingManufacturerData
                ? 'Loading...'
                : field.placeholder ?? `Select ${field.label}`
            }
            dropdownNameLabel="name"
            dropdownIdLabel="id"
            dropDownDescription={
              ['warrantyType', 'AccountNumber', 'manufactureCode'].includes(field.key) ? 'description' : undefined
            }
            getDisplayValue={
              field.key === 'AccountNumber' || field.key === 'manufactureCode' ? item => item.name : undefined
            }
            value={infoValues[field.key] ?? ''}
            onItemSelect={
              field.key === 'manufactureCode'
                ? onManufacturerSelect
                : item => onChange(field.key, item.name ?? '')
            }
            onDropDownActive={id => {
              setActiveDropdownId(id);
              if (id) onDropdownOpen?.(dropdownRefs.current[field.key]);
            }}
            activeDropdownId={activeDropdownId}
            setActiveDropdownId={setActiveDropdownId}
            isLabelRequired
            isHighlight={highlightedFields.includes(field.key)}
            isDisabled={
              !canEditWarrantyInfo ||
              ((field.key === 'AccountNumber' || field.key === 'warrantyType') &&
                (!infoValues.manufactureCode || loadingManufacturerData))
            }
          />
        ) : field.type === 'date' ? (
          <Pressable
            key={field.key}
            testID={create_warranty_screen_test_ids.field(field.key)}
            accessible={true}
            accessibilityLabel={create_warranty_screen_test_ids.field(field.key)}
            onPress={() => {
              if (!canEditWarrantyInfo) return;
              onDatePress(field.key, 'date');
            }}
            disabled={Boolean(activeDropdownId)}
          >
            <CustomTextInputField
              label={field.label}
              required={field.required}
              placeholder={field.placeholder ?? 'Select Date'}
              value={formatDateDisplay(infoValues[field.key])}
              onChangeText={() => {}}
              multiline={false}
              editable={false}
              rightIconRequire
              LogoComponent={() => <CalendarIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
              errorBorder={highlightedFields.includes(field.key) || Boolean(fieldErrors?.[field.key])}
            />
            {fieldErrors?.[field.key] ? (
              <Text
                style={styles.fieldErrorText}
                testID={create_warranty_screen_test_ids.field_error(field.key)}
                accessibilityLabel={create_warranty_screen_test_ids.field_error(field.key)}
              >
                {fieldErrors[field.key]}
              </Text>
            ) : null}
          </Pressable>
        ) : field.type === 'time' ? (
          <Pressable
            key={field.key}
            testID={create_warranty_screen_test_ids.field(field.key)}
            accessible={true}
            accessibilityLabel={create_warranty_screen_test_ids.field(field.key)}
            onPress={() => {
              if (!canEditWarrantyInfo) return;
              onDatePress(field.key, 'time');
            }}
            disabled={Boolean(activeDropdownId)}
          >
            <CustomTextInputField
              label={field.label}
              required={field.required}
              placeholder={field.placeholder ?? 'Select Time'}
              value={formatTimeDisplay(infoValues[field.key])}
              onChangeText={() => {}}
              multiline={false}
              editable={false}
              rightIconRequire
              LogoComponent={() => <ClockIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
              errorBorder={highlightedFields.includes(field.key)}
            />
          </Pressable>
        ) : (
          <CustomTextInputField
            key={field.key}
            label={field.label}
            required={field.required}
            placeholder={field.placeholder ?? 'Input Value'}
            value={infoValues[field.key] ?? ''}
            onChangeText={val => onChange(field.key, val)}
            multiline={false}
            editable={canEditWarrantyInfo && !activeDropdownId}
            keyboardType={field.keyboardType}
            errorBorder={highlightedFields.includes(field.key)}
            testID={create_warranty_screen_test_ids.field(field.key)}
          />
        )
      )}
    </View>
  );
});

export default InfoFieldsSection;
