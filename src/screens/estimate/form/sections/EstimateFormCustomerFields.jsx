import React from 'react';
import {FormContactCard, FormField, FormTextInput} from '../../../../components/form';
import {
  ESTIMATE_CUSTOMER_LABELS,
  ESTIMATE_CUSTOMER_PLACEHOLDERS,
} from '../config/estimateCustomerFields';
import {ESTIMATE_REQUIRED_FIELDS} from '../config/estimateValidationRules';
import {estimateFieldKey} from '../../estimateConstants';
import {create_estimate_test_ids} from '../../../../utils/AutomationTestId';
import LocationPinIcon from '../../../../assets/Images/LocationPin.svg';

/**
 * Customer / address / telephone / email block. Rendered once for the site
 * customer and once for the billing customer; `readOnly` locks it while
 * billing mirrors site.
 * customerRef: replaces the customer field's registerField ref (it must still
 * call it), e.g. to also mark the field for the page tour.
 */
const EstimateFormCustomerFields = ({
  customerType,
  customerDetails,
  errors,
  readOnly = false,
  registerField,
  customerRef,
  onPickCustomer,
  onPickAddress,
  onChangeField,
  onBlurField,
}) => {
  const labels = ESTIMATE_CUSTOMER_LABELS[customerType];
  const required = readOnly ? {} : ESTIMATE_REQUIRED_FIELDS[customerType];
  const editable = !readOnly;
  const keyOf = field => estimateFieldKey.customer(customerType, field);
  const errorOf = field => (readOnly ? undefined : errors[keyOf(field)]);

  return (
    <>
      <FormField
        ref={customerRef ?? registerField(keyOf('customer'))}
        label={labels.customerLabel}
        labelBold={labels.boldLabels.customer}
        required={required.customer}>
        <FormContactCard
          name={customerDetails.customer?.name}
          placeholder={ESTIMATE_CUSTOMER_PLACEHOLDERS.customer}
          disabled={readOnly}
          hasError={!!errorOf('customer')}
          onPress={() => onPickCustomer(customerType)}
          testID={create_estimate_test_ids.customer(customerType)}
        />
      </FormField>

      <FormField
        ref={registerField(keyOf('address'))}
        label={labels.addressLabel}
        labelBold={labels.boldLabels.address}
        required={required.address}>
        <FormTextInput
          value={customerDetails.address}
          onChangeText={text => onChangeField(customerType, 'address', text)}
          placeholder={ESTIMATE_CUSTOMER_PLACEHOLDERS.address}
          editable={editable}
          hasError={!!errorOf('address')}
          RightIcon={LocationPinIcon}
          onRightIconPress={editable ? () => onPickAddress(customerType) : undefined}
          testID={create_estimate_test_ids.address(customerType)}
          rightIconTestID={create_estimate_test_ids.address_map(customerType)}
        />
      </FormField>

      <FormField
        ref={registerField(keyOf('telephone'))}
        label={labels.telephoneLabel}
        labelBold={labels.boldLabels.telephone}
        required={required.telephone}
        error={errorOf('telephone')}>
        <FormTextInput
          value={customerDetails.telephone}
          onChangeText={text => onChangeField(customerType, 'telephone', text)}
          placeholder={ESTIMATE_CUSTOMER_PLACEHOLDERS.telephone}
          keyboardType="phone-pad"
          editable={editable}
          hasError={!!errorOf('telephone')}
          onBlur={() => onBlurField(customerType, 'telephone')}
          testID={create_estimate_test_ids.telephone(customerType)}
        />
      </FormField>

      <FormField
        ref={registerField(keyOf('email'))}
        label={labels.emailLabel}
        labelBold={labels.boldLabels.email}
        required={required.email}
        error={errorOf('email')}>
        <FormTextInput
          value={customerDetails.email}
          onChangeText={text => onChangeField(customerType, 'email', text)}
          placeholder={ESTIMATE_CUSTOMER_PLACEHOLDERS.email}
          keyboardType="email-address"
          autoCapitalize="none"
          editable={editable}
          hasError={!!errorOf('email')}
          onBlur={() => onBlurField(customerType, 'email')}
          testID={create_estimate_test_ids.email(customerType)}
        />
      </FormField>
    </>
  );
};

export default React.memo(EstimateFormCustomerFields);
