import React, {useMemo} from 'react';
import {ScrollView, StyleSheet} from 'react-native';
import {theme} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import {useAuthStore} from '../../../../store/globalStore';
import AdditionalFields from '../../../workorderdetails/AdditionalFields/AdditionalFields';
import {ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY} from '../../form/config/estimateAdditionalFields';
import EstimateDetailInfoSection from '../sections/EstimateDetailInfoSection';
import EstimateDetailContactsSection from '../sections/EstimateDetailContactsSection';
// Work Orders section hidden until there is a link from estimates to work orders
// import EstimateDetailWorkOrdersSection from '../sections/EstimateDetailWorkOrdersSection';
import EstimateDetailEquipmentSection from '../sections/EstimateDetailEquipmentSection';
import {useRolePermission} from '../../../../utils/rolePermissions';

const EMPTY_LIST = [];

/**
 * Additional-field preferences with their value from the estimate row - the
 * same shape getadditionalFields builds for a work order.
 */
const toAdditionalFieldsRes = (preferences, row) =>
  preferences
    .filter(pref => pref?.additional)
    .map(pref => ({...pref, value: row?.[pref.master_field] ?? ''}))
    .sort(
      (a, b) => (a?.order ?? a?.field_id ?? Infinity) - (b?.order ?? b?.field_id ?? Infinity),
    );

/**
 * "Details" tab of Estimate Details (Figma "Details" frame).
 * Equipment shows with estimates.details.equipment.view.
 */
const EstimateDetailsTab = ({row, details, navigation}) => {
  const preferences = useAuthStore(
    state => state.preferences?.[ESTIMATE_ADDITIONAL_FIELDS_PREFERENCE_KEY] ?? EMPTY_LIST,
  );
  const canViewEquipment = useRolePermission('estimates.details.equipment.view');
  const additionalFields = useMemo(
    () => toAdditionalFieldsRes(preferences, row),
    [preferences, row],
  );

  return (
    <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <EstimateDetailInfoSection row={row} details={details} navigation={navigation} />
      <AdditionalFields additionalFieldsRes={additionalFields} />
      <EstimateDetailContactsSection row={row} navigation={navigation} />
      {canViewEquipment ? <EstimateDetailEquipmentSection row={row} navigation={navigation} /> : null}
      {/* Work Orders tied to the estimate: hidden until estimates link to work orders
      <EstimateDetailWorkOrdersSection navigation={navigation} /> */}
    </ScrollView>
  );
};

export default React.memo(EstimateDetailsTab);

const styles = StyleSheet.create({
  content: {
    gap: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
    paddingBottom: scale(theme.spacing.xxl),
  },
});
