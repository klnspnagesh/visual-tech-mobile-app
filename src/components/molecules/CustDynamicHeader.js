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
  paddingValues,
  FlexProps,
  JustifyContentProps,
  FontWeight,
} from '../../utils/Values';

import {Image} from 'react-native';
import {WINDOWWIDTH} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

const FilterMain = '../../assets/Images/FilterIcon.png';
const BackArrow = '../../assets/Images/BackArrow.png';

const CustDynamicHeader = ({route, navigation, title}) => {
  console.log(route, 'line28');
  return (
    <SafeAreaView>
      <View style={styles.mainView}>
        <View style={styles.subView}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Image source={require(BackArrow)} style={styles.backbutton} />
          </TouchableOpacity>

          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
            <Text numberOfLines={1} style={styles.title1}>
              {route?.params?.customerName}
            </Text>
            {title === Strings.TITLECUSTINFO && (
              <Text numberOfLines={1} style={styles.title2}>
                {' '}
                ({route?.params?.custNo})
              </Text>
            )}
          </View>

          <View style={styles.flexDir}>
            {title === Strings.TITLELIBRARY && (
              <View>
                <TouchableOpacity>
                  <Image
                    style={styles.image}
                    source={require(FilterMain)}
                    color={Colors.shadow}
                  />
                </TouchableOpacity>
              </View>
            )}
          </View>
        </View>
        <View style={styles.bottomView}>
          <View style={styles.flexDir}>
            <Text style={styles.subText}>
              Work Order # {route?.params?.sono}
            </Text>
          </View>
        </View>
        <View
          style={[styles.line, {borderBottomColor: Colors.searchbgColor}]}
        />
      </View>
    </SafeAreaView>
  );
};
export default CustDynamicHeader;

const styles = StyleSheet.create({
  line: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
  },
  subText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontWeight: FontWeight.WEIGHT_300,
    color: Colors.black3,
    fontSize: 16,
  },
  flexDir: {flexDirection: FlexProps.DIRECTIONROW},
  bottomView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  image: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  title2: {
    fontWeight: FontWeight.WEIGHT_600,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: 3,
  },
  title1: {
    color: Colors.black3,
    fontSize: FontsValues.SEMILARGE,
    fontWeight: FontWeight.BOLD,
  },
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
  mainView: {marginTop: 45},
});
