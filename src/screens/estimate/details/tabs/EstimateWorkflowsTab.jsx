import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import WorkFlow from '../../../workflow/WorkFlow';
import {ESTIMATE_PARENT} from '../../../workflow/WorkflowParent';
import Colors from '../../../../utils/Colors';

/**
 * Estimate Workflows tab: the work order Workflows screen (WorkFlow.js) and Add
 * Workflow page, running on the estimate tables through ESTIMATE_PARENT
 * (WorkflowParent.js): estimate_workflow / _step / _equipment, reference types
 * 110 / 112 / 113, saves to POST /VTSWorkOrders/Estimate/{table}/Save, and the
 * estimates.details.tabs.workflows.* permission keys. Work order only actions
 * (timer, status, forms, parts, payment, automation) are hidden there.
 *
 * Shown with estimates.details.tabs.workflows.view (EstimateDetailsScreen). Adding a
 * workflow is the header "+" (EstimateDetailsScreen, estimates.details.tabs.workflows.create),
 * as on the work order Workflows tab.
 *
 * isActive: this tab is the open one. WorkFlow's page tour only runs then (the
 * tour only knows the stack screen is focused, not which tab is showing).
 */

/** The route params WorkFlow.js and AddWorkFlowPage read (sono = the parent's id). */
export const estimateWorkflowParams = (estimateId, row) => ({
  sono: String(estimateId),
  parent: ESTIMATE_PARENT,
  custNo: row?.customer_id,
  customerName: row?.customer_name,
  interfacenumber: row?.interface_number || String(estimateId),
  woObject: {interface_number: row?.interface_number, description: row?.description},
});

const EstimateWorkflowsTab = ({estimateId, row, navigation, isActive = false}) => {
  const route = useMemo(
    () => ({params: estimateWorkflowParams(estimateId, row)}),
    // only the fields the params use
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estimateId, row?.customer_id, row?.customer_name, row?.interface_number, row?.description],
  );

  return (
    <View style={styles.screen}>
      <WorkFlow
        route={route}
        navigation={navigation}
        parent={ESTIMATE_PARENT}
        walkthroughEnabled={isActive}
      />
    </View>
  );
};

export default React.memo(EstimateWorkflowsTab);

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
