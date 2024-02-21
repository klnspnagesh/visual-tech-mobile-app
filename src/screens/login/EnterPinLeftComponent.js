import { StyleSheet, Text, View ,TouchableOpacity ,Dimensions} from 'react-native';
import React from 'react';
import { SubNavigation } from '../../navigation/SubNavigation';

const EnterPinLeftComponent = ({handleClearPassword,handleUsePasswordLogin,navigation,storedUser}) => {
  return (
        <TouchableOpacity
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
        </TouchableOpacity>
  );
};

export default EnterPinLeftComponent;

const styles = StyleSheet.create({

    

      LeftComponentText: {
        fontSize: 16,
        fontWeight: '900',
        color: 'black',
      },

});




