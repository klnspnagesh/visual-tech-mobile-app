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
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {Varaitions} from '../../../utils/constants';

const Field = ({field}) => {
  let orientation = HandleModeChange();
  if (!field.name) {
    return null;
  }
  return (
    <View style={styles.autoLayout}>
      <View style={styles.extraField(orientation)}>
        {field.required && <Text style={EquipmentInfoStyles.required}>* </Text>}
        <Text style={styles.subTitle} numberOfLines={3}>
          {field?.name}
        </Text>
      </View>
      <View style={styles.selfTextField}>
        <TextInput
          style={styles.keyFieldInput(orientation)}
          placeholder={Strings.PLACEHOLDER}
          placeholderTextColor={Colors.TXTINPT}
          value={field?.value}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  autoLayout: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    width: SearchDimensions.WIDTH100,
    height: 40,
  },
  extraField: orientation => ({
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTH25
        : SearchDimensions.WIDTHORIENTATION,
    height: 64,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_400,
    fontSize: 14,
    letterSpacing: 0.01,
    color: Colors.details,
  }),
  selfTextField: {
    flexDirection: FlexProps.DIRECTIONROW,
    gap: 10,
    height: 33,
    backgroundColor: Colors.AddFields,
    borderRadius: 5,
  },
  keyFieldInput: orientation => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.WEIGHT_500,
    fontSize: 12,
    borderRadius: 5,
    letterSpacing: 0.01,
    paddingLeft: 12,
    width:
      orientation === Varaitions.LANDSCAPE
        ? SearchDimensions.WIDTH75
        : SearchDimensions.WIDTH50,
    height: 33,
    textAlign: UpdateAppModal.LEFT,
  }),
  subTitle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 14,
    color: Colors.details,
  },
});

const EquipmentInfoStyles = StyleSheet.create({
  required: {
    color: 'red', // Customize as needed
  },
});

export default Field;
