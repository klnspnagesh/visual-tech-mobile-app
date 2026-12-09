import React, {useMemo} from 'react';
import Library from '../../../library/Library';
import {ESTIMATE_PARENT} from '../../../workflow/WorkflowParent';

/**
 * Estimate Media tab: the work order Media screen (Library.js) on the estimate's
 * attachments - reference_type 110 (the estimate) and 113 (its workflow steps,
 * linked to the estimate by vt_save_attachment_mobile).
 *
 * Shown with estimates.details.tabs.mediaCenter.view (EstimateDetailsScreen);
 * deleting needs estimates.details.tabs.mediaCenter.delete. Adding is the header menu's
 * "Add media" (EstimateDetailsScreen), which bumps reloadKey after each upload.
 * isActive: this tab is the open one. Library's page tour only runs then.
 */
const EstimateMediaTab = ({estimateId, navigation, reloadKey, isActive = false}) => {
  const route = useMemo(
    () => ({params: {sono: String(estimateId), parent: ESTIMATE_PARENT}}),
    [estimateId],
  );
  return (
    <Library
      route={route}
      navigation={navigation}
      parent={ESTIMATE_PARENT}
      reloadKey={reloadKey}
      walkthroughEnabled={isActive}
    />
  );
};

export default React.memo(EstimateMediaTab);
