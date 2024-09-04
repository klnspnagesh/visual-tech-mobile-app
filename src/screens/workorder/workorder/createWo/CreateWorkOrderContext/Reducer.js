

const Reducer = (state,action) =>{
    switch (action.type){
        case 'API_DATA':
        return {
            ...state,
            data:action.payload,
        };

        case 'CONTACT_STATUS_CHANGE':
            return {
                ...state,
                contactListModalStatus:action.payload,
            };

        case 'TIMEPICKER_STATUS_CHANGE':
             return {
                ...state,
                timePickerStatus:action.payload,
                };

        case 'DATEPICKER_STATUS_CHANGE':
                    return {
                       ...state,
                       datePickerStatus:action.payload,
                       };

        case 'MEDIAMODAL_STATUS_CHANGE':
                    return {
                        ...state,
                        mediaStatus:action.payload,
                       };



        case 'DUPMODAL_STATUS_CHANGE':
                        return {
                            ...state,
                            duplicateModalStatus:action.payload,
                           };

        case 'WORK_FLOW_MODAL_OPEN':
                            return {
                                ...state,
                                workFlowModal:true,
                               };

        case 'WORK_FLOW_MODAL_CLOSE':
                        return {
                            ...state,
                            workFlowModal:false,
                           };

        case 'WORK_FLOW_STATUS':
                            return {
                                ...state,
                                workFlowStatus:action.payload,
                               };


        case 'WORK_FLOW_CONFORM':
                            return {
                                 ...state,
                                    WfConformClick:action.payload,
                                   };

        case 'TRANSACTION_STATUS_INPROGRESSION':
                            return {
                                ...state,
                                  transactionProcess:true,
                                   };

        case 'TRANSACTION_STATUS_COMPLETE':
                            return {
                                ...state,
                                transactionProcess:false,
                                    };

        default:
            return state;
    }
};

export default Reducer;
