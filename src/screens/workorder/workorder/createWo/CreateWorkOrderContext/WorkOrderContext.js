import React, {createContext, useContext, useEffect, useReducer} from 'react';
import reducer from './Reducer';
import {getUserFromStorageAsync} from '../../../../../services/LocalStorage';
import {uploadTransactions} from '../../../../../services/TransactionUploader';
import useIsConnected from '../../../../../components/atoms/useIsConnected';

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
  workFlowStatus: false,
  WfConformClick: false,
  transactionProcess: false,
  attachmentTableUpdate: false,
  workflowStepNoteDeleteUpdate: false,
};

const WorkOrderProvider = ({children}) => {
  const [state, dispatch] = useReducer(reducer, initialState);
  const isConnected = useIsConnected();

  useEffect(() => {
    uploadTransactions();
    console.log('uploadTransactionscalled');
  }, [isConnected]);

  useEffect(() => {
    uploadTransactions();
  }, [isConnected]);
  useEffect(() => {
    const getContactList = async () => {
      try {
        const token = await getUserFromStorageAsync('Token');
        const cusID = await getUserFromStorageAsync('CUST_ID');
        const headers = {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        };
        const url = `https://dev-api.9packsoftware.com/customer/contact/${cusID}/fetch`;
        const response = await fetch(url, {
          method: 'GET',
          headers: headers,
        });

        if (!response.ok) {
          throw new Error('error create contact');
        }
        const responseData = await response.json();
        let res = responseData?.data.reverse();

        dispatch({type: 'API_DATA', payload: res});
      } catch (error) {
        throw error;
      }
    };
    getContactList();
  }, [state.contactListModalStatus]);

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

  const handleworkflowStepNoteDeleteUpdate = () => {
    dispatch({
      type: 'NOTE_DELETE_UPDATE_WORKFLOW_STEP',
      payload: !state.workflowStepNoteDeleteUpdate,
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
        handleworkflowStepNoteDeleteUpdate,
      }}>
      {children}
    </WorkOrderContext.Provider>
  );
};

const WorkOrderUseContext = () => {
  return useContext(WorkOrderContext);
};

export {WorkOrderProvider, WorkOrderUseContext};
