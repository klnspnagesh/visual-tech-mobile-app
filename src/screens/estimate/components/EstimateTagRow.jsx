import React, {useCallback, useState} from 'react';
import DynamicTagRow from '../../../components/DynamicTagRow';
import AddTagChip from '../../../components/molecules/AddTagChip';
import ColorModal from '../../workorderdetails/ColorModal';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {refreshEstimateChildren} from '../data/estimateChildren';
import {notesTagsTypes} from '../../../utils/constants';
import {deleteTagByIdLocal} from '../../../services/WorkOrderService';

/**
 * Tags on an estimate (reference_type 110), as on the work order card / details:
 * "Add Tag +" opens the shared tag modal (ColorModal), long-pressing a tag opens
 * DeleteTagModal. Estimate tags belong to no work order (work_order_id 0).
 *
 * canCreate / canDelete: estimates.details.tags.* or estimates.list.tags.*.
 */
const EstimateTagRow = ({
  estimateId,
  tags,
  navigation,
  canCreate,
  canDelete,
  addTagTestID,
  instanceId,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [addVisible, setAddVisible] = useState(false);
  const [tagToDelete, setTagToDelete] = useState(null);

  const refresh = useCallback(() => refreshEstimateChildren(estimateId), [estimateId]);
  // DeleteTagModal calls tagupdate before its own local delete finishes: remove the
  // row first so the re-read no longer shows it
  const onTagDeleted = useCallback(
    async tag => {
      await deleteTagByIdLocal(tag?.id ?? tag?.tag_id).catch(() => null);
      refresh();
    },
    [refresh],
  );
  const onLongPressTag = useCallback(tag => canDelete && setTagToDelete(tag), [canDelete]);

  return (
    <>
      <DynamicTagRow
        tags={tags}
        expanded={expanded}
        setExpanded={setExpanded}
        iconStyle={Workorderstyles.iconHorizontal}
        onLongPressTag={onLongPressTag}
        leadingComponent={
          canCreate ? (
            <AddTagChip testID={addTagTestID} onPress={() => setAddVisible(true)} />
          ) : null
        }
        instanceId={instanceId}
      />

      {addVisible && (
        <ColorModal
          handlecolorModal={() => setAddVisible(false)}
          handleCloseModal={addVisible}
          navigation={navigation}
          serviceId={String(estimateId)}
          customertag={true}
          referenceType={notesTagsTypes.estimate}
          onNewTagPush={refresh}
          handleClearAction={() => {}}
        />
      )}

      {tagToDelete && (
        <DeleteTagModal
          handleDeleteTagModal={() => setTagToDelete(null)}
          handleDeleteTagCloseModal={Boolean(tagToDelete)}
          navigation={navigation}
          tagname={tagToDelete}
          tagupdate={onTagDeleted}
        />
      )}
    </>
  );
};

export default React.memo(EstimateTagRow);
