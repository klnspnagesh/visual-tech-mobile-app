import React, { useEffect, useRef, useState } from 'react';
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

const isAwaitingDependency = (field, infoValues) =>
  Boolean(field.dependsOn) && !infoValues[field.dependsOn];

const getFieldLabel = (infoFields, key) =>
  infoFields.find(f => f.key === key)?.label ?? key;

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
  // { [fieldKey]: message } shown under that field (Welbilt date rules, serial validation).
  fieldErrors,
  // { [fieldKey]: { status: 'checking' | 'valid', message } } shown under that field.
  fieldStatuses,
  onFieldBlur,
}) {
  // Keys of locked fields the user has tapped; their hint shows from then on.
  const [dependencyHintKeys, setDependencyHintKeys] = useState([]);
  // Once a field unlocks, forget its tap, so clearing the dependency later
  // doesn't show the hint again before the next tap.
  useEffect(() => {
    setDependencyHintKeys(prev => {
      const next = prev.filter(key => {
        const field = infoFields.find(f => f.key === key);
        return field && isAwaitingDependency(field, infoValues);
      });
      return next.length === prev.length ? prev : next;
    });
  }, [infoFields, infoValues]);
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
          // The error sits beside the field, not inside it: an accessible
          // Pressable hides what it wraps (and its testID) from iOS automation.
          <View key={field.key}>
          <Pressable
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
          </Pressable>
            {fieldErrors?.[field.key] ? (
              <Text
                style={styles.fieldErrorText}
                testID={create_warranty_screen_test_ids.field_error(field.key)}
                accessibilityLabel={create_warranty_screen_test_ids.field_error(field.key)}
              >
                {fieldErrors[field.key]}
              </Text>
            ) : null}
          </View>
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
          // Locked fields swallow the tap and show their hint (see dependsOn in WarrantyFields.jsx).
          // accessible={false} keeps the input, error and hint (and their testIDs)
          // visible to Appium/VoiceOver on iOS instead of grouping them under this.
          <Pressable
            key={field.key}
            accessible={false}
            disabled={!canEditWarrantyInfo || Boolean(activeDropdownId) || !isAwaitingDependency(field, infoValues)}
            onPress={() => setDependencyHintKeys(prev => (prev.includes(field.key) ? prev : [...prev, field.key]))}
          >
            <CustomTextInputField
              label={field.label}
              required={field.required}
              placeholder={field.placeholder ?? 'Input Value'}
              value={infoValues[field.key] ?? ''}
              onChangeText={val => onChange(field.key, val)}
              onBlur={onFieldBlur ? () => onFieldBlur(field.key) : undefined}
              multiline={false}
              editable={canEditWarrantyInfo && !activeDropdownId && !isAwaitingDependency(field, infoValues)}
              // A non-editable TextInput still takes the touch, so drop pointer
              // events while locked to let the tap reach the Pressable above.
              isDisabled={isAwaitingDependency(field, infoValues)}
              keyboardType={field.keyboardType}
              errorBorder={highlightedFields.includes(field.key) || Boolean(fieldErrors?.[field.key])}
              testID={create_warranty_screen_test_ids.field(field.key)}
            />
            {fieldErrors?.[field.key] ? (
              <Text
                style={styles.fieldErrorText}
                testID={create_warranty_screen_test_ids.field_error(field.key)}
                accessibilityLabel={create_warranty_screen_test_ids.field_error(field.key)}
              >
                {fieldErrors[field.key]}
              </Text>
            ) : fieldStatuses?.[field.key] ? (
              <Text
                style={fieldStatuses[field.key].status === 'valid' ? styles.fieldValidText : styles.fieldCheckingText}
                testID={create_warranty_screen_test_ids.field_validation_status(field.key)}
                accessibilityLabel={create_warranty_screen_test_ids.field_validation_status(field.key)}
              >
                {fieldStatuses[field.key].message}
              </Text>
            ) : null}
            {canEditWarrantyInfo && isAwaitingDependency(field, infoValues) && dependencyHintKeys.includes(field.key) ? (
              <Text
                style={styles.fieldErrorText}
                testID={create_warranty_screen_test_ids.field_dependency_hint(field.key)}
                accessibilityLabel={create_warranty_screen_test_ids.field_dependency_hint(field.key)}
              >
                {`Please select a ${getFieldLabel(infoFields, field.dependsOn)} before entering the ${field.label}.`}
              </Text>
            ) : null}
          </Pressable>
        )
      )}
    </View>
  );
});

export default InfoFieldsSection;
