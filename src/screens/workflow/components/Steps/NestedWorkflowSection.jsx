import React, { useRef, useMemo } from 'react';
import { View } from 'react-native';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import SectionHeaderItems from '../WorkFlowSection/SectionHeaderItems';
import RecursiveStep from '../WorkFlowSection/SectionStepRenderItems';

// Stable empty array — returned by the nodes selector when the WF has no
// steps yet. Avoids a new [] reference on every Zustand notification (which
// would make Object.is comparisons fail and trigger unnecessary re-renders).
const EMPTY_NODES = Object.freeze([]);

const NestedWorkflowSection = React.memo(({
  wfId,
  navigation,
  route,
  sono,
  assignmentId,
}) => {
  const wfIdStr = String(wfId);
  // batchUpdateWorkflows populates both of these atomically. Guard here so we
  // don't render at all while it's still in-flight (completeStepLevel sets
  // automation_work_flow_ids on the step before batchUpdateWorkflows finishes,
  // which would otherwise cause a premature render with missing data).
  const isReady = useWorkflowDataStore(
    state => !!(state.workflowsById?.[wfIdStr] || state.workflowsById?.[wfId])
  );
  const nodes = useWorkflowDataStore(
    state => state.stepsByWorkflowId?.[wfIdStr] ?? state.stepsByWorkflowId?.[wfId] ?? EMPTY_NODES
  );
  // "View remaining" narrows what's shown without touching the canonical tree above.
  const remainingNodes = useWorkflowUIStore(state => state.remainingByWorkflowId?.[wfIdStr]);
  const displayNodes = remainingNodes ?? nodes;
  // collapsedSections[id] = true means expanded in this codebase
  const isExpanded = useWorkflowUIStore(state => !!state.collapsedSections[wfIdStr]);
  const isScrollingRef = useRef(false);
  const pressTimeoutRef = useRef(null);

  // Stable object so SectionHeaderItems' React.memo sees the same reference
  // between renders (avoids re-mounting SectionHeaderMainRow on every parent render).
  const headerParams = useMemo(
    () => ({ sono, ...(route?.params || {}) }),
    [sono, route?.params]
  );

  if (!isReady) { return null; }

  return (
    <View>
      <SectionHeaderItems
        sectionWfId={wfId}
        workflowHeaderRouteParams={headerParams}
        sono={sono}
        navigation={navigation}
        assignmentId={assignmentId}
        isScrollingRef={isScrollingRef}
        pressTimeoutRef={pressTimeoutRef}
        isReadOnly={false}
        onReadOnlyPress={() => {}}
        isStickyCompact={false}
      />
      {isExpanded && displayNodes.map(node => (
        <RecursiveStep
          key={node.id}
          node={node}
          navigation={navigation}
          route={route}
          sono={sono}
          assignmentId={assignmentId}
        />
      ))}
    </View>
  );
});

export default NestedWorkflowSection;
