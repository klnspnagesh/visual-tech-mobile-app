import {useEffect, useMemo, useState} from 'react';
import {loadAllDropdownData} from '../../../equipment/components/EquipDropDownAPI';
import {getBrowseOptions} from '../../../../sqlDatabase/LocalDbComponents/DbBrowse';
import {useAuthStore} from '../../../../store/globalStore';
import {
  STATUS_REFERENCE_TYPES,
  filterStatusesByReferenceType,
} from '../../../../utils/statusReferenceTypes';
import {
  ADDITIONAL_FIELD_CONTROL,
  ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY,
  buildAdditionalFieldDefinitions,
} from '../config/estimateAdditionalFields';

// Same source and display as CreateWorkOrderUi: `status` table by name,
// `call_type` table as "code - name".
const toStatusOption = item => ({
  value: item.status_id,
  label: item.status?.trim() ?? '',
  raw: item,
});

const toCallTypeOption = item => ({
  value: item.call_type_id,
  label: item.call_type_code?.trim() ?? '',
  description: item.call_type_name?.trim() || undefined,
  raw: item,
});

// Browse fields store the picked option's name, as BrowseDropdownTemp does.
const toBrowseOption = item => ({value: item.name, label: item.name});

const EMPTY_LIST = [];

/**
 * Everything the estimate form renders from, read locally (offline-safe):
 *   callTypeOptions / statusOptions: [{ value, label, description?, raw }]
 *   additionalFields: field definitions (see config/estimateAdditionalFields)
 *   browseOptions:    { [browseId]: [{ value, label }] }
 * statusOptions is limited to statuses whose reference_type includes ESTIMATE (200), plus
 * currentStatusId (an edited estimate's own status) so the form still shows and saves it.
 */
const useCreateEstimateOptions = (mode, currentStatusId) => {
  const preferences = useAuthStore(
    state => state.preferences?.[ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY] ?? EMPTY_LIST,
  );
  const additionalFields = useMemo(
    () => buildAdditionalFieldDefinitions(preferences, mode),
    [preferences, mode],
  );

  const [dropdowns, setDropdowns] = useState({
    callTypeOptions: EMPTY_LIST,
    statusOptions: EMPTY_LIST,
    isLoading: true,
  });
  const [browseOptions, setBrowseOptions] = useState({});

  useEffect(() => {
    let isActive = true;
    loadAllDropdownData()
      .then(data => {
        if (isActive) {
          setDropdowns({
            callTypeOptions: (data?.allCallTypes ?? []).map(toCallTypeOption),
            statusOptions: filterStatusesByReferenceType(
              data?.allStatus,
              STATUS_REFERENCE_TYPES.ESTIMATE,
              row => row.status_id === currentStatusId,
            ).map(toStatusOption),
            isLoading: false,
          });
        }
      })
      .catch(error => {
        console.error('Error loading estimate dropdown options:', error);
        if (isActive) {
          setDropdowns(prev => ({...prev, isLoading: false}));
        }
      });
    return () => {
      isActive = false;
    };
  }, [currentStatusId]);

  useEffect(() => {
    const browseIds = [
      ...new Set(
        additionalFields
          .filter(field => field.control === ADDITIONAL_FIELD_CONTROL.BROWSE && field.browseId != null)
          .map(field => field.browseId),
      ),
    ];
    if (browseIds.length === 0) {
      return undefined;
    }

    let isActive = true;
    Promise.all(browseIds.map(id => getBrowseOptions(id))).then(results => {
      if (isActive) {
        setBrowseOptions(
          Object.fromEntries(browseIds.map((id, i) => [id, results[i].map(toBrowseOption)])),
        );
      }
    });
    return () => {
      isActive = false;
    };
  }, [additionalFields]);

  return {...dropdowns, additionalFields, browseOptions};
};

export default useCreateEstimateOptions;
