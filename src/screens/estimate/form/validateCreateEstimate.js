import {
  FORM_ERROR_MESSAGES,
  isBlank,
  isValidEmail,
  isValidPhone,
} from '../../../utils/formValidators';
import {ESTIMATE_CUSTOMER_TYPE, estimateFieldKey} from '../estimateConstants';
import {
  ESTIMATE_ERROR_LABELS,
  ESTIMATE_REQUIRED_FIELDS,
} from './config/estimateValidationRules';

// Only these fields get a message under them; every other field is just
// highlighted with the red border.
const FIELDS_WITH_INLINE_MESSAGE = ['telephone', 'email'];

/**
 * Problem with one customer field, or null when it is fine.
 *   inline: message under the field (telephone / email), or `true` for a
 *           border-only highlight
 *   modal:  listed in the save-time error modal (unique per field)
 */
export const getCustomerFieldError = (customerType, field, value, phoneRegion) => {
  const required = ESTIMATE_REQUIRED_FIELDS[customerType]?.[field];
  const label = ESTIMATE_ERROR_LABELS[customerType]?.[field];

  if (isBlank(value)) {
    if (!required) {
      return null;
    }
    const inline = FIELDS_WITH_INLINE_MESSAGE.includes(field)
      ? FORM_ERROR_MESSAGES.required(label)
      : true;
    return {inline, modal: label};
  }
  if (field === 'email' && !isValidEmail(value)) {
    return {inline: FORM_ERROR_MESSAGES.invalidEmail, modal: `Please enter a valid ${label}`};
  }
  if (field === 'telephone' && !isValidPhone(value, phoneRegion)) {
    return {inline: FORM_ERROR_MESSAGES.invalidPhone, modal: `Please enter a valid ${label}`};
  }
  return null;
};

/**
 * Save-time validation, mirroring CreateWorkOrderUi: every failing field is
 * flagged and listed by name in the error modal.
 *
 * Returns:
 *   errors:   { [fieldKey]: message | true }     - red border (+ text for telephone / email)
 *   messages: [{ fieldKey, message }]            - error modal entries, in form order
 */
const validateCreateEstimate = ({values, additionalFields = [], phoneRegion}) => {
  const errors = {};
  const messages = [];

  const fail = (fieldKey, inline, modal) => {
    errors[fieldKey] = inline;
    messages.push({fieldKey, message: modal});
  };

  const checkRequired = (fieldKey, value, required, label) => {
    if (required && isBlank(value)) {
      fail(fieldKey, true, label);
    }
  };

  const checkCustomer = customerType => {
    const customerDetails = values[customerType];
    const fields = {
      customer: customerDetails.customer?.name,
      address: customerDetails.address,
      telephone: customerDetails.telephone,
      email: customerDetails.email,
    };
    Object.entries(fields).forEach(([field, value]) => {
      const error = getCustomerFieldError(customerType, field, value, phoneRegion);
      if (error) {
        fail(estimateFieldKey.customer(customerType, field), error.inline, error.modal);
      }
    });
  };

  checkRequired(
    estimateFieldKey.NAME,
    values.name,
    ESTIMATE_REQUIRED_FIELDS.name,
    ESTIMATE_ERROR_LABELS.name,
  );

  checkCustomer(ESTIMATE_CUSTOMER_TYPE.SITE);

  if (!values.useSiteForBilling) {
    checkCustomer(ESTIMATE_CUSTOMER_TYPE.BILLING);
  }

  checkRequired(
    estimateFieldKey.CALL_TYPE,
    values.callTypeId,
    ESTIMATE_REQUIRED_FIELDS.callTypeId,
    ESTIMATE_ERROR_LABELS.callTypeId,
  );
  checkRequired(
    estimateFieldKey.STATUS,
    values.statusId,
    ESTIMATE_REQUIRED_FIELDS.statusId,
    ESTIMATE_ERROR_LABELS.statusId,
  );
  checkRequired(
    estimateFieldKey.SCHEDULED_DATE,
    values.scheduledDate,
    ESTIMATE_REQUIRED_FIELDS.scheduledDate,
    ESTIMATE_ERROR_LABELS.scheduledDate,
  );
  checkRequired(
    estimateFieldKey.SCHEDULED_TIME,
    values.scheduledTime,
    ESTIMATE_REQUIRED_FIELDS.scheduledTime,
    ESTIMATE_ERROR_LABELS.scheduledTime,
  );

  checkRequired(
    estimateFieldKey.DESCRIPTION,
    values.description,
    ESTIMATE_REQUIRED_FIELDS.description,
    ESTIMATE_ERROR_LABELS.description,
  );

  additionalFields.forEach(field => {
    checkRequired(
      estimateFieldKey.additional(field.id),
      values.additionalFields?.[field.id],
      field.required,
      field.label,
    );
  });

  return {errors, messages};
};

export default validateCreateEstimate;
