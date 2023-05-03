import React from 'react';
import {View,Text,TouchableOpacity} from 'react-native';
const Login = ({navigation}) => {
  const handleSubmit =()=>{
    navigation.navigate('BottomtabsNavigation')
  }
  return (

    <View style={{flex:1,justifyContent:'center',alignItems:'center'}}>
      <TouchableOpacity onPress={handleSubmit}>
      <Text style={{fontSize:20,color:"red",fontWeight:'bold'}}>Login Page</Text>
     
      </TouchableOpacity>
    </View>
  
  );
};
export default Login;

