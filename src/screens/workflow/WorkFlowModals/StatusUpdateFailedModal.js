import React from 'react';
import GenericActionModal from './GenericActionModal';
import { ModalActions, ModalStrings } from './ModalStrings';
import { useRenamedText } from '../../../Hooks/usePageNames';

// Shows why the API refused a work order status change (a `rejected` response
// from wostatusasync), e.g. "Open schedule record exists. Change to LOST not allowed."
const StatusUpdateFailedModal = ({ rejection, onClose }) => {
  // The built-in fallback shows the sponsor's page names; the API's own
  // reason is shown as sent.
  const rt = useRenamedText();
  return (
    <GenericActionModal
      modalVisible={!!rejection}
      title={ModalStrings.STATUS_UPDATE_FAILED.title}
      description={
        rejection?.message ||
        rejection?.reason ||
        rt(ModalStrings.STATUS_UPDATE_FAILED.description)
      }
      actions={[ModalActions.OK]}
      onSelectAction={() => onClose?.()}
      onClose={onClose}
    />
  );
};

export default StatusUpdateFailedModal;
