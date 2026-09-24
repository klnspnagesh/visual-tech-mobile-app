import React from 'react';
import WoCard from './WoCard/WoCard';
import LunchWoCard from './LunchWoCard';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';

// Single source of truth for "render the main zustand-driven card for this
// assignmentId". Subscribes only to its own isTaskLunch flag, so one card's
// data changing never forces the whole list to re-render.
const WoAssignmentCard = ({assignmentId, navigation, openModal}) => {
  const isTaskLunch = useWorkOrderListStore(
    (state) => state.workOrdersById?.[assignmentId]?.isTaskLunch,
  );

  if (isTaskLunch) {
    return <LunchWoCard assignmentId={assignmentId} navigation={navigation} />;
  }
  return (
    <WoCard
      assignmentId={assignmentId}
      navigation={navigation}
      openModal={openModal}
      isTaskLunch={isTaskLunch}
    />
  );
};

export default React.memo(WoAssignmentCard);
