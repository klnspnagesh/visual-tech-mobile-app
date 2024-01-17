import React from 'react';

import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  alignProps,
  FlexProps,
  FontWeight,
  JustifyContentProps,
  AttachmentDimensions,
} from '../../utils/Values';
import {Image} from 'react-native';
import {WINDOWWIDTH} from '../../utils/constants';
import Colors from '../../utils/Colors';

const CreateEQHeader = ({route, navigation, title}) => {
  return (
    <SafeAreaView>
      <View style={styles.headerDetails}>
        <View style={styles.threeViews}>
          <TouchableOpacity
            onPress={() => {
              navigation.goBack();
            }}>
            <Image
              source={require('../../assets/Images/BackArrow.png')}
              style={styles.backbutton}
            />
          </TouchableOpacity>
          <View style={styles.titleView}>
            <Text style={styles.titleColor}>{title}</Text>
          </View>
        </View>
        <View style={styles.eqinfoDetails}>
          <Text style={styles.eqinfoDetailsText}>AC Unit</Text>
          <Text style={styles.eqinfoDetailsText}>
            Work Order #{route?.sono}
          </Text>
          <Text style={styles.eqinfoDetailsText}>{route?.customerName}</Text>
        </View>
        <View style={[styles.bottomLine, {borderBottomColor: Colors.blue7}]} />
      </View>
    </SafeAreaView>
  );
};
export default CreateEQHeader;

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
    marginTop: 2,
  },
  jobStatusStyle: {
    alignSelf: alignProps.FLEXEND,
    marginRight: 1,
    marginTop: 8,
  },
  custName: {
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginLeft: 5,
    width: 80,
  },
  wotxtStyle: {
    fontSize: FontsValues.SMALL,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    marginTop: 5,
  },
  eqinfoDetails: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: alignProps.FLEXEND,
    marginTop: 5,
  },
  titleView: {
    marginLeft: 15,
    width: '75%',
    alignSelf: 'auto',
  },
  cameraIcon: {
    marginLeft: 20,
    flexDirection: FlexProps.DIRECTIONROW,
  },
  eqinfoDetailsText: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
  },
  titleColor: {
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontWeight: FontWeight.BOLD,
  },
  direction: {flexDirection: FlexProps.DIRECTIONROW},
  backbutton: {marginTop: 2},
  headerDetails: {marginTop: 40},
  threeViews: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 10,
    marginTop: 1,
  },
  filterMain: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: 20,
    height: 20,
  },
  filterMainTop: {flexDirection: FlexProps.DIRECTIONROW},
});
