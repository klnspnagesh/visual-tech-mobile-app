import React, {createContext} from 'react';
import {StyleSheet, View} from 'react-native';
import {FlexProps} from '../../utils/Values';


export const ButtonRowContext = createContext(false);


const ROW_GAP = 10;


const ButtonRow = ({children, style, gap = ROW_GAP}) => (
  <ButtonRowContext.Provider value={true}>
    <View style={[styles.row, {gap}, style]}>{children}</View>
  </ButtonRowContext.Provider>
);

export default ButtonRow;

const styles = StyleSheet.create({
  row: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
});
