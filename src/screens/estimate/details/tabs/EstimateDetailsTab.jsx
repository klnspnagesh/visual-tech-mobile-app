import React, {useCallback, useMemo, useRef} from 'react';
import {ScrollView, StyleSheet, View} from 'react-native';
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
import {
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_DETAILS_TOUR_ID} from '../EstimateDetailsWalkthrough';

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

  // Page tour (EstimateDetailsScreen): the sections it points at, and this
  // ScrollView so it can scroll down to them. The Info section registers its own.
  const scrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(ESTIMATE_DETAILS_TOUR_ID, scrollRef, tourScrollYRef);
  const additionalFieldsTourRef = useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, 'additionalFields');
  const contactsTourRef = useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, 'contacts');
  const equipmentTourRef = useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, 'equipment');
  const handleScroll = useCallback(event => {
    tourScrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  return (
    <ScrollView
      ref={scrollRef}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      <EstimateDetailInfoSection row={row} details={details} navigation={navigation} />
      <View ref={additionalFieldsTourRef} collapsable={false}>
        <AdditionalFields additionalFieldsRes={additionalFields} />
      </View>
      <View ref={contactsTourRef} collapsable={false}>
        <EstimateDetailContactsSection row={row} navigation={navigation} />
      </View>
      {canViewEquipment ? (
        <View ref={equipmentTourRef} collapsable={false}>
          <EstimateDetailEquipmentSection row={row} navigation={navigation} />
        </View>
      ) : null}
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
