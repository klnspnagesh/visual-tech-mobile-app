import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  FontWeight,
  increaseFontSize,
  FontsValues,
} from '../../../utils/Values';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

const Field = ({field}) => {
  const {fontSize} = useFontSize();
  let orientation = HandleModeChange();
  if (!field.name) {
    return null;
  }

  return (
    <View style={styles.autoLayout(orientation)}>
      {field?.required === true && (
        <View
          style={{
            flexDirection: 'row',
            paddingHorizontal:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 2) / 100
                : (WINDOWWIDTH * 4) / 100,
            width:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 50) / 100
                : WINDOWWIDTH,
          }}>
          <View style={styles.extraField(orientation)}>
            <Text style={styles.subTitle(fontSize)}>{field?.packcolumn}</Text>

            <View>
              <Text> : </Text>
            </View>
            <View>
              {field.required === true ? (
                <View style={{flexDirection: 'row'}}>
                  <Text style={{color: 'red', marginLeft: 3}}>* </Text>
                </View>
              ) : (
                <Text>{'  '}</Text>
              )}
            </View>
          </View>
          <View style={styles.selfTextField(orientation)}>
            <Text style={styles.keyFieldInput(orientation, fontSize)}>
              {field?.value}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  autoLayout: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,

    justifyContent: JustifyContentProps.CONTENTCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 50) / 100
        : WINDOWWIDTH,
  }),
  extraField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 25) / 100
        : (WINDOWWIDTH * 50) / 100,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_400,
    fontSize: 14,
    letterSpacing: 0.01,
    color: Colors.details,
  }),
  selfTextField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    borderRadius: 5,
  }),
  keyFieldInput: (orientation, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_500,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.Icon_black,
    borderRadius: 5,
    letterSpacing: 0.01,

    width:
      orientation === Varaitions.LANDSCAPE ? SearchDimensions.WIDTH75 : '65%',
  }),
  subTitle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.details,
  }),
});

const EquipmentInfoStyles = StyleSheet.create({
  required: {
    color: 'red', // Customize as needed
  },
});

export default Field;
