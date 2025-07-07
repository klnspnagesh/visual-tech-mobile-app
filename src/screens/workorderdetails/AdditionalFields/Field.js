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

  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };

  return (
    <View style={styles.autoLayout(orientation)}>
      {field?.additional === true && field?.view === true && (
        // field?.value?.trim() !== '' &&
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
            <Text style={styles.subTitle(fontSize)}>{field.name}</Text>
            <Text> : </Text>
            {field?.additional === true && field?.required === true && (
              <Text style={{color: 'red', marginLeft: 3}}>* </Text>
            )}
            {console.log(field, 'tests>>>>>>>askjhd>>>>>>>>')}
            <View style={styles.selfTextField(orientation)}>
              {field?.control_type === 'Date' ? (
                <Text style={styles.keyFieldInput(orientation, fontSize)}>
                  {formatViewDate(field?.value)}
                </Text>
              ) : (
                <Text style={styles.keyFieldInput(orientation, fontSize)}>
                  {field?.value}
                </Text>
              )}
            </View>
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
        ? (WINDOWHEIGHT * 40) / 100
        : (WINDOWWIDTH * 40) / 100,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_400,
    fontSize: 14,
    letterSpacing: 0.01,
    color: Colors.details,
  }),
  selfTextField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    borderRadius: 5,
    marginLeft: 3,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 98) / 100
        : (WINDOWWIDTH * 60) / 100,
  }),
  keyFieldInput: (orientation, fontSize) => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_500,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.Icon_black,

    borderRadius: 5,
    letterSpacing: 0.01,
  }),
  subTitle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.details,
    // width: (WINDOWWIDTH * 30) / 100,
  }),
});

const EquipmentInfoStyles = StyleSheet.create({
  required: {
    color: 'red', // Customize as needed
  },
});

export default Field;
