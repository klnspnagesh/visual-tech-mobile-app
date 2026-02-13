import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { TabView } from 'react-native-tab-view';

import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Registry from '../screens/Registry/Registry';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import { increaseIconSize } from '../utils/Values';
import { BACKEND_TO_UI, WORK_ORDER_DETAILS } from '../utils/constants';

import DynamicHeader from '../components/molecules/DynamicHeader';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';

import { saveUserInLocalStorageAsync } from '../services/LocalStorage';
import { useFontSize } from '../components/FontSizeContext';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import CustomTabBar from './TopTabsTabBar';
import LabourStatusFilter from '../components/TopDetailLabour/LabourStatusFilter';
import { fetchLabourTimeSheetFromdb } from '../services/StatusChangeService';
import useLabourStore from '../components/TopDetailLabour/LabourStore';


// --------------------------------------------------

const WorkdetailsComponent = ({ params, navigation, syncFlag }) => (
  <WorkOrderDetails route={{params}} navigation={navigation} syncFlag={syncFlag} />
);

const WorkFlowComponent = ({ params, navigation }) => {
  const handleWoStatusFun = useCallback((res) => {
    if (res?.data?.status) {
      saveUserInLocalStorageAsync(res.data.status, 'PrevS');
    }
  }, []);
  return (
    <WorkFlow
      route={{params}}
      navigation={navigation}
      handleWoStatusFun={handleWoStatusFun}
      jobStatus={params?.jobStatus}
    />
  );
};

const LibraryComponent = ({ params, navigation }) => (
  <Library route={{params}} navigation={navigation} />
);

// --------------------------------------------------

const TopTabsNavigation = ({ route, navigation }) => {

  const { iconSize } = useFontSize();
  const { subscribedPackages } = UseAppContext();
  const layout = useWindowDimensions();

  const iconSizeValue = increaseIconSize(20, iconSize);

  const tabIconDimensions = {
    width: iconSizeValue,
    height: iconSizeValue,
    style: styles.iconStyle,
  };

  const [title, setTitle] = useState(WORK_ORDER_DETAILS);
  const [params, setParams] = useState({});

  const IS_LARGE_SCREEN = layout.width > 500;

  // ---------- params sync ----------
  useEffect(() => {
    if (route?.params?.params ?? route?.params) {
       setParams(route?.params?.params ?? route?.params);
      fetchTimeSheetData(route?.params?.params ?? route?.params);
    }
  }, [route]);

  const fetchTimeSheetData = async (params) => {
    const { setLabourStatus } = useLabourStore.getState();
    const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(params?.sono, params?.assignmentId || params?.woObject?.assignmentId);

    setLabourStatus({
      currentLabourStatus: BACKEND_TO_UI[dbLabourTimeSheet?.status] || 'Open',
      isWfStarted: dbLabourTimeSheet?.is_started_workflow || false
    });
  }

  // ---------- status handler ----------
  const WoStatusFun = useCallback((res) => {
    if (!res?.data?.status) return;

    setParams(prev => ({
      ...prev,
      jobStatus: res.data.status,
    }));

    saveUserInLocalStorageAsync(res.data.status, 'PrevS');
  }, []);

  // ---------- routes ----------
  const routes = useMemo(() => {
    const base = [
      { key: 'details', title: Strings.DETAILS },
      { key: 'workflow', title: Strings.WORKFLOW },
      { key: 'media', title: Strings.MEDIACENTER2 },
    ];

    if (subscribedPackages?.hasVisualTechParts) {
      base.push({ key: 'registry', title: Strings.REGISTRY });
    }

    return base;
  }, [subscribedPackages]);

  // ---------- initial index (MATCH BY TITLE) ----------
  const initialIndex = useMemo(() => {
    const screen = route?.params?.screen;

    if (!screen || !routes?.length) return 0;

    const foundIndex = routes.findIndex(
      r => r.title?.toLowerCase() === screen?.toLowerCase()
    );

    return foundIndex !== -1 ? foundIndex : 0;

  }, [routes, route?.params?.screen]);

  const [index, setIndex] = useState(initialIndex);

  // ---------- render scene ----------
const renderScene = useCallback(
  ({ route }) => {

    if (!params || Object.keys(params).length === 0) {
      return null; // wait until params are ready
    }

    switch (route.key) {

      case 'details':
        return (
          <WorkdetailsComponent
            params={params}
            navigation={navigation}
          />
        );

      case 'workflow':
        return (
          <WorkFlowComponent
            params={params}
            navigation={navigation}
          />
        );

      case 'media':
        return (
          <LibraryComponent
            params={params}
            navigation={navigation}
          />
        );

      case 'registry':
        return (
          <Registry
            route={{ params }}
            navigation={navigation}
          />
        );

      default:
        return null;
    }
  },
  [params, navigation]
);

  // ---------- title sync ----------
  useEffect(() => {
    setTitle(routes[index]?.title);
  }, [index, routes]);

  return (
    <View style={styles.MainView}>

      <DynamicHeader
        title={title}
        route={params}
        sono={params?.sono}
        assignmentId={params?.assignmentId || params?.woObject?.assignmentId}
        navigation={navigation}
        handleWoStatusFun={WoStatusFun}
      />

      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        lazy
        lazyPreloadDistance={1}
        swipeEnabled
        renderTabBar={(props) => (
          <View>
            <View style={styles.tabBarShadowParent}>
              <CustomTabBar
                {...props}
                iconProps={tabIconDimensions}
                isLargeScreen={IS_LARGE_SCREEN}
              />
            </View>

             {/* STATUS WITHOUT SHADOW */}
            {subscribedPackages?.hasVisualTechLabor && (
              <View style={styles.statusBox}>
                <LabourStatusFilter
                  initialParams={params}
                  navigation={navigation}
                />
              </View>
            )}
          </View>
        )}
        style={{ backgroundColor: Colors.white }}
      />

      {params && (
        <TopSocketSyncHandler
          sono={params?.sono}
          customerId={params?.custNo}
          assignmentId={
            params?.assignmentId || params?.woObject?.assignmentId
          }
        />
      )}
    </View>
  );
};

export default TopTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  iconStyle: {
    padding: 0,
  },
  statusBox: {
    width: '100%',
    backgroundColor: '#fff',
    marginVertical: 5,
    paddingHorizontal: 5,
    borderColor: '#e3e3e3',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#777',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  tabBarShadowParent: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 5,
  },
});