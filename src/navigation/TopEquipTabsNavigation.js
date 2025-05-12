import React, {useState, useEffect} from 'react';
import {
  View,
  Dimensions,
  StyleSheet,
  SafeAreaView,
  useWindowDimensions,
  Image,
  Text,
} from 'react-native';
import {TabView, TabBar} from 'react-native-tab-view';
import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';
import EquipDynamicHeader from '../components/molecules/EquipDynamicHeader';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
} from '../utils/Values';
import {useFontSize} from '../components/FontSizeContext';

const FilledDoc = require('../assets/Images/docfilled.png');
const UnFilledDoc = require('../assets/Images/docunfilled.png');
const FilledWrench = require('../assets/Images/FilledDocument.png');
const UnFilledWrench = require('../assets/Images/UnFilledDoc.png');
const FilledLibrary = require('../assets/Images/bookshelf.png');
const UnFilledLibrary = require('../assets/Images/Library.png');

const TopEquipTabsNavigation = ({route, navigation}) => {
  const layout = useWindowDimensions();
  const {fontSize, iconSize} = useFontSize();
  const _title =
    typeof route?.params?.params?.equipmentName === 'number'
      ? route?.params?.params?.equipObj?.name
      : route?.params?.params?.equipmentName;

  const [index, setIndex] = useState(0);
  const [scrName, setScrName] = useState(true); // true initially if Details is the first tab
  const [libraryProp, setLibraryProp] = useState(false);
  const [loadedTabs, setLoadedTabs] = useState([0]); // initially load the first tab

  const [routes] = useState([
    {key: 'info', title: 'Details'},
    {key: 'workflows', title: 'Work Orders'},
    {key: 'library', title: 'Library'},
  ]);

  useEffect(() => {
    if (!loadedTabs.includes(index)) {
      setLoadedTabs(prev => [...prev, index]);
    }
  }, [index]);

  const handleIndexChange = newIndex => {
    setIndex(newIndex);
    setScrName(newIndex === 0); // 'Details'
    setLibraryProp(newIndex === 2); // 'Library'
  };

  const renderScene = ({route: tabRoute}) => {
    const isVisible = loadedTabs.includes(
      routes.findIndex(r => r.key === tabRoute.key),
    );
    if (!isVisible) return null;

    switch (tabRoute.key) {
      case 'info':
        return (
          <EquipmentInfo
            route={route?.params?.params !== undefined ? route?.params : route}
            navigation={navigation}
          />
        );
      case 'workflows':
        return (
          <EquipmentWorkFlows
            route={route?.params?.params !== undefined ? route?.params : route}
            navigation={navigation}
          />
        );
      case 'library':
        return (
          <EquipmentLibrary
            route={route?.params?.params !== undefined ? route?.params : route}
            navigation={navigation}
          />
        );
      default:
        return null;
    }
  };

  const getTabIcon = (key, focused) => {
    switch (key) {
      case 'info':
        return focused ? FilledDoc : UnFilledDoc;
      case 'workflows':
        return focused ? FilledWrench : UnFilledWrench;
      case 'library':
        return focused ? FilledLibrary : UnFilledLibrary;
    }
  };

  const renderTabBar = props => (
    <TabBar
      {...props}
      tabStyle={{height: 40}}
      renderLabel={({route, focused}) => (
        <View style={styles.tabItem}>
          <Image
            source={getTabIcon(route.key, focused)}
            style={{
              width: increaseIconSize(IconSizes.MEDIUM, iconSize),
              height: increaseIconSize(IconSizes.MEDIUM, iconSize),
              resizeMode: 'contain',
              marginBottom: 2,
            }}
          />
          <Text
            style={{
              fontFamily: focused
                ? FontsFamily.SOFIAPROBOLD
                : FontsFamily.SOFIAPROMEDIUM,
              fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
              color: Colors.black,
              letterSpacing: LettersSpacing.NORMAL,
            }}>
            {route.title}
          </Text>
        </View>
      )}
      indicatorStyle={{backgroundColor: Colors.LibText, height: 2}}
      style={styles.tabBar}
    />
  );

  return (
    <SafeAreaView style={styles.container}>
      <EquipDynamicHeader
        title={_title}
        route={route?.params?.params !== undefined ? route?.params : route}
        navigation={navigation}
        reload={''}
        scrName={scrName}
        libraryProp={libraryProp}
      />
      <TabView
        navigationState={{index, routes}}
        renderScene={renderScene}
        renderTabBar={renderTabBar}
        onIndexChange={handleIndexChange}
        initialLayout={{width: layout.width}}
        lazy
        lazyPreloadDistance={0}
        swipeEnabled
      />
    </SafeAreaView>
  );
};

export default TopEquipTabsNavigation;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  tabBar: {
    backgroundColor: Colors.white,
    elevation: 0,
    shadowOpacity: 0,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
