import { StyleSheet, Text,TouchableOpacity } from 'react-native';
import React from 'react';
import { SubNavigation } from '../../navigation/SubNavigation';
import {  FontsFamily, JustifyContentProps, alignProps } from '../../utils/Values';

const EnterPinLeftComponent = ({handleClearPassword,handleUsePasswordLogin,navigation,storedUser,pinManager,isLandscape}) => {
  return (
        pinManager === 'PinManager' ?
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
          <Text style={isLandscape ? styles.LeftComponentCancelLandscape : styles.LeftComponentCancel}>Cancel</Text>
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
        marginLeft:'25%',
        lineHeight:16,
        fontFamily:FontsFamily.ROBOTO,
        marginTop:'3%',
      },

      LeftComponentCancelLandscape: {
        display: 'flex',
        justifyContent: JustifyContentProps.CONTENTCENTER,
        alignItems: alignProps.ITEMSCENTER,
        position: 'absolute',
        marginTop:'2%',
        right:'-40%',
        lineHeight:16,
        letterSpacing:1,
        fontFamily:FontsFamily.ROBOTO,
    },

});




