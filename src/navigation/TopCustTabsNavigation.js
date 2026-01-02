import React, {useEffect} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  increaseFontSize,
} from '../utils/Values';
import {StyleSheet,View,useWindowDimensions} from 'react-native';
import CustDynamicHeader from '../components/molecules/CustDynamicHeader';
import Colors from '../utils/Colors';
import CustEquipments from '../screens/customer/equipments/CustEquipments';
import {Varaitions} from '../utils/constants';
import {useIsFocused} from '@react-navigation/native';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import BriefCaseOutlineIcon from '../assets/Images/BreifCaseunfilled.svg';
import BriefCaseIcon from '../assets/Images/BriefCase.svg';
import EqptOutlineIcon from '../assets/Images/EqptOutline.svg';
import EqptIcon from '../assets/Images/equipment.svg';
import BookShelfIcon from '../assets/Images/bookshelf.svg';
import BookShelfOutlineIcon from '../assets/Images/BookShelfOutline.svg';
const Tab = createMaterialTopTabNavigator();


  const getLabelIcon = (label, focus) => {
    switch (label) {
      case 'Details':
        return focus ? (
          <FileIcon height={20} width={20} />
        ) : (
          <FileOutlineIcon height={20} width={20} />
        );

      case Strings.TITLECUSTSETTINGS:
        return focus ? (
          <BriefCaseIcon height={20} width={20} />
        ) : (
          <BriefCaseOutlineIcon height={20} width={20} />
        );

      case Strings.TITLECUSTEQUIPMENTS:
        return focus ? (
          <EqptIcon height={20} width={20} />
        ) : (
          <EqptOutlineIcon height={20} width={20} />
        );

      case Strings.TITLELIBRARY:
        return focus ? (
          <BookShelfIcon height={20} width={20} />
        ) : (
          <BookShelfOutlineIcon height={20} width={20} />
        );
 
      default:
        return focus ? (
          <FileIcon height={20} width={20}/>
        ) : (
          <FileOutlineIcon height={20} width={20} />
        );
    }
  };



const renderCustInfo = (route, navigation, info) => (
  <CustInfo route={route?.params?.params !== undefined ? route?.params : route} navigation={navigation} data={info} />
);

const renderCustLibrary = (route, navigation, info) => (
  <CustLibrary route={route?.params?.params !== undefined ? route?.params : route} navigation={navigation} data={info} />
);
const renderSettings = (route, navigation, info) => (
  <CustSettings route={route?.params?.params !== undefined ? route?.params : route}
 navigation={navigation}
 data={info}
  />
);

const renderCustEquipments = (route, navigation, info) => (
  <CustEquipments
    route={route?.params?.params !== undefined ? route?.params : route}
    navigation={navigation}
    data={info}
  />
);

const TopCustTabsNavigation = ({route, navigation}) => {
  const [_title, setTitle] = React.useState(route?.params?.custItem?.Customer?.name);
  const [info, setInfo] = React.useState('');

    const { width } = useWindowDimensions();
  const IS_LARGE_SCREEN = width > 500;

  const MemoCustInfoComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useEffect(() => setShouldRender(isFocused), [isFocused]);
    return shouldRender ? renderCustInfo(route, navigation, info) : null;
  });

  const MemoCustWorkOrderComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useEffect(() => setShouldRender(isFocused), [isFocused]);
    return shouldRender ? renderSettings(route, navigation, info) : null;
  });

  const MemoCustEquipmentComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useEffect(() => setShouldRender(isFocused), [isFocused]);
    return shouldRender ? renderCustEquipments(route, navigation, info) : null;
  });

  const MemoCustLibraryComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useEffect(() => setShouldRender(isFocused), [isFocused]);
    return shouldRender ? renderCustLibrary(route, navigation, info) : null;
  });

  return (
    <View style={styles.MainView}>
      <CustDynamicHeader
        title={_title}
        route={route?.params}
        navigation={navigation}
        reload={''}
      />
      <Tab.Navigator
        screenOptions={{
          tabBarLabelPosition: IS_LARGE_SCREEN ? 'beside-icon' : 'below-icon',
          tabBarItemStyle: [
            styles.tabBarItemStyle,
            IS_LARGE_SCREEN && styles.tabItemLandscape,
          ],
          tabBarLabelStyle: [
            styles.tabBarLabelStyle,
            { fontSize: IS_LARGE_SCREEN ? 14 : 12 },
          ],
          tabBarActiveTintColor: '#050709',
          tabBarInactiveTintColor: '#ccc',
          tabBarIndicatorStyle: styles.tabBarIndicatorStyle,
          lazy: true,
        }}
        screenListeners={({ route }) => {
          setTitle(route.name)

        }}
      >
        <Tab.Screen
          name={Strings.TITLECUSTINFO}
          options={{
            tabBarIcon: ({ focused }) =>
              getLabelIcon('Details', focused),
            tabBarItemStyle:IS_LARGE_SCREEN
              ? styles.tabItemLandscape
              : styles.tabItemPortrait,
            unmountOnBlur: true,
          }}
          children={() => (
            <MemoCustInfoComponent
              route={route}
              navigation={navigation}
              info={info}
            />
          )}
          listeners={() => setTitle(Strings.TITLECUSTINFO)}
        />

        <Tab.Screen
          name={Strings.TITLECUSTSETTINGS}
          options={{
            tabBarIcon: ({ focused }) =>
              getLabelIcon(Strings.TITLECUSTSETTINGS, focused),
            tabBarItemStyle: IS_LARGE_SCREEN
              ? styles.tabItemLandscape
              : styles.tabItemPortrait,
            unmountOnBlur: true,
          }}
          children={() => <MemoCustWorkOrderComponent route={route} navigation={navigation} info={info} />}
          listeners={() => setTitle(Strings.TITLECUSTSETTINGS)}
        />
        <Tab.Screen
          name={Strings.TITLECUSTEQUIPMENTS}
          options={{
            tabBarIcon: ({ focused }) =>
              getLabelIcon(Strings.TITLECUSTEQUIPMENTS, focused),
            tabBarItemStyle: IS_LARGE_SCREEN
              ? styles.tabItemLandscape
              : styles.tabItemPortrait,
            unmountOnBlur: true,
          }}
          children={() => <MemoCustEquipmentComponent route={route} navigation={navigation} info={info} />}
          listeners={() => setTitle(Strings.TITLECUSTEQUIPMENTS)}
        />
        <Tab.Screen
          name={Strings.TITLELIBRARY}
          options={{
            tabBarIcon: ({ focused }) =>
              getLabelIcon(Strings.TITLELIBRARY, focused),
            tabBarItemStyle: IS_LARGE_SCREEN
              ? styles.tabItemLandscape
              : styles.tabItemPortrait,
            unmountOnBlur: true,
          }}
          children={() => <MemoCustLibraryComponent route={route} navigation={navigation} info={info} />}
          listeners={() => setTitle(Strings.TITLELIBRARY)}
        />
      </Tab.Navigator>
    </View>
  );
};

export default TopCustTabsNavigation;

const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
    tabBarItemStyle: {
      // padding: 0,
      // paddingVertical: 2,
    },
    tabBarLabelStyle:{
      // fontSize: 14,
      letterSpacing: 0.1,
       fontWeight:'700',
      fontFamily: 'Roboto',
      textAlign: 'center',
  },
    tabBarIndicatorStyle: {
    backgroundColor: Colors.LibText,
  },
    tabItemPortrait: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 0,
  },
  tabItemLandscape: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});