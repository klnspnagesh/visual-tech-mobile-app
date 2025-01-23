import React from 'react';
import {View, Text, TextInput, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  FontWeight,
  UpdateAppModal,
  IconSizes,
  increaseFontSize,
  FontsValues,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

const Field = ({field}) => {
  const {fontSize, iconSize} = useFontSize();
  let orientation = HandleModeChange();
  if (!field.name) {
    return null;
  }

  return (
    <View style={styles.autoLayout(orientation)}>
      {field?.value?.length > 0 && (
        <View
          style={{
            flexDirection: 'row',
            paddingHorizontal:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 2) / 100
                : (WINDOWWIDTH * 4) / 100,
            // backgroundColor: 'red',
            width:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 50) / 100
                : WINDOWWIDTH,
          }}>
          <View style={styles.extraField(orientation)}>
            {/* { <Text style={EquipmentInfoStyles.required}>* </Text>} */}
            <Text style={styles.subTitle(fontSize)}>{field?.name}</Text>

            <View>
              <Text> : </Text>
            </View>

            {/* <View>
              <Text> : </Text>
            </View> */}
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
            {/* <TextInput
          style={styles.keyFieldInput(orientation)}
          placeholder={Strings.PLACEHOLDER}
          placeholderTextColor={Colors.TXTINPT}
          value={field?.value}
        /> */}
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  autoLayout: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    // paddingHorizontal: 20,
    alignItems: alignProps.ITEMSCENTER,
    // marginLeft: 20,

    justifyContent: JustifyContentProps.CONTENTCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 50) / 100
        : WINDOWWIDTH,
    // height: 40,
  }),
  extraField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    // alignItems: alignProps.ITEMSCENTER,
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 25) / 100
        : (WINDOWWIDTH * 50) / 100,
    // alignItems: 'center',
    // justifyContent: 'center',
    // height: 64,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_400,
    fontSize: 14,
    letterSpacing: 0.01,
    color: Colors.details,
  }),
  selfTextField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    // width:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWHEIGHT * 25) / 100
    //     : (WINDOWWIDTH * 50) / 100,
    // gap: 10,
    // height: 33,
    // backgroundColor: Colors.AddFields,
    borderRadius: 5,
    // justifyContent: 'center',
  }),
  keyFieldInput: (orientation, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_500,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.Icon_black,
    borderRadius: 5,
    // marginTop: 2,
    letterSpacing: 0.01,

    // paddingLeft: 12,
    width:
      orientation === Varaitions.LANDSCAPE ? SearchDimensions.WIDTH75 : '65%',
    // height: 33,
    // textAlign: UpdateAppModal.LEFT,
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
