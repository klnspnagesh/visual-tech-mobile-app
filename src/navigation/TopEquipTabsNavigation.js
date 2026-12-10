import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Pressable,
  Text,
  useWindowDimensions,
} from 'react-native';
import { TabView } from 'react-native-tab-view';
import { EventRegister } from 'react-native-event-listeners';

import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';

import EquipDynamicHeader from '../components/molecules/EquipDynamicHeader';
import Colors from '../utils/Colors';
import { useFontSize } from '../components/FontSizeContext';
import {theme, SvgTint, useThemeColors} from '../theme';

// icons
import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import ClipboardIcon from '../assets/Images/clipboard.svg';
import ClipBoardOutlineIcon from '../assets/Images/ClipBoardOutline.svg';
import BookShelfIcon from '../assets/Images/bookshelf.svg';
import BookShelfOutlineIcon from '../assets/Images/BookShelfOutline.svg';
import { scale } from '../utils/Responsive';
import { getRolePermission } from '../utils/rolePermissions';
import { top_tabs_test_ids } from '../utils/AutomationTestId';
import { useRenamedText } from '../Hooks/usePageNames';
import { EQUIPMENT_SYNCED_EVENT } from '../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { useWalkthroughTarget } from '../components/organisms/walkthrough/walkthroughRegistry';
import { EQUIPMENT_DETAILS_TOUR_ID } from '../screens/equipment/info/EquipmentDetailsWalkthrough';
import { EQUIPMENT_WORK_ORDERS_TOUR_ID } from '../screens/equipment/workflows/EquipmentWorkOrdersWalkthrough';
import { EQUIPMENT_LIBRARY_TOUR_ID } from '../screens/equipment/library/EquipmentLibraryWalkthrough';

// Each tab has its own page tour; the scene mounts it (see renderScene) and
// the header and tab bar register their steps under the active tab's tour.
const TAB_TOUR_IDS = {
  details: EQUIPMENT_DETAILS_TOUR_ID,
  workOrders: EQUIPMENT_WORK_ORDERS_TOUR_ID,
  library: EQUIPMENT_LIBRARY_TOUR_ID,
};

// --------------------------------------------------
// Custom Tab Bar (converted from MyTabBar)
// --------------------------------------------------

