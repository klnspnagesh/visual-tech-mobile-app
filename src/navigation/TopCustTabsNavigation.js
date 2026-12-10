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
import {theme, SvgTint, useThemeColors} from '../theme';
import { useRegisterAiContext } from '../store/AiAssistantStore';
import { getRolePermission } from '../utils/rolePermissions';
import { top_tabs_test_ids } from '../utils/AutomationTestId';
import { useWalkthroughTarget } from '../components/organisms/walkthrough/walkthroughRegistry';
import { CUST_INFO_TOUR_ID } from '../screens/customer/info/CustInfoWalkthrough';
import { CUST_WORK_ORDERS_TOUR_ID } from '../screens/customer/settings/CustWorkOrdersWalkthrough';
import { CUST_LIBRARY_TOUR_ID } from '../screens/customer/library/CustLibraryWalkthrough';
import { useRenamedText } from '../Hooks/usePageNames';

// --------------------------------------------------

const ICONS = {
  details: [FileIcon, FileOutlineIcon],
  settings: [BriefCaseIcon, BriefCaseOutlineIcon],
  equipments: [EqptIcon, EqptOutlineIcon],
  library: [BookShelfIcon, BookShelfOutlineIcon],
};

// Page tour of each tab, by route key. Each tab mounts its own <Walkthrough>,
// enabled only while it is the active tab (TabView keeps visited tabs mounted,
// and the tour's useIsFocused only knows the stack screen). The header and the
// tab bar are shared, so they register their steps under the open tab's tour.
// Equipments renders the shared Equipment screen and has no tour here.
const TAB_TOUR_IDS = {
  details: CUST_INFO_TOUR_ID,
  settings: CUST_WORK_ORDERS_TOUR_ID,
  library: CUST_LIBRARY_TOUR_ID,
};

// --------------------------------------------------

const TopCustTabsNavigation = ({ route, navigation }) => {

  const layout = useWindowDimensions();
  const IS_LARGE_SCREEN = layout.width > 500;

  const params = route?.params?.params ?? route?.params;

  // The floating AI assistant follows this customer while the screen is open:
  // its button opens this user's conversations about them.
  const aiCustomerId =
    params?.custItem && typeof params.custItem === 'object'
      ? params.custItem?.Customer?.id ?? params.custItem?.customer_id
      : params?.custItem;
  useRegisterAiContext(
    {
      key: `customer_${aiCustomerId}`,
      scope: 'customer',
      label: params?.custName || params?.custItem?.Customer?.name,
      customerId: aiCustomerId,
      equipmentList: [],
    },
    !!aiCustomerId && getRolePermission('customers.details.view'),
  );

  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const canViewInfoTab = getRolePermission('customers.details.tabs.info');
  const canViewWorkOrdersTab = getRolePermission('customers.details.tabs.workOrders');
  const canViewEquipmentTab = getRolePermission('customers.details.tabs.equipment');
  const canViewLibraryTab = getRolePermission('customers.details.tabs.library');

  const routes = useMemo(() => ([
    ...(canViewInfoTab ? [{ key: 'details', title: Strings.TITLECUSTINFO }] : []),
    ...(canViewWorkOrdersTab ? [{ key: 'settings', title: Strings.TITLECUSTSETTINGS }] : []),
    ...(canViewEquipmentTab ? [{ key: 'equipments', title: Strings.TITLECUSTEQUIPMENTS }] : []),
    ...(canViewLibraryTab ? [{ key: 'library', title: Strings.TITLELIBRARY }] : []),
  ]), [canViewInfoTab, canViewWorkOrdersTab, canViewEquipmentTab, canViewLibraryTab]);

 // Read screen param and set initial tab index
  const getInitialIndex = () => {
    const requestedIndex = routes.findIndex(r => r.key === params?.screen);
    return requestedIndex >= 0 ? requestedIndex : 0;
  };

  const [index, setIndex] = useState(getInitialIndex); // lazy initializer
  const [title, setTitle] = useState(
    route?.params?.custItem?.Customer?.name
  );

  useEffect(() => {
    if (!canViewCustomerDetails) {
      navigation.goBack();
    }
  }, [canViewCustomerDetails]);

  // replaces screenListeners
  useEffect(() => {
    setTitle(routes[index]?.title);
  }, [index, routes]);

  const activeTabKey = routes[index]?.key;
  const activeTourId = TAB_TOUR_IDS[activeTabKey] ?? null;

  const renderScene = ({ route }) => {
    const tourActive = route.key === activeTabKey;
    switch (route.key) {
      case 'details':
        return <CustInfo route={{ params }} navigation={navigation} tourActive={tourActive} />;
      case 'settings':
        return <CustSettings route={{ params }} navigation={navigation} tourActive={tourActive} />;
      case 'equipments':
        return <CustEquipments route={{ params }} navigation={navigation} />;
      case 'library':
        return <CustLibrary route={{ params }} navigation={navigation} tourActive={tourActive} />;
      default:
        return null;
    }
  };

  if (!canViewCustomerDetails) {
    return null;
  }

  return (
    <View style={styles.MainView}>

      <CustDynamicHeader
        title={title}
        route={params}
        navigation={navigation}
        reload=""
        walkthroughTourId={activeTourId}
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
            walkthroughTourId={activeTourId}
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

const CustomerTabBar = ({ navigationState, jumpTo, isLargeScreen, walkthroughTourId = null }) => {
  // Active tab: the tenant's tertiary colour, as on web (see TopTabsTabBar).
  const themeColors = useThemeColors();
  // Tab titles stay the built-in text (CustDynamicHeader switches on them);
  // renamed pages show here.
  const rt = useRenamedText();

  const tabsTourRef = useWalkthroughTarget(walkthroughTourId, 'tabs');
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
    <View ref={tabsTourRef} collapsable={false} onLayout={onLayout} style={styles.tabBarContainer}>

      {/* 🔥 Animated underline */}
      {tabWidth > 0 && (
        <Animated.View
          style={[
            styles.indicator,
            {
              backgroundColor: themeColors.tertiaryTabInk,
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
            testID={top_tabs_test_ids.customer_top_tab(route.key)}
            onPress={() => jumpTo(route.key)}
            style={[
              styles.tabItemWrapper,
              isLargeScreen && styles.landscapeItem,
            ]}
          >
            {focused ? (
              // OLD: <SvgTint color={themeColors.tertiary} surface={Colors.white}>
              <SvgTint color={themeColors.tertiaryTabInk} surface={themeColors.body}>
                <Icon height={theme.iconSize.base} width={theme.iconSize.base} />
              </SvgTint>
            ) : (
              <Icon height={theme.iconSize.base} width={theme.iconSize.base} />
            )}
            {/* Same treatment as TopTabsTabBar: one size across tabs, one
                line, shrink-to-fit as the fallback. */}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.2}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={[
                styles.tabLabel,
                // { color: focused ? '#050709' : '#ccc' },
                // The active label takes the active icon's colour.
                // OLD: { color: focused ? themeColors.tertiary : '#ccc' },
                { color: focused ? themeColors.tertiaryTabInk : '#ccc' },
              ]}
            >
              {rt(route.title)}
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
    flexShrink: 1,
    fontSize: theme.fontSize.md,
    fontFamily:theme.fontFamily.bold,
    marginTop:scale(2),
    paddingHorizontal:3.9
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
