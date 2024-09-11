import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import CommonEquipObj from '../CommonEquipObj';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';

const AddEquipmentCard = ({item, handleEqipCard}) => {
  const eqItem = CommonEquipObj(item);
  const {fontSize, iconSize} = useFontSize();
  return (
    <TouchableOpacity
      style={styles.equipCard}
      onPress={() => handleEqipCard(item)}>
      <Text style={styles.equipName(fontSize)}>
        {eqItem?.name?.equipment_type_name}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          paddingHorizontal: 5,
        }}>
        <View style={{width: (WINDOWWIDTH * 47) / 100}}>
          <Text numberOfLines={1}>Model: {eqItem?.model_number}</Text>
        </View>
        <View style={{width: (WINDOWWIDTH * 47) / 100, flexDirection: 'row'}}>
          <Text> Serial No: </Text>
          <Text style={{color: ''}}>{eqItem?.serial_number}</Text>
        </View>
      </View>
      {/* <View style={styles.secondLine}>
        <Text style={styles.modalNoKey(fontSize)}>
          Model:
          <Text style={styles.modalNoValue(fontSize)}>
            {eqItem?.model_number}
          </Text>
        </Text>
        <Text style={styles.serialKey(fontSize)}>
          Serial No:
          <Text style={styles.modalNoValue(fontSize)}>
            {eqItem?.serial_number}
          </Text>
        </Text>
      </View> */}
    </TouchableOpacity>
  );
};

export default AddEquipmentCard;

const styles = StyleSheet.create({
  equipCard: {
    width: '98%',
    height: 'auto',
    padding: 5,
    borderWidth: 1,
    alignSelf: alignProps.SELFCENTER,
    borderColor: Colors.TXTINPT,
    // marginTop: 10,
    // backgroundColor: 'red',
    borderRadius: 5,
    marginTop: 8,
  },
  secondLine: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    justifyContent: JustifyContentProps.FLEXSTART,
    paddingLeft: 4,
    backgroundColor: 'red',
    width: (WINDOWWIDTH * 50) / 100,
  },
  equipName: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    paddingHorizontal: 5,
  }),
  modalNoKey: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
  }),
  modalNoValue: fontSize => ({
    color: Colors.detailsSearch,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    width: 30,
  }),
  serialKey: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    letterSpacing: 0.18,
    backgroundColor: 'green',
    width: (WINDOWWIDTH * 50) / 100,
    // marginLeft: 20,
  }),
});
