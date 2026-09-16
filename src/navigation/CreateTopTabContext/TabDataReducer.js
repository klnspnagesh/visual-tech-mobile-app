export const initialState = {
  workorderAttachments: [],
  eqptScanLoading:false,
}

export const tabDataReducer = (state, action) => {
  switch (action.type) {
    case 'SET_WORKORDER_ATTACHMENTS':
      const attachmentData =
        typeof action.payload === "function"
          ? action.payload(state.workorderAttachments)
          : action.payload;
      return { ...state, workorderAttachments: attachmentData };
     case 'SET_FETCH_EQLOAD':
      return {...state, eqptScanLoading: action.payload};

    default:
      return state;
  }
};  

export default tabDataReducer;
