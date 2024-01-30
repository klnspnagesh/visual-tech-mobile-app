import React from 'react'

const Reducer = (state,action) =>{
    switch(action.type){
       case"HASPIN":
       return{
        ...state,
        hasPin:action.payload
       }

       case"CLEAR_PIN":
       return{
        ...state,
        hasPin:false
       }
       
       case"SET_PIN":
       return{
        ...state,
        hasPin:true
       }

        default:
            return state
    }
}

export default Reducer