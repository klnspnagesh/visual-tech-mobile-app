import React, {createContext} from 'react';
import {StyleSheet, View} from 'react-native';
import {FlexProps} from '../../utils/Values';


export const DynamicButtonGroupContext = createContext(false);


const GROUP_GAP = 10;


const DynamicButtonGroup = ({children, style, gap = GROUP_GAP}) => (
  <DynamicButtonGroupContext.Provider value={true}>
    <View style={[styles.row, {gap}, style]}>{children}</View>
  </DynamicButtonGroupContext.Provider>
);

export default DynamicButtonGroup;

const styles = StyleSheet.create({
  row: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
});
