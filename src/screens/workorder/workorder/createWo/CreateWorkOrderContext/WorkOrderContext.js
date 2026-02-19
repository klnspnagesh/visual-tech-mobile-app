import React, {createContext, useContext, useEffect, useReducer} from 'react';
import reducer from './Reducer';
import {getUserFromStorageAsync} from '../../../../../services/LocalStorage';
import {uploadTransactions} from '../../../../../services/TransactionUploader';
import useIsConnected from '../../../../../components/atoms/useIsConnected';
import { setIsOfflineSyncing } from '../../../../../store/globalStore';

const WorkOrderContext = createContext();

const initialState = {
  data: {},
  contactListModalStatus: false,
  timePickerStatus: false,
  addfieldsDatePickerStatus: false,
  datePickerStatus: false,
  mediaStatus: false,
  duplicateModalStatus: false,
  workFlowModal: false,
  transactionProcess: false,
  attachmentTableUpdate: false,
};

const WorkOrderProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const isConnected = useIsConnected();
  useEffect(() => {
    const getFetch = async () => {
        const token = await getUserFromStorageAsync('Token');
          if(token && isConnected) {        
          uploadTransactions()  
        }
    }
    getFetch()
    
  }, [isConnected]);

  const handleContactModal = () => {
    dispatch({
      type: 'CONTACT_STATUS_CHANGE',
      payload: !state.contactListModalStatus,
    });
  };

  const handleTimePickerModal = () => {
    dispatch({
      type: 'TIMEPICKER_STATUS_CHANGE',
      payload: !state.timePickerStatus,
    });
  };

  const handleDatePickerModal = () => {
    dispatch({
      type: 'DATEPICKER_STATUS_CHANGE',
      payload: !state.datePickerStatus,
    });
  };

  const handleAddFieldDateModal = () => {
    dispatch({
      type: 'ADDFIELDDATE_STATUS_CHANGE',
      payload: !state.addfieldsDatePickerStatus,
    });
  };

  const handleMediaModal = () => {
    dispatch({
      type: 'MEDIAMODAL_STATUS_CHANGE',
      payload: !state.mediaStatus,
    });
  };

  const handleDuplicateModal = () => {
    dispatch({
      type: 'DUPMODAL_STATUS_CHANGE',
      payload: !state.duplicateModalStatus,
    });
  };

  const handleWorkFlowModalOpen = () => {
    dispatch({
      type: 'WORK_FLOW_MODAL_OPEN',
    });
  };

  const handleWorkFlowModalClose = () => {
    dispatch({
      type: 'WORK_FLOW_MODAL_CLOSE',
    });
  };

  const handleSyncInProgress = () => {
    dispatch({
      type: 'TRANSACTION_STATUS_INPROGRESSION',
    });
  };

  const handleSyncComplete = () => {
    dispatch({
      type: 'TRANSACTION_STATUS_COMPLETE',
    });
  };

  const handleAttachmentTable = () => {
    dispatch({
      type: 'ATTACHMENT_TABLE_STATUS_CHANGE',
      payload: !state.attachmentTableUpdate,
    });
  };


  return (
    <WorkOrderContext.Provider
      value={{
        ...state,
        handleContactModal,
        handleTimePickerModal,
        handleDatePickerModal,
        handleAddFieldDateModal,
        handleMediaModal,
        handleDuplicateModal,
        handleWorkFlowModalOpen,
        handleWorkFlowModalClose,
        handleSyncInProgress,
        handleSyncComplete,
        dispatch,
        handleAttachmentTable,
      }}>
      {children}
    </WorkOrderContext.Provider>
  );
};

const WorkOrderUseContext = () => {
  return useContext(WorkOrderContext);
};

export {WorkOrderProvider, WorkOrderUseContext};
