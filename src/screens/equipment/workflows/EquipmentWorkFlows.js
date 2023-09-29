import React from 'react';
import { View, TouchableOpacity, Image, StyleSheet } from 'react-native';
import CustomText from '../../../components/atoms/CustomText';
import { FlexProps, FontsFamily, FontsValues } from '../../../utils/Values';
import Colors from '../../../utils/Colors';

const EquipmentWorkFlows = ({route, navigation}) => {
  return (
    <View style={styles.container}>
      <TouchableOpacity>
        <View style={styles.woEqipLibInsideView}>
          <Image
            source={require('../../../assets/Images/Vector.png')}
            style={styles.eqptIconStyle}
          />
          <View>
            <CustomText
              txtStyle={styles.WoEquipLibText}
              text={'Equipment Workflows'}
            />
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginTop:25, // This makes the container take the full available space
    justifyContent: 'center', // Vertically center the child
    alignItems: 'center', // Horizontally center the child
  },
  woEqipLibInsideView: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 3,
  },
  eqptIconStyle: {
    height: 18,
    width: 22,
    marginTop: 2,
  },
  WoEquipLibText: {
    textDecorationLine: 'underline',
    marginTop: 2,
    fontSize: FontsValues.SMALL,
    color: Colors.LibText,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
});

export default EquipmentWorkFlows;
