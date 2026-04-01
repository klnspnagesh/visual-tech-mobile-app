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
import { BACKEND_TO_UI, notesTagsTypes, ORIGINALWOMASTERFIELDS, WORK_ORDER_DETAILS } from '../utils/constants';

import DynamicHeader from '../components/molecules/DynamicHeader';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';

import { saveUserInLocalStorageAsync } from '../services/LocalStorage';
import { useFontSize } from '../components/FontSizeContext';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import CustomTabBar from './TopTabsTabBar';
import LabourStatusFilter from '../components/TopDetailLabour/LabourStatusFilter';
import { fetchLabourTimeSheetFromdb } from '../services/StatusChangeService';
import useLabourStore from '../components/TopDetailLabour/LabourStore';
import LunchWoDetails from '../screens/workorderdetails/LunchWoDetails';
import { isTablet } from '../utils/Responsive';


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
    <View style={{marginTop:10,flex:1}}>
  <WorkFlow
      route={{params}}
      navigation={navigation}
      handleWoStatusFun={handleWoStatusFun}
      jobStatus={params?.jobStatus}
    />
    </View>
  
  );
};

const LibraryComponent = ({ params, navigation }) => (
  <Library route={{params}} navigation={navigation} />
);

// --------------------------------------------------

const TopTabsNavigation = ({ route, navigation }) => {
const { workorderPreferences } = route.params;
const customerNameField = workorderPreferences?.find(item => item.master_field === ORIGINALWOMASTERFIELDS.CUSTOMERNAME) || {};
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
      setParams(route?.params?.params ?? route?.params);
      fetchTimeSheetData(route?.params?.params ?? route?.params);
  }, [route?.params]);

  const fetchTimeSheetData = async (params) => {
    const { setLabourStatus, setLunchLabourStatus } = useLabourStore.getState();
    const isLunchTaskLocal = Boolean(
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );
    const dbLabourTimeSheet = await fetchLabourTimeSheetFromdb(params?.sono || params?.interfacenumber, params?.assignmentId || params?.woObject?.assignmentId);
    if( isLunchTaskLocal){
     setLunchLabourStatus(BACKEND_TO_UI[dbLabourTimeSheet[0]?.status || params?.woObject?.status?.toUpperCase()] || '');
    } else{
      setLabourStatus({
      currentLabourStatus: BACKEND_TO_UI[dbLabourTimeSheet[0]?.status] || 'Open',
      isWfStarted: dbLabourTimeSheet[0]?.is_started_workflow || 1
    });
    }
    
  }

  // When navigating to this screen with a specific tab (e.g. from Library footer),
  // the component may already be mounted so useState won't re-initialize.
  // This effect keeps the active tab in sync with route.params.screen changes.
  useEffect(() => {
    const screen = route?.params?.screen;
    if (!screen || !routes?.length) return;
    const foundIndex = routes.findIndex(
      r => r.title?.toLowerCase() === screen?.toLowerCase()
    );
    if (foundIndex !== -1) {
      setIndex(foundIndex);
    }
  }, [route?.params?.screen, routes]);

  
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
    const isLunchTask = Boolean(
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );

    if (params && isLunchTask) return [{ key: 'details', title: Strings.DETAILS }];
    const base = [
      { key: 'details', title: Strings.DETAILS },
      { key: 'workflow', title: Strings.WORKFLOW },
      { key: 'media', title: Strings.MEDIACENTER2 },
    ];

    if (subscribedPackages?.hasVisualTechParts) {
      base.push({ key: 'registry', title: Strings.REGISTRY });
    }

    return base;
  }, [subscribedPackages, params?.jobStatus]);


  const goToWorkflowTab = useCallback(() => {
    const workflowIndex = routes.findIndex(r => r.key === 'workflow');
    if (workflowIndex !== -1) {
      setIndex(workflowIndex);
    }
  }, [routes]);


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

    const isLunchTask = Boolean( 
      params?.woObject?.isTaskLunch ??
      params?.woObject?.Technician?.reference_type ===
      notesTagsTypes.unapplied_time
    );

    if (!params || Object.keys(params).length === 0) {
      return null; // wait until params are ready
    }

    if(route.key === 'details' && isLunchTask) {
      return (
        <LunchWoDetails route={{params}} navigation={navigation} />
      );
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
        customerNameField={customerNameField}
      />

      <TabView
        key={params?.assignmentId || params?.woObject?.assignmentId}
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        lazy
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
            {subscribedPackages?.hasVisualTechLabor && props.navigationState.index === 0  && (
              <View style={styles.statusBox}>
                <LabourStatusFilter
                  initialParams={route?.params?.params ?? route?.params}
                  navigation={navigation}
                  onGoToWorkflow={goToWorkflowTab}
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
    marginTop:isTablet() ? 5 :0
  },
  statusBox: {
    width: '100%',
    backgroundColor: Colors.white,
    marginTop: 5,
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