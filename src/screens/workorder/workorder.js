import React from 'react';
import {View,Text,TouchableOpacity} from 'react-native';

const Workorder=() =>{
  return (
    <View style={{flex:1,justifyContent:'center',alignItems:'center'}}>
      <TouchableOpacity>
      <Text style={{fontSize:20,color:"red",fontWeight:'bold'}}>Workorder Page</Text>
      </TouchableOpacity>
    </View>
  
  )
}
export default Workorder
