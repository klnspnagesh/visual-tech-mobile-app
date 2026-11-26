const Reducer = (state, action) => {
  switch (action.type) {

    case 'TIMEPICKER_STATUS_CHANGE':
      return {
        ...state,
        timePickerStatus: action.payload,
      };

    case 'DATEPICKER_STATUS_CHANGE':
      return {
        ...state,
        datePickerStatus: action.payload,
      };
    case 'ADDFIELDDATE_STATUS_CHANGE':
      return {
        ...state,
        addfieldsDatePickerStatus: action.payload,
      };
    case 'MEDIAMODAL_STATUS_CHANGE':
      return {
        ...state,
        mediaStatus: action.payload,
      };

    case 'DUPMODAL_STATUS_CHANGE':
      return {
        ...state,
        duplicateModalStatus: action.payload,
      };

    case 'WORK_FLOW_MODAL_OPEN':
      return {
        ...state,
        workFlowModal: true,
        workFlowModalStatus: action.payload?.status ?? null,
        workFlowModalSono: action.payload?.sono ?? null,
        workFlowModalRequestedAt: action.payload?.requestedAt ?? null,
      };

    case 'WORK_FLOW_MODAL_CLOSE':
      return {
        ...state,
        workFlowModal: false,
        workFlowModalStatus: null,
        workFlowModalSono: null,
        workFlowModalRequestedAt: null,
      };

    case 'TRANSACTION_STATUS_INPROGRESSION':
      return {
        ...state,
        transactionProcess: true,
      };

    case 'TRANSACTION_STATUS_COMPLETE':
      return {
        ...state,
        transactionProcess: false,
      };

    case 'ATTACHMENT_TABLE_STATUS_CHANGE':
      return {
        ...state,
        attachmentTableUpdate: action.payload,
      };



    default:
      return state;
  }
};

export default Reducer;
