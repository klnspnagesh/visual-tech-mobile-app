import {getAdditionalFieldDisplayConfig} from '../../../workorder/workorder/createWo/WorkOrderFields';
import {CREATE_ESTIMATE_MODE} from '../../estimateConstants';

/**
 * Which preferences list feeds the estimate's "Additional Fields".
 *
 * The backend does not send estimate preferences yet, so this reads the work
 * order's additional fields (useAuthStore().preferences.work_order). Switch
 * this key to the estimate list once it exists - nothing else changes.
 */
export const ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY = 'work_order';

export const ADDITIONAL_FIELD_CONTROL = {
  TEXT: 'text',
  DATE: 'date',
  BROWSE: 'browse',
};

const DEFAULT_MAX_LENGTH = 100;

const toControl = controlType => {
  if (controlType === 'Date') {
    return ADDITIONAL_FIELD_CONTROL.DATE;
  }
  if (controlType === 'Browse') {
    return ADDITIONAL_FIELD_CONTROL.BROWSE;
  }
  return ADDITIONAL_FIELD_CONTROL.TEXT;
};

// Same create / edit / view rules as CreateWorkOrderUi's additional fields.
const isShown = (pref, mode) =>
  mode === CREATE_ESTIMATE_MODE.EDIT ? pref?.edit || pref?.view : pref?.create;

const isReadOnly = (pref, mode) => mode === CREATE_ESTIMATE_MODE.EDIT && !pref?.edit && !!pref?.view;

/**
 * Preference rows -> field definitions the form renders:
 *   { id, masterField, label, required, control, placeholder, keyboardType, multiline,
 *     maxLength, browseId, defaultValue, readOnly }
 */
export const buildAdditionalFieldDefinitions = (preferences = [], mode) =>
  preferences
    .filter(pref => pref?.additional && pref?.name && isShown(pref, mode))
    .sort((a, b) => a.field_id - b.field_id)
    .map(pref => {
      const display = getAdditionalFieldDisplayConfig(pref.control_type);
      return {
        id: pref.field_id,
        // Payload key the value is sent under, e.g. 'extra_field_3'.
        masterField: pref.master_field,
        label: pref.name,
        required: !!pref.required,
        control: toControl(pref.control_type),
        placeholder: display.placeholder,
        keyboardType: display.keyboardType,
        multiline: display.multiline,
        maxLength: pref.characterlength ? Number(pref.characterlength) : DEFAULT_MAX_LENGTH,
        browseId: pref.browse != null ? Number(pref.browse) : null,
        defaultValue: pref.default_value ?? '',
        readOnly: isReadOnly(pref, mode),
      };
    });

/** Starting values for the additional fields: each field's default. */
export const getAdditionalFieldDefaults = definitions =>
  Object.fromEntries(definitions.map(field => [field.id, field.defaultValue]));
