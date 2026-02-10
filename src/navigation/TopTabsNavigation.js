import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import { TabView, SceneMap } from 'react-native-tab-view';

import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Registry from '../screens/Registry/Registry';

import Strings from '../utils/Strings';
import Colors from '../utils/Colors';
import { increaseIconSize } from '../utils/Values';
import { WORK_ORDER_DETAILS } from '../utils/constants';

import DynamicHeader from '../components/molecules/DynamicHeader';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';

import { saveUserInLocalStorageAsync } from '../services/LocalStorage';
import { useFontSize } from '../components/FontSizeContext';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import WfWrenchIcon from '../assets/Images/WfWrench.svg';
import WrenchOutLineIcon from '../assets/Images/WrenchOutline.svg';
import MediaIcon from '../assets/Images/bookOutline.svg';
import ManualsIcon from '../assets/Images/Manuals.svg';
import RegistryActive from "../assets/Images/RegistryActive.svg";
import RegistryInActive from "../assets/Images/RegistryInActive.svg";

import CustomTabBar from './TopTabsTabBar'; // 👈 new lightweight tab bar
import StatusComponent from '../components/molecules/StatusComponent';

// --------------------------------------------------

const WorkdetailsComponent = ({ params, navigation, syncFlag }) => (
  <WorkOrderDetails route={params} navigation={navigation} syncFlag={syncFlag} />
);

const WorkFlowComponent = ({ params, navigation }) => {

  const handleWoStatusFun = useCallback((res) => {
    if (res?.data?.status) {
      saveUserInLocalStorageAsync(res.data.status, 'PrevS');
    }
  }, []);

  return (     
    <WorkFlow
      route={params}
      navigation={navigation}
      handleWoStatusFun={handleWoStatusFun}
      jobStatus={params?.jobStatus}
    />
  );
};

const LibraryComponent = ({ params, navigation }) => (
  <Library route={params} navigation={navigation} />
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

  const [index, setIndex] = useState(0);

  // ---------- params sync ----------

  useEffect(() => {
    setParams(route?.params?.params ?? route?.params);
  }, [route?.params]);

  // ---------- status handler ----------

  const WoStatusFun = useCallback((res) => {
    if (!res?.data?.status) return;

    setParams(prev => ({
      ...prev,
      jobStatus: res.data.status,
    }));

    saveUserInLocalStorageAsync(res.data.status, 'PrevS');
  }, []);

  // ---------- routes (memoized) ----------

  const routes = useMemo(() => {

    const base = [
      { key: 'details', title: Strings.DETAILS },
      { key: 'workflow', title: Strings.WORKFLOW },
      { key: 'media', title: Strings.MEDIACENTER2 },
    ];

    if (subscribedPackages?.hasVisualTechPartsLabour) {
      base.push({ key: 'registry', title: Strings.REGISTRY });
    }

    return base;

  }, [subscribedPackages]);

  // ---------- scene renderer ----------

  const renderScene = useMemo(() => SceneMap({

    details: () => (
      <WorkdetailsComponent
        params={{params}}
        navigation={navigation}
      />
    ),

    workflow: () => (
      <WorkFlowComponent
        params={{params}}
        navigation={navigation}
      />
    ),

    media: () => (
      <LibraryComponent
        params={{params}}
        navigation={navigation}
      />
    ),

    registry: () => (
      <Registry
        route={{params}}
        navigation={navigation}
      />
    ),

  }), [params, navigation]);

  // ---------- title sync ----------

  useEffect(() => {
    setTitle(routes[index]?.title);
  }, [index, routes]);

  // --------------------------------------------------

  return (
    <View style={styles.MainView}>

      <DynamicHeader
        title={title}
        route={params}
        navigation={navigation}
        handleWoStatusFun={WoStatusFun}
      />

      <TabView
        navigationState={{ index, routes }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        lazy   // 🔥 same behavior as unmountOnBlur but faster
        swipeEnabled
        renderTabBar={(props) => (
    <View>
      {/* TAB BAR */}
      <CustomTabBar
        {...props}
        iconProps={tabIconDimensions}
        isLargeScreen={IS_LARGE_SCREEN}
      />

      <View style={styles.statusBox}>
        <StatusComponent
          initialParams={route?.params}
          navigation={navigation}
        />
      </View>
    </View>
  )}

        style={{ marginbackgroundColor: Colors.white }}
      />

           {/* {subscribedPackages?.hasVisualTechPartsLabour && (
            <Tab.Screen
              name={Strings.REGISTRY}
              initialParams={route?.params}
              component={Registry}
              options={{
                tabBarIcon: ({ focused }) =>
                  focused ? (
                    <RegistryActive {...tabIconDimensions} />
                  ) : (
                    <RegistryInActive {...tabIconDimensions} />
                  ),
              }}
            />
          )}
        </Tab.Navigator>
     <View 
  style={[
    styles.statusWrapper,
    {
      top: IS_LARGE_SCREEN ? 48 : 60,
    },
  ]}
>
  <StatusComponent
    initialParams={route?.params}
    navigation={navigation}
  />
</View> */}
      {/* </View> */}
      {params && (
        <TopSocketSyncHandler
          sono={params?.sono}
          customerId={params?.custNo}
          assignmentId={params?.assignmentId || params?.woObject?.assignmentId}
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
  marginVertical:5,
  paddingHorizontal:5,
  borderBottomWidth: 1,
  borderColor: '#e3e3e3',
  alignItems: 'center',
},
});
