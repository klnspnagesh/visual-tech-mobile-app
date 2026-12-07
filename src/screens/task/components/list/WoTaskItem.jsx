import React, {useCallback, useState} from 'react';
import useTaskStore from '../../../../store/UseTaskStore';
import WoTaskCard from './WoTaskCard';
import WoTaskDetailsModal from '../../modals/WoTaskDetailsModal';

// A GetTechData task in the work order list (WoMainList / date filter), as
// EstimateCard is for estimates: the card, and its details when tapped.
const WoTaskItem = ({taskId}) => {
  const task = useTaskStore(state => state.tasksById[taskId]);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const openDetails = useCallback(() => setDetailsOpen(true), []);
  const closeDetails = useCallback(() => setDetailsOpen(false), []);

  if (!task) return null;
  return (
    <>
      <WoTaskCard task={task} index={0} onPress={openDetails} />
      {detailsOpen && <WoTaskDetailsModal task={task} onClose={closeDetails} />}
    </>
  );
};

export default React.memo(WoTaskItem);
