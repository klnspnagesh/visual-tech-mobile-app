import React from 'react';
import {View} from 'react-native';
import {
  FormDateInput,
  FormField,
  FormSection,
  FormSelect,
  FormTextInput,
} from '../../../../components/form';
import {estimateFieldKey} from '../../estimateConstants';
import {ADDITIONAL_FIELD_CONTROL} from '../config/estimateAdditionalFields';
import {create_estimate_test_ids} from '../../../../utils/AutomationTestId';
import AdditionalFieldsIcon from '../../../../assets/Images/addFields.svg';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {CREATE_ESTIMATE_TOUR_ID} from '../CreateEstimateWalkthrough';

const EMPTY_OPTIONS = [];

/** One additional field, picked by its control type (text / date / browse). */
const AdditionalFieldControl = ({field, value, hasError, browseOptions, onChange}) => {
  const testID = create_estimate_test_ids.additional_field(field.id);
  const handleChange = next => onChange(field.id, next);

  switch (field.control) {
    case ADDITIONAL_FIELD_CONTROL.DATE:
      return (
        <FormDateInput
          value={value}
          onChange={handleChange}
          placeholder={field.placeholder}
          disabled={field.readOnly}
          hasError={hasError}
          testID={testID}
        />
      );
    case ADDITIONAL_FIELD_CONTROL.BROWSE:
      return (
        <FormSelect
          value={value || undefined}
          options={browseOptions[field.browseId] ?? EMPTY_OPTIONS}
          onChange={handleChange}
          placeholder="Select an option"
          searchable
          disabled={field.readOnly}
          hasError={hasError}
          testID={testID}
        />
      );
    default:
      return (
        <FormTextInput
          value={value ?? ''}
          onChangeText={handleChange}
          placeholder={field.placeholder}
          keyboardType={field.keyboardType}
          multiline={field.multiline}
          maxLength={field.maxLength}
          editable={!field.readOnly}
          hasError={hasError}
          testID={testID}
        />
      );
  }
};

/**
 * "Additional Fields" section, rendered from field definitions
 * (config/estimateAdditionalFields). Hidden when there are none.
 */
const EstimateFormAdditionalFieldsSection = ({
  fields = [],
  browseOptions = {},
  values = {},
  errors,
  registerField,
  onChange,
}) => {
  const tourRef = useWalkthroughTarget(CREATE_ESTIMATE_TOUR_ID, 'additionalFields');
  if (fields.length === 0) {
    return null;
  }

  return (
    <View ref={tourRef} collapsable={false}>
    <FormSection
      title="Additional Fields"
      Icon={AdditionalFieldsIcon}
      required={fields.some(field => field.required)}
      testID={create_estimate_test_ids.additional_fields_section}>
      {fields.map(field => {
        const fieldKey = estimateFieldKey.additional(field.id);
        return (
          <FormField
            key={field.id}
            ref={registerField(fieldKey)}
            label={field.label}
            renameLabel={false}
            required={field.required}>
            <AdditionalFieldControl
              field={field}
              value={values[field.id]}
              hasError={!!errors[fieldKey]}
              browseOptions={browseOptions}
              onChange={onChange}
            />
          </FormField>
        );
      })}
    </FormSection>
    </View>
  );
};

export default React.memo(EstimateFormAdditionalFieldsSection);
