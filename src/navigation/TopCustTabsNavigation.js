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
import {SafeAreaView, StyleSheet} from 'react-native';
import {Image} from 'react-native';
import CustDynamicHeader from '../components/molecules/CustDynamicHeader';
import Colors from '../utils/Colors';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';

const Tab = createMaterialTopTabNavigator();
const renderCustInfo = (route, navigation) => (
  <CustInfo
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);
const renderCustLibrary = (route, navigation) => (
  <CustLibrary
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);
const renderSettings = (route, navigation) => (
  <CustSettings
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);

const TopCustTabsNavigation = ({route, navigation}) => {
  const [_title, setTitle] = React.useState(
    route?.params?.params?.customerName,
  );

  const handleBIcon = (focused, tabName) => {
    switch (tabName) {
      case Strings.TITLECUSTINFO:
        return (
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            size={IconSizes.SMALL}
          />
        );
      case Strings.TITLELIBRARY:
        return (
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            size={IconSizes.SMALL}
          />
        );
      case Strings.TITLECUSTSETTINGS:
        return (
          <Image
            source={focused ? require(FilledWrench) : require(UnFilledWrench)}
            size={IconSizes.SMALL}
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
            letterSpacing: LettersSpacing.NORMAL,
            fontSize: FontsValues.MEDIUM,
            height: 40,
          },
          tabBarScrollEnabled: true,
          tabBarItemStyle: {
            width: 124,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: 100,
            marginLeft: 18,
            justifyContent: JustifyContentProps.CONTENTCENTER,
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarIconStyle: {
            height: 40,
          },
        }}>
        <Tab.Screen
          name={Strings.TITLECUSTINFO}
          component={() => renderCustInfo(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTINFO),
          }}
          listeners={() => setTitle(Strings.TITLECUSTINFO)}
        />

        <Tab.Screen
          name={Strings.TITLELIBRARY}
          component={() => renderCustLibrary(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLELIBRARY),
          }}
          listeners={() => setTitle(Strings.TITLELIBRARY)}
        />

        <Tab.Screen
          name={Strings.TITLECUSTSETTINGS}
          component={() => renderSettings(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTSETTINGS),
          }}
          listeners={() => setTitle(Strings.TITLECUSTSETTINGS)}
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
