import { StyleSheet, Text,TouchableOpacity } from 'react-native';
import React from 'react';
import { SubNavigation } from '../../navigation/SubNavigation';

const EnterPinLeftComponent = ({handleClearPassword,handleUsePasswordLogin,navigation,storedUser,pinManager}) => {
  return (
        pinManager === "PinManager" ? 
        (<TouchableOpacity
          onPress={() => {
            handleUsePasswordLogin();
            handleClearPassword();
            setTimeout(() => {
              SubNavigation({
                to: 'Homepage',
                params: storedUser,
                navigation: navigation,
              });
            }, 1000);
          }}>
          <Text style={styles.LeftComponentCancel}>Cancel</Text>
        </TouchableOpacity>)
        :
        (<TouchableOpacity
          onPress={() => {
            handleUsePasswordLogin();
            handleClearPassword();
            setTimeout(() => {
              SubNavigation({
                to: 'Login',
                params: storedUser,
                navigation: navigation,
              });
            }, 1000);
          }}>
          <Text style={styles.LeftComponentText}>Use Password Login</Text>
        </TouchableOpacity>)
  );
};

export default EnterPinLeftComponent;

const styles = StyleSheet.create({
      LeftComponentText: {
        fontSize: 16,
        fontWeight: '400',
        color: 'black',
      },

      LeftComponentCancel: {
        fontSize: 16,
        fontWeight: '400',
        color: 'black',
        marginLeft:'25%'
      },

});




