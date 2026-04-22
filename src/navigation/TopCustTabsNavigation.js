import React, { useEffect, useMemo, useState, useRef } from 'react';
import { View, Text, StyleSheet, useWindowDimensions, Animated , Pressable} from 'react-native';
import { TabView } from 'react-native-tab-view';

import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';
import CustEquipments from '../screens/customer/equipments/CustEquipments';

import CustDynamicHeader from '../components/molecules/CustDynamicHeader';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import BriefCaseOutlineIcon from '../assets/Images/BreifCaseunfilled.svg';
import BriefCaseIcon from '../assets/Images/BriefCase.svg';
import EqptOutlineIcon from '../assets/Images/EqptOutline.svg';
import EqptIcon from '../assets/Images/equipment.svg';
import BookShelfIcon from '../assets/Images/bookshelf.svg';
import BookShelfOutlineIcon from '../assets/Images/BookShelfOutline.svg';
import { scale } from '../utils/Responsive';
import { FontsFamily, FontsValues } from '../utils/Values';

// --------------------------------------------------

const ICONS = {
  details: [FileIcon, FileOutlineIcon],
  settings: [BriefCaseIcon, BriefCaseOutlineIcon],
  equipments: [EqptIcon, EqptOutlineIcon],
  library: [BookShelfIcon, BookShelfOutlineIcon],
};

// --------------------------------------------------

const TopCustTabsNavigation = ({ route, navigation }) => {

  const layout = useWindowDimensions();
  const IS_LARGE_SCREEN = layout.width > 500;

  const params = route?.params?.params ?? route?.params;
 // Read screen param and set initial tab index
  const getInitialIndex = () => {
    switch (params?.screen) {
      case 'settings': return 1;
      case 'equipments': return 2;
      case 'library': return 3;
      default: return 0;
    }
  };

  const [index, setIndex] = useState(getInitialIndex); // lazy initializer
  const [title, setTitle] = useState(
    route?.params?.custItem?.Customer?.name
  );

  const routes = useMemo(() => ([
    { key: 'details', title: Strings.TITLECUSTINFO },
    { key: 'settings', title: Strings.TITLECUSTSETTINGS },
    { key: 'equipments', title: Strings.TITLECUSTEQUIPMENTS },
    { key: 'library', title: Strings.TITLELIBRARY },
  ]), []);

  // replaces screenListeners
  useEffect(() => {
    setTitle(routes[index]?.title);
  }, [index, routes]);

  const renderScene = ({ route }) => {
    switch (route.key) {
      case 'details':
        return <CustInfo route={{ params }} navigation={navigation} />;
      case 'settings':
        return <CustSettings route={{ params }} navigation={navigation} />;
      case 'equipments':
        return <CustEquipments route={{ params }} navigation={navigation} />;
      case 'library':
        return <CustLibrary route={{ params }} navigation={navigation} />;
      default:
        return null;
    }
  };

  return (
    <View style={styles.MainView}>

      <CustDynamicHeader
        title={title}
        route={params}
        navigation={navigation}
        reload=""
      />

      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        lazy
        swipeEnabled
        renderTabBar={(props) => (
          <CustomerTabBar
            {...props}
            isLargeScreen={IS_LARGE_SCREEN}
          />
        )}
      />

    </View>
  );
};

export default TopCustTabsNavigation;

// --------------------------------------------------
// Custom Tab Bar (mirrors existing UI)
// --------------------------------------------------

const CustomerTabBar = ({ navigationState, jumpTo, isLargeScreen }) => {

  const translateX = useRef(new Animated.Value(0)).current;
  const [tabWidth, setTabWidth] = useState(0);

  const onLayout = (e) => {
    const width = e.nativeEvent.layout.width;
    setTabWidth(width / navigationState.routes.length);
  };

  useEffect(() => {
    if (!tabWidth) return;

    Animated.spring(translateX, {
      toValue: navigationState.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [navigationState.index, tabWidth]);

  return (
    <View onLayout={onLayout} style={styles.tabBarContainer}>

      {/* 🔥 Animated underline */}
      {tabWidth > 0 && (
        <Animated.View
          style={[
            styles.indicator,
            {
              width: tabWidth,
              transform: [{ translateX }],
            },
          ]}
        />
      )}

      {navigationState.routes.map((route, index) => {
        const focused = navigationState.index === index;
        const [ActiveIcon, InactiveIcon] = ICONS[route.key];
        const Icon = focused ? ActiveIcon : InactiveIcon;

        return (
          <Pressable
            key={route.key}
            onPress={() => jumpTo(route.key)}
            style={[
              styles.tabItemWrapper,
              isLargeScreen && styles.landscapeItem,
            ]}
          >
            <Icon height={24} width={24} />
            <Text
              style={[
                styles.tabLabel,
                { color: focused ? '#050709' : '#ccc' },
              ]}
            >
              {route.title}
            </Text>
          </Pressable>
        );
      })}

    </View>
  );
};


// --------------------------------------------------

const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },

  tabBarContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
  },

  tabItemWrapper: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabLabel: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily:FontsFamily.SOFIAPROBOLD,
    marginTop:scale(2),
    paddingHorizontal:4
  },
  indicator: {
  position: 'absolute',
  bottom: 0,
  height: 2,
  backgroundColor: Colors.LibText,
},
landscapeItem: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
},
});
