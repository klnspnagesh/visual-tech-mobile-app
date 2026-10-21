import {useCallback, useMemo, useReducer, useState} from 'react';
import {
  EMPTY_ESTIMATE_CUSTOMER,
  EMPTY_ESTIMATE,
  ESTIMATE_CUSTOMER_TYPE,
  estimateFieldKey,
} from '../../estimateConstants';

const ACTION = {
  SET_FIELD: 'SET_FIELD',
  SET_CUSTOMER_FIELD: 'SET_CUSTOMER_FIELD',
  APPLY_CUSTOMER: 'APPLY_CUSTOMER',
  SET_ADDRESS: 'SET_ADDRESS',
  SET_ADDITIONAL_FIELD: 'SET_ADDITIONAL_FIELD',
  RESET: 'RESET',
};

const CUSTOMER_FIELDS = Object.keys(EMPTY_ESTIMATE_CUSTOMER);

const formatAddress = details =>
  [details?.address, details?.city, details?.state, details?.zip_code, details?.country]
    .filter(Boolean)
    .join(', ');

const reducer = (state, action) => {
  switch (action.type) {
    case ACTION.SET_FIELD:
      return {...state, [action.key]: action.value};

    case ACTION.SET_CUSTOMER_FIELD:
      return {
        ...state,
        [action.customerType]: {...state[action.customerType], [action.key]: action.value},
      };

    // A picked customer pre-fills the rest of its customer block.
    case ACTION.APPLY_CUSTOMER: {
      const {customer} = action;
      const addressDetails = {
        address: customer?.address || '',
        city: customer?.city || '',
        state: customer?.state || '',
        zip_code: customer?.zip_code || '',
        country: customer?.country || '',
        latitude: customer?.latitude,
        longitude: customer?.longitude,
      };
      return {
        ...state,
        [action.customerType]: {
          ...EMPTY_ESTIMATE_CUSTOMER,
          customer: {id: customer?.customer_id, name: customer?.name || ''},
          address: formatAddress(addressDetails),
          addressDetails,
          telephone: customer?.telephone || '',
          email: customer?.email || '',
        },
      };
    }

    case ACTION.SET_ADDRESS:
      return {
        ...state,
        [action.customerType]: {
          ...state[action.customerType],
          address: formatAddress(action.details),
          addressDetails: action.details,
        },
      };

    case ACTION.SET_ADDITIONAL_FIELD:
      return {
        ...state,
        additionalFields: {...state.additionalFields, [action.fieldId]: action.value},
      };

    case ACTION.RESET:
      return action.values;

    default:
      return state;
  }
};

const withoutKeys = (errors, keys) => {
  if (!keys.some(key => errors[key])) {
    return errors;
  }
  const next = {...errors};
  keys.forEach(key => delete next[key]);
  return next;
};

/**
 * Local state for the estimate create / edit form, plus field errors
 * ({ [fieldKey]: message }). Changing a field clears its error, as
 * CreateWorkOrderUi does.
 */
const useCreateEstimateState = (initialValues = EMPTY_ESTIMATE) => {
  const [values, dispatch] = useReducer(reducer, initialValues);
  const [errors, setErrors] = useState({});

  const clearErrors = useCallback(keys => setErrors(prev => withoutKeys(prev, keys)), []);

  // Set (message) or clear (falsy) one field's error, e.g. from an on-blur check.
  const setFieldError = useCallback(
    (key, message) =>
      setErrors(prev =>
        message ? (prev[key] === message ? prev : {...prev, [key]: message}) : withoutKeys(prev, [key]),
      ),
    [],
  );

  const customerKeys = customerType => CUSTOMER_FIELDS.map(field => estimateFieldKey.customer(customerType, field));

  const setField = useCallback(
    (key, value) => {
      dispatch({type: ACTION.SET_FIELD, key, value});
      // Ticking "same details" hides the billing block, so drop its errors.
      clearErrors(
        key === 'useSiteForBilling' ? [key, ...customerKeys(ESTIMATE_CUSTOMER_TYPE.BILLING)] : [key],
      );
    },
    [clearErrors],
  );
  const setCustomerField = useCallback(
    (customerType, key, value) => {
      dispatch({type: ACTION.SET_CUSTOMER_FIELD, customerType, key, value});
      clearErrors([estimateFieldKey.customer(customerType, key)]);
    },
    [clearErrors],
  );
  const applyCustomer = useCallback(
    (customerType, customer) => {
      dispatch({type: ACTION.APPLY_CUSTOMER, customerType, customer});
      clearErrors(customerKeys(customerType));
    },
    [clearErrors],
  );
  const setAddress = useCallback(
    (customerType, details) => {
      dispatch({type: ACTION.SET_ADDRESS, customerType, details});
      clearErrors([estimateFieldKey.customer(customerType, 'address')]);
    },
    [clearErrors],
  );
  const setAdditionalField = useCallback(
    (fieldId, value) => {
      dispatch({type: ACTION.SET_ADDITIONAL_FIELD, fieldId, value});
      clearErrors([estimateFieldKey.additional(fieldId)]);
    },
    [clearErrors],
  );
  const reset = useCallback(
    (next = initialValues) => {
      dispatch({type: ACTION.RESET, values: next});
      setErrors({});
    },
    [initialValues],
  );

  // What billing actually is: the site block while "same details" is ticked.
  const billing = values.useSiteForBilling
    ? values[ESTIMATE_CUSTOMER_TYPE.SITE]
    : values[ESTIMATE_CUSTOMER_TYPE.BILLING];

  const isDirty = useMemo(() => values !== initialValues, [values, initialValues]);

  return {
    values,
    billing,
    errors,
    setErrors,
    setFieldError,
    isDirty,
    setField,
    setCustomerField,
    applyCustomer,
    setAddress,
    setAdditionalField,
    reset,
  };
};

export default useCreateEstimateState;