const MyTabBar = ({ navigationState, jumpTo, fontSize, iconSize, walkthroughTourId = null }) => {
  const { width } = useWindowDimensions();
  const tabsTourRef = useWalkthroughTarget(walkthroughTourId, 'tabs');
  const IS_LARGE_SCREEN = width > 500;

  const translateX = useRef(new Animated.Value(0)).current;
  const tabWidth = width / navigationState.routes.length;
  // Active tab: the tenant's tertiary colour, as on web (see TopTabsTabBar).
  const themeColors = useThemeColors();
  // Tab titles stay the built-in text for matching; renamed pages show here.
  const rt = useRenamedText();

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: navigationState.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [navigationState.index, tabWidth]);

  const iconSizeValue = 24;

  const getIcon = (key, focused) => {
    switch (key) {
      case 'details':
        return focused
          ? <FileIcon width={iconSizeValue} height={iconSizeValue} />
          : <FileOutlineIcon width={iconSizeValue} height={iconSizeValue} />;
      case 'workOrders':
        return focused
          ? <ClipboardIcon width={iconSizeValue} height={iconSizeValue} />
          : <ClipBoardOutlineIcon width={iconSizeValue} height={iconSizeValue} />;
      case 'library':
        return focused
          ? <BookShelfIcon width={iconSizeValue} height={iconSizeValue} />
          : <BookShelfOutlineIcon width={iconSizeValue} height={iconSizeValue} />;
    }
  };

  return (
    <View ref={tabsTourRef} collapsable={false} style={{ flexDirection: 'row' }}>
      <Animated.View
        style={{
          position: 'absolute',
          height: 2,
          width: tabWidth,
          bottom: 0,
          backgroundColor: themeColors.tertiaryTabInk,
          transform: [{ translateX }],
        }}
      />

      {navigationState.routes.map((route, index) => {
        const focused = navigationState.index === index;

        return (
          <Pressable
            key={route.key}
            testID={top_tabs_test_ids.equipment_top_tab(route.key)}
            onPress={() => jumpTo(route.key)}
            style={[
              styles.tabContainer,
              {
                flexDirection: IS_LARGE_SCREEN ? 'row' : 'column',
              },
            ]}
          >
            {focused ? (
              // OLD: <SvgTint color={themeColors.tertiary} surface={Colors.white}>
              <SvgTint color={themeColors.tertiaryTabInk} surface={themeColors.body}>
                {getIcon(route.key, focused)}
              </SvgTint>
            ) : (
              getIcon(route.key, focused)
            )}
            {/* Same treatment as TopTabsTabBar: one size across tabs, one
                line, shrink-to-fit as the fallback. */}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={[
                styles.detailsText(focused, fontSize),
                { marginLeft: IS_LARGE_SCREEN ? 6 : 0 },
                // The active label takes the active icon's colour.
                // OLD: focused && { color: themeColors.tertiary },
                focused && { color: themeColors.tertiaryTabInk },
              ]}
            >
              {rt(route?.title)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
};

// --------------------------------------------------
// Main Component
// --------------------------------------------------

const TopEquipTabsNavigation = ({ route, navigation }) => {

  const { fontSize, iconSize } = useFontSize();
  const layout = useWindowDimensions();

  const params = route?.params?.params ?? route?.params;

  const canViewEquipmentDetails = getRolePermission('equipment.details.view');
  const canViewDetailsTab = getRolePermission('equipment.details.tabs.info');
  const canViewWorkOrdersTab = getRolePermission('equipment.details.tabs.workOrders');
  const canViewLibraryTab = getRolePermission('equipment.details.tabs.library');

  const routes = useMemo(() => ([
    ...(canViewDetailsTab ? [{ key: 'details', title: 'Details' }] : []),
    ...(canViewWorkOrdersTab ? [{ key: 'workOrders', title: 'Work Orders' }] : []),
    ...(canViewLibraryTab ? [{ key: 'library', title: 'Library' }] : []),
  ]), [canViewDetailsTab, canViewWorkOrdersTab, canViewLibraryTab]);

   // Read screen param and set initial tab index
  const getInitialIndex = () => {
    const requestedIndex = routes.findIndex(r => r.key === params?.screen);
    return requestedIndex >= 0 ? requestedIndex : 0;
  };

  const [index, setIndex] = useState(getInitialIndex); // <-- pass as initializer

  const title =
    typeof params?.equipmentName === 'number'
      ? params?.equipObj?.name
      : params?.equipmentName;

  const [scrName, setScrName] = useState(false);
  const [libraryProp, setLibraryProp] = useState('');

  useEffect(() => {
    if (!canViewEquipmentDetails) {
      navigation.goBack();
    }
  }, [canViewEquipmentDetails]);

  useEffect(() => {
    const listener = EventRegister.addEventListener(
      EQUIPMENT_SYNCED_EVENT,
      ({ clientId, equipment } = {}) => {
        const current = route?.params?.params ?? route?.params;
        const currentId = current?.equipObj?.equipment_id ?? current?.equipmentId;
        if (!clientId || equipment?.equipment_id == null || String(currentId) !== String(clientId)) return;
        const next = {
          ...current,
          equipmentId: equipment.equipment_id,
          equipObj: { ...current?.equipObj, ...equipment },
        };
        navigation.setParams(route?.params?.params ? { params: next } : next);
      },
    );
    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [navigation, route?.params]);

  // replaces `listeners`
  useEffect(() => {
    const currentKey = routes[index]?.key;
    if (currentKey === 'details') {
      setScrName(true);
      setLibraryProp('');
    } else if (currentKey === 'workOrders') {
      setScrName(false);
      setLibraryProp('');
    } else if (currentKey === 'library') {
      setScrName(false);
      setLibraryProp('Library');
    }
  }, [index, routes]);

  // The scenes stay mounted once visited, so each tour runs only while its tab
  // is the one on screen (the tour's own focus check only sees this stack screen).
  const activeTabKey = routes[index]?.key;
  const activeTourId = TAB_TOUR_IDS[activeTabKey] ?? null;

  const renderScene = ({ route }) => {
    switch (route.key) {
      case 'details':
        return <EquipmentInfo route={{ params }} navigation={navigation} walkthroughActive={activeTabKey === 'details'} />;
      case 'workOrders':
        return <EquipmentWorkFlows route={{ params }} navigation={navigation} walkthroughActive={activeTabKey === 'workOrders'} />;
      case 'library':
        return <EquipmentLibrary route={{ params }} navigation={navigation} walkthroughActive={activeTabKey === 'library'} />;
      default:
        return null;
    }
  };

  if (!canViewEquipmentDetails) {
    return null;
  }

  return (
    <View style={styles.MainView}>

      <EquipDynamicHeader
        title={title}
        route={{params}}
        navigation={navigation}
        scrName={scrName}
        libraryProp={libraryProp}
        walkthroughTourId={activeTourId}
      />

      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        lazy
        renderTabBar={(props) => (
          <MyTabBar
            {...props}
            fontSize={fontSize}
            iconSize={iconSize}
            walkthroughTourId={activeTourId}
          />
        )}
      />

    </View>
  );
};

export default TopEquipTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  tabContainer: {
    flex: 1,
    paddingVertical:scale(4),
    // marginTop: 8,
    // paddingBottom: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailsText: (focused, fontSize) => ({
    flexShrink: 1,
    fontFamily:theme.fontFamily.bold,
    fontSize: theme.fontSize.md,
    color: focused ? Colors.black : Colors.grey35,
    marginTop: 2,
  }),
});
