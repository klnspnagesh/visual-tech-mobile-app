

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


        default:
            return state;
    }
};

export default Reducer;
