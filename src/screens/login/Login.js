import React from 'react'
import {View,Text,TouchableOpacity} from 'react-native'
import { SubNavigation } from '../../navigation/SubNavigation'
import LoginStyles from '../login/LoginStyles'

const Login = ({navigation,route}) => {
    const handleSubmit =()=>{
        SubNavigation({to:'BottomtabsNavigation',params:'',navigate:navigation})
    }
  return (
   <View style={LoginStyles.mainView}>
    <TouchableOpacity onPress={handleSubmit}>
    <Text style={LoginStyles.textView}>Login</Text>
    </TouchableOpacity>
   </View>
  )
}

export default Login