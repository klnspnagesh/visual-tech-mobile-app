import {StyleSheet, Text, TouchableOpacity} from 'react-native';
import React from 'react';
import {SubNavigation} from '../../navigation/SubNavigation';
import {
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../utils/Values';
import {useFontSize} from '../../components/FontSizeContext';
import { StackActions } from '@react-navigation/native';
import { ReusalbeComponentTestIds } from '../../utils/AutomationTestId';

const EnterPinLeftComponent = ({
  handleClearPassword,
  handleUsePasswordLogin,
  navigation,
  storedUser,
  pinManager,
  isLandscape,
}) => {
  const {fontSize} = useFontSize();

  return pinManager === 'PinManager' ? (
    <TouchableOpacity
      onPress={() => {
        handleUsePasswordLogin();
        handleClearPassword();
        setTimeout(() => {
          navigation.dispatch(
            StackActions.replace('Homepage', storedUser)
        )
          // SubNavigation({
          //   to: 'Homepage',
          //   params: storedUser,
          //   navigation: navigation,
          // });
        }, 1000);
      }}>
      <Text
        style={
          isLandscape
            ? styles.LeftComponentCancelLandscape(fontSize)
            : styles.LeftComponentCancel(fontSize)
        }>
        Cancel
      </Text>
    </TouchableOpacity>
  ) : (
    <TouchableOpacity
      testID={ReusalbeComponentTestIds.usePassLogin2}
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
      <Text style={styles.LeftComponentText(fontSize)}>Use Password Login</Text>
    </TouchableOpacity>
  );
};

export default EnterPinLeftComponent;

const styles = StyleSheet.create({
  LeftComponentText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: '400',
    color: 'black',
  }),

  LeftComponentCancel: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontWeight: '400',
    color: 'black',
    marginLeft: '25%',
    fontFamily: FontsFamily.ROBOTO,
  }),

  LeftComponentCancelLandscape: fontSize => ({
    display: 'flex',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    position: 'absolute',
    marginTop: '2%',
    right: '-40%',
    lineHeight: 16,
    letterSpacing: 1,
    fontFamily: FontsFamily.ROBOTO,
  }),
});
