import React from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  IconSizes,
  FlexProps,
  JustifyContentProps,
} from '../utils/Values';
import {Dimensions, SafeAreaView, StyleSheet} from 'react-native';
import {Image, Text} from 'react-native';
import CustDynamicHeader from '../components/molecules/CustDynamicHeader';
import Colors from '../utils/Colors';
import CustEquipments from '../screens/customer/equipments/CustEquipments';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import {getCustomerInfoAsync} from '../services/WorkOrderService';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const Filledbreifcase = '../assets/Images/breifcase.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';
const FilledEquipment = '../assets/Images/Vector.png';
const UnFilledEquipment = '../assets/Images/filledEqpt.png';
const UnFilledBriefCase = '../assets/Images/unfilledbreifcase.png';

const Tab = createMaterialTopTabNavigator();
const renderCustInfo = (route, navigation, info) => (
  <CustInfo
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);
const renderCustLibrary = (route, navigation, info) => (
  <CustLibrary
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);
const renderSettings = (route, navigation, info) => (
  <CustSettings
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);

const renderCustEquipments = (route, navigation, info) => (
  <CustEquipments
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);

const TopCustTabsNavigation = ({route, navigation}) => {
  console.log(route, 'navigation');
  const [_title, setTitle] = React.useState(
    route?.params?.params?.customerName,
  );

  const [startIndex, setStartIndex] = React.useState(0);
  const [endIndex, setEndIndex] = React.useState(3);
  const [info, setInfo] = React.useState('');

  const getCustomerWorkOrdersList = React.useCallback(async () => {
    // setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    // console.log(
    //   user,
    //   route?.params?.custNo,
    //   startIndex,
    //   endIndex,
    //   'line72beforeres',
    // );
    const res = await getCustomerInfoAsync(
      route?.params?.params?.custNo,
      user,
      startIndex,
      endIndex,
    );
    console.log(res, 'toptabs', startIndex, endIndex);
    setInfo(res?.data);
  }, [endIndex, route?.params?.params?.custNo, startIndex]);

  React.useEffect(() => {
    getCustomerWorkOrdersList();
  }, [getCustomerWorkOrdersList]);

  const CustomTabLabel = ({label, focused}) => (
    <Text
      numberOfLines={1}
      style={{
        textTransform: 'none',
        fontFamily: FontsFamily.SOFIAPROBOLD,
        fontSize: FontsValues.SMALL,
        height: 40,
        maxWidth: '100%',
        color: focused ? 'blue' : 'black',
      }}>
      {label}
    </Text>
  );

  const handleBIcon = (focused, tabName) => {
    switch (tabName) {
      case Strings.TITLECUSTINFO:
        return (
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            style={{height: 20, width: 20}}
          />
        );
      case Strings.TITLELIBRARY:
        return (
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            style={{height: 20, width: 20}}
          />
        );
      case Strings.TITLECUSTSETTINGS:
        return (
          <Image
            source={
              focused ? require(Filledbreifcase) : require(UnFilledBriefCase)
            }
            style={{height: 20, width: 20}}
          />
        );

      case Strings.TITLECUSTEQUIPMENTS:
        return (
          <Image
            source={
              focused ? require(UnFilledEquipment) : require(FilledEquipment)
            }
            style={{height: 20, width: 20, marginLeft: 8}}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.MainView}>
      <CustDynamicHeader
        title={_title}
        route={route.params}
        navigation={navigation}
        reload={''}
      />

      <Tab.Navigator
        initialRouteName={
          route.params?.screenName ? Strings.WORKFLOW : Strings.DETAILS
        }
        screenOptions={{
          tabBarLabelStyle: {
            textTransform: 'none',
            fontFamily: FontsFamily.SOFIAPROBOLD,
            // letterSpacing: LettersSpacing.NORMAL,
            fontSize: FontsValues.SMALLSEMI,
            height: 40,
            width: '80%',
          },
          tabBarScrollEnabled: true,
          tabBarItemStyle: {
            width: Dimensions.get('window').width / 4,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: Dimensions.get('window').width / 4,
            // marginLeft: 10,
            justifyContent: JustifyContentProps.CONTENTCENTER,
          },
          tabBarStyle: {
            width: Dimensions.get('window').width,
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarIconStyle: {
            height: 40,
            width: '20%',
          },
        }}>
        <Tab.Screen
          name={Strings.TITLECUSTINFO}
          component={() => renderCustInfo(route, navigation, info)}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTINFO),
            tabBarLabel: ({focused}) => (
              <CustomTabLabel label={Strings.TITLECUSTINFO} focused={focused} />
            ),
          }}
          listeners={() => setTitle(Strings.TITLECUSTINFO)}
        />
        <Tab.Screen
          name={Strings.TITLECUSTSETTINGS}
          component={() => renderSettings(route, navigation, info)}
          // initialParams={info}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTSETTINGS),
            tabBarLabel: ({focused}) => (
              <CustomTabLabel
                label={Strings.TITLECUSTSETTINGS}
                focused={focused}
              />
            ),
          }}
          listeners={() => setTitle(Strings.TITLECUSTSETTINGS)}
        />
        <Tab.Screen
          name={Strings.TITLECUSTEQUIPMENTS}
          // initialParams={info}
          component={() => renderCustEquipments(route, navigation)}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTEQUIPMENTS),
            tabBarLabel: ({focused}) => (
              <CustomTabLabel
                label={Strings.TITLECUSTEQUIPMENTS}
                focused={focused}
              />
            ),
          }}
          listeners={() => setTitle(Strings.TITLECUSTEQUIPMENTS)}
        />

        <Tab.Screen
          name={Strings.TITLELIBRARY}
          component={() => renderCustLibrary(route, navigation, info)}
          // initialParams={info}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLELIBRARY),
            tabBarLabel: ({focused}) => (
              <CustomTabLabel label={Strings.TITLELIBRARY} focused={focused} />
            ),
          }}
          listeners={() => setTitle(Strings.TITLELIBRARY)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};
export default TopCustTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
