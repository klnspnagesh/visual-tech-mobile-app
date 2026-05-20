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
  statusData: {},
  contactDisplayObj: {},
  additionalContacts: [],
  workorderAttachments: [],
  woScheduledDate: [],
  workodrDetailsTags: [],
  memoryBoardNote: [],
  showHideFields: [],
  equipmentManuals:{},
  fetchFlag: false,
  fetchOdrFlag: false,
  removeWorkflowModalData: {
    isOpen: false,
    selectedResponse: '',
    removedWorkflows: '',
    proceedButtonCallbackHandler: () => {},
    cancelButtonCallbackHandler:() => {}
  },
  yesOrNoModalData: {
    isOpen: false,
    isLoadingOrCheck: false,
    isAddOrRemoveText: false,
    workFlowAdding: null,
  },
  yesOrNoModalData:{isOpen:false, isLoadingOrCheck:false, isAddOrRemoveText:false, workFlowAdding:null},
  isInMemoryBoard:false,

/////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
  workflowChildrenNoteModal:{isOpen:false, AddEditModalDataState:{}},
  eqptWoAttachments: [],
  /////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
eqptScanLoading:false,
cartCounter:{},
partSerialChecksApiData:{},
RegistrycartCounter:{},
RegistrypartSerialChecksApiData:{}
}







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
    case 'SET_STATUS_DATA':
      return {...state, statusData: action.payload};
    case 'SET_WO_TECHNICIANS':
      return {...state, WoTechinicians: action.payload};
    case 'SET_WORK_ORDER_LIST':
      return {...state, workOrderList: action.payload};
    case 'SET_EQUIPMENT_MANUALS':
      return {...state, equipmentManuals: action.payload};
    case 'SET_SCHEDULE_DATE':
      return {...state, woScheduledDate: action.payload};
    case 'SET_WORKODR_TAGS':
      return {...state, workodrDetailsTags: action.payload};
    case 'SET_ADDITIONAL_FIELDS_RES':
      return {...state, additionalFieldsRes: action.payload};
    case 'SET_CONTACT_DISPLAY_OBJ':
      return {...state, contactDisplayObj: action.payload};
    case 'SET_ADDITIONAL_CONTACTS':
      return {...state, additionalContacts: action.payload};
    case 'SET_WORKORDER_ATTACHMENTS':
      const attachmentData =
        typeof action.payload === "function"
          ? action.payload(state.workorderAttachments)
          : action.payload;
      return { ...state, workorderAttachments: attachmentData };
    case 'SET_MEMORY_BOARD_NOTE':
      return {...state, memoryBoardNote: action.payload};
    case 'SET_SHOW_HIDE_FIELDS':
      return {...state, showHideFields: action.payload};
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
        yesOrNoModalData:{...state.yesOrNoModalData,...action.payload},
      }
    case 'SET_EQUP_ATTACH':
      return {...state, eqptWoAttachments: action.payload};
    case 'RESET_STATE':
      return {
        ...initialState,
        showHideFields: state.showHideFields, // keep the existing value
      };;
    
    case 'SET_IS_IN_MEMORY_BOARD':
      return {...state, isInMemoryBoard: action.payload};


    /////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
    case 'WORKFLOW_CHILDREN_NOTE_MODAL':
      return {...state,workflowChildrenNoteModal:{...state.workflowChildrenNoteModal, ...action.payload}}
    /////////////////////////////// WorkFlow Children Steps Modal Handlers Start////////////////////////////////
     case 'SET_FETCH_EQLOAD':
      return {...state, eqptScanLoading: action.payload};

    

    case "SET_CART_COUNTER": {
      const { part_number, description, manufacturer_description, operation, quantity, isChange, costMethod, net_price, quantity_on_hand, manufacturer_code } = action.payload;

      // If part does not exist, create structure
      const currentItem = state.cartCounter[part_number] || { count: 0, description };
      const currentQty = currentItem.count;

      let newQty = currentQty;

      if (operation === "ADD") {
        newQty = 1;
      } else if (operation === "INC") {
        newQty = currentQty + 1;
      } else if (operation === "DEC") {
        newQty = Math.max(0, currentQty - 1);
      } else if (operation === "INPUT") {
        newQty = Math.max(0, quantity);
      } else if (operation === "REMOVE") {
        const { [part_number]: _, ...rest } = state.cartCounter;
        return { ...state, cartCounter: rest };
      }

      return {
        ...state,
        cartCounter: {
          ...state.cartCounter,
          [part_number]: {
            count: newQty,
            description: description ?? currentItem.description, // keep old if not provided
            isChange: isChange ?? currentItem.isChange ?? false,
            costMethod:costMethod ?? currentItem.costMethod,
            net_price: net_price ?? currentItem.net_price,
            quantity_on_hand: quantity_on_hand ?? currentItem.quantity_on_hand,
            manufacturer_code: manufacturer_code ?? currentItem.manufacturer_code,
            manufacturer_description: manufacturer_description ?? currentItem.manufacturer_description,
          },
        },
      };
    }
    case "SET_CART_COUNTER_BATCH":
      if(action.payload?.type === "RESET_CART") {

        return {
          ...state,
          cartCounter: {}
        };
      } 
      else if(action.payload?.type === "BULK_DATA") {
        return {
          ...state,
          cartCounter: {
            ...state.cartCounter,
            ...action.payload?.data
          }
        };
      }
      return state;
    
    case "SET_PART_SERIAL_CHECKS_API_DATA": 
        const updatedData =
        typeof action.payload === "function"
          ? action.payload(state.partSerialChecksApiData)
          : action.payload;
      return { ...state, partSerialChecksApiData: updatedData };
    
      // Registry Cases


    case "REGISTRY_SET_CART_COUNTER": {
      const { lineItemId, description, operation, quantity, isChange, costMethod } = action.payload;

      // If part does not exist, create structure
      const currentItem = state.RegistrycartCounter[lineItemId] || { count: 0, description };
      const currentQty = currentItem.count;

      let newQty = currentQty;

      if (operation === "ADD") {
        newQty = 1;
      } else if (operation === "INC") {
        newQty = currentQty + 1;
      } else if (operation === "DEC") {
        newQty = Math.max(0, currentQty - 1);
      } else if (operation === "INPUT") {
        newQty = Math.max(0, quantity);
      } else if (operation === "REMOVE") {
        const { [lineItemId]: _, ...rest } = state.RegistrycartCounter;
        return { ...state, RegistrycartCounter: rest };
      }

      return {
        ...state,
        RegistrycartCounter: {
          ...state.RegistrycartCounter,
          [lineItemId]: {
            count: newQty,
            description: description ?? currentItem.description, // keep old if not provided
            isChange: isChange ?? currentItem.isChange ?? false,
            costMethod:costMethod ?? currentItem.costMethod,
          },
        },
      };
    }   
    case "REGISTRY_SET_CART_COUNTER_BATCH":
      if(action.payload?.type === "RESET_CART") {

        return {
          ...state,
          RegistrycartCounter: {}
        };
      } 
      else if(action.payload?.type === "BULK_DATA") {
        return {
          ...state,
          RegistrycartCounter: {
            ...state.RegistrycartCounter,
            ...action.payload?.data
          }
        };
      }
      return state;
    
    case "REGISTRY_SET_PART_SERIAL_CHECKS_API_DATA": 
        const registryUpdatedData =
        typeof action.payload === "function"
          ? action.payload(state.RegistrypartSerialChecksApiData)
          : action.payload;
      return { ...state, RegistrypartSerialChecksApiData: registryUpdatedData };
    

    default:
      return state;
  }
};  

export default tabDataReducer;
