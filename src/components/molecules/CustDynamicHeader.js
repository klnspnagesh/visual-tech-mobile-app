import React from 'react';

import {
  SafeAreaView,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  JustifyContentProps,
  FontWeight,
  IconSizes,
} from '../../utils/Values';
import {HandleModeChange} from '../../utils/OrientationChange';
import Icon from 'react-native-vector-icons/Ionicons';
import {Image} from 'react-native';
import {
  BOTTOM_TAB_NAVIGATION,
  Status,
  Varaitions,
  WINDOWWIDTH,
} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {Dimensions} from 'react-native';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';

const FilterMain = '../../assets/Images/FilterIcon.png';
const BackArrow = '../../assets/Images/backArroweimg.png';

const CustDynamicHeader = ({route, navigation, title}) => {
  const [customerTotalData, setcustomerTotalData] = React.useState([]);
  console.log(route, 'cstroute');
  let orientation = HandleModeChange();

  const handleIconPress = () => {
    SubNavigation({
      to: 'CustomerEditScreen',
      params: {custNo: route?.custItem},
      navigation: navigation,
    });
  };

  const custData = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [route?.custItem],
        async (_, results) => {
          if (results.rows.length > 0) {
            let customerAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerAllData.push(results.rows.item(i));
              console.log(customerAllData, 'linealldata');
            }
            setcustomerTotalData(customerAllData);
          } else {
          }
        },
        (_, error) => {},
      );
    });
  };
  React.useEffect(() => {
    custData();
  }, []);
  return (
    <SafeAreaView>
      <View style={styles.mainView}>
        <View style={styles.subView}>
          <TouchableOpacity
            onPress={() => {
              // navigation.goBack();
              SubNavigation({
                to: BOTTOM_TAB_NAVIGATION,
                params: '',
                navigation: navigation,
                custItem: route?.custItem,
              });
            }}>
            <Image
              source={require(BackArrow)}
              style={{height: 24, width: 24}}
            />
          </TouchableOpacity>
          {customerTotalData?.map(item => (
            <View
              style={{
                flex: 1,
                flexDirection: FlexProps.DIRECTIONROW,
                justifyContent: 'space-between',
              }}>
              <View
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <TouchableOpacity>
                  <View style={{flexDirection: 'row'}}>
                    <Text numberOfLines={1} style={styles.title1}>
                      {item.name}
                    </Text>
                    <Text numberOfLines={1} style={styles.title2}>
                      {' '}
                      ({item.customer_id})
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
              {/* required code */}
              {route?.custItem?.status === Status.COMPLETED ? (
                ''
              ) : (
                <View>
                  {title === Strings.TITLECUSTINFO ? (
                    <TouchableOpacity onPress={handleIconPress}>
                      <Icon
                        name={'pencil'}
                        size={IconSizes.VERYSMALL}
                        color={Colors.shadow}
                        style={{height: 24, width: 24}}
                      />
                    </TouchableOpacity>
                  ) : (
                    ''
                  )}
                </View>
              )}
            </View>
          ))}
          {/* <View style={styles.flexDir}>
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
          </View> */}
        </View>
        {/* <View style={styles.bottomView}>
          <View style={styles.flexDir}>
            <Text style={styles.subText}>
              Work Order # {route?.params?.sono}
            </Text>
          </View>
        </View> */}

        <View style={styles.borderLine(orientation)} />
        {/* <View
          style={[styles.line, {borderBottomColor: Colors.searchbgColor}]}
        /> */}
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
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 12,
    // letterSpacing: 0.5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: 1,
  },
  title1: {
    color: Colors.black3,
    fontSize: FontsValues.MEDIUM,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.4,
  },
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
  },
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  }),
  mainView: {marginTop: 45},
});
