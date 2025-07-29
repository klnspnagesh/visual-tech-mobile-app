export const initialState = {
  workflows: [],
  expandedSteps: {},
  expandedLabel: [],
  serviceOrderNotes: [],
  woDetails: {},
  WoData: null,
  selectedItem: null,
  WoTechinicians: [],
  workOrderList: [],
  additionalFieldsRes: [],
  contactDisplayObj: {},
  woScheduledDate: [],
  workodrDetailsTags: [],
  memoryBoardNote: [],
  fetchFlag: false,
  fetchOdrFlag: false,
  removeWorkflowModalData: {
    isOpen: false,
    selectedResponse: '',
    removedWorkflows: '',
    proceedButtonCallbackHandler: () => {},
  },
  yesOrNoModalData: {
    isOpen: false,
    isLoadingOrCheck: false,
    isAddOrRemoveText: false,
  },
};

export const tabDataReducer = (state, action) => {
  switch (action.type) {
    case 'SET_WORKFLOWS':
      return {...state, workflows: action.payload};
    case 'SET_EXPANDED_LABEL':
      return {...state, expandedLabel: action.payload};
    case 'SET_SERVICE_ORDER_NOTES':
      return {...state, serviceOrderNotes: action.payload};
    case 'SET_WO_DETAILS':
      return {...state, woDetails: action.payload};
    case 'SET_WO_DATA':
      return {...state, WoData: action.payload};

    case 'SET_SELECTED_ITEM':
      return {...state, selectedItem: action.payload};

    case 'SET_WO_TECHNICIANS':
      return {...state, WoTechinicians: action.payload};
    case 'SET_WORK_ORDER_LIST':
      return {...state, workOrderList: action.payload};
    case 'SET_SCHEDULE_DATE':
      return {...state, woScheduledDate: action.payload};
    case 'SET_WORKODR_TAGS':
      return {...state, workodrDetailsTags: action.payload};
    case 'SET_ADDITIONAL_FIELDS_RES':
      return {...state, additionalFieldsRes: action.payload};
    case 'SET_CONTACT_DISPLAY_OBJ':
      return {...state, contactDisplayObj: action.payload};
    case 'SET_MEMORY_BOARD_NOTE':
      return {...state, memoryBoardNote: action.payload};
    case 'SET_FETCH_FLAG':
      return {...state, fetchFlag: action.payload};
    case 'SET_EXPANDED_STEPS':
      return {
        ...state,
        expandedSteps: action.payload,
      };
    case 'SET_REMOVED_MODAL_DATA':
      return {
        ...state,
        removeWorkflowModalData: {
          ...state.removeWorkflowModalData,
          ...action.payload,
        },
      };
    case 'YES_OR_NO_MODAL_DATA':
      return {
        ...state,
        yesOrNoModalData: {...state.yesOrNoModalData, ...action.payload},
      };
    case 'RESET_STATE':
      return initialState; // Reset state to initial state

    default:
      return state;
  }
};

export default tabDataReducer;
