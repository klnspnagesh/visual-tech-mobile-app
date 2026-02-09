import React, { useCallback, useEffect, useState } from 'react';
import { createMaterialTopTabNavigator } from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Strings from '../utils/Strings';
import {
  increaseIconSize,
} from '../utils/Values';
import {
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { WORK_ORDER_DETAILS } from '../utils/constants'; // Removed unused Varaitions
import DynamicHeader from '../components/molecules/DynamicHeader';
import { saveUserInLocalStorageAsync } from '../services/LocalStorage';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import WfWrenchIcon from '../assets/Images/WfWrench.svg';
import WrenchOutLineIcon from '../assets/Images/WrenchOutline.svg';
import MediaIcon from '../assets/Images/bookOutline.svg';
import ManualsIcon from '../assets/Images/Manuals.svg';
import RegistryActive from "../assets/Images/RegistryActive.svg";
import RegistryInActive from "../assets/Images/RegistryInActive.svg";

import { useFontSize } from '../components/FontSizeContext';
import Registry from '../screens/Registry/Registry';
import Colors from '../utils/Colors';
import Environment from '../config/Environment';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';
import { useFeatureFlags } from '../screens/login/pinStore';
import StatusComponent from '../components/molecules/StatusComponent';

const Tab = createMaterialTopTabNavigator();
const WorkdetailsComponent = ({ route, navigation, syncFlag }) => {
  const params = route?.params?.params ?? route;
  return (
    <View style={{ flex: 1, marginTop:30}}>
      <WorkOrderDetails route={params} navigation={navigation} syncFlag={syncFlag} />
    </View>
  );
};


const WorkFlowComponent = ({ route, navigation }) => {
  const params = route?.params?.params ?? route;
  const jobStatus = params?.jobStatus;

  const handleWoStatusFun = React.useCallback((res) => {
    if (res?.data?.status) {
      saveUserInLocalStorageAsync(res.data.status, 'PrevS');
    }
  }, []);

  return (
     <View style={{ flex: 1, marginTop:30}}>
    <WorkFlow
      route={params}
      navigation={navigation}
      handleWoStatusFun={handleWoStatusFun}
      jobStatus={jobStatus}
    />
    </View>
  );
};

const LibraryComponent = ({ route, navigation }) => {
  const params = route?.params?.params ?? route;
  return (
    <View style={{ flex: 1, marginTop:30}}><Library route={params} navigation={navigation} /></View>
  );
};

const TopTabsNavigation = ({ route, navigation, }) => {
  const { iconSize } = useFontSize();
  const {subscribedPackages} = UseAppContext()
  const iconSizeValue = increaseIconSize(20, iconSize);
  const tabIconDimensions = { width: iconSizeValue, height: iconSizeValue, style: styles.iconStyle };
  const [_title, setTitle] = useState(WORK_ORDER_DETAILS);
  const [params, setParams] = useState({});

  // ✅ Width-based logic (replaces orientation)
  const { width } = useWindowDimensions();
  const IS_LARGE_SCREEN = width > 500;

  useEffect(() => {
    setParams(route?.params?.params ? route?.params?.params : route?.params);
  }, [route?.params]);

  
  const WoStatusFun = useCallback(
    (res) => {
      if (res?.data?.status) {
        setParams(prev => ({
          ...prev,
          jobStatus: res.data.status,
        }));

        saveUserInLocalStorageAsync(res.data.status, 'PrevS');
      }
    },
    []
  );

const tabBarItemStyleMemo = React.useMemo(() => {
  
  return {
    labelStyle: [styles.tabBarItemStyle, IS_LARGE_SCREEN ? styles.landscapeTabItem : null],
    labelPosition: IS_LARGE_SCREEN ? 'beside-icon' : 'below-icon',
  };
}, [IS_LARGE_SCREEN]);
;

  const features = useFeatureFlags();
  const hasPartsLabour = features?.data?.packageAccess?.hasVisualTechPartsLabour;
  return (
   <View style={styles.MainView}>
    <DynamicHeader
        title={_title}
        route={params}
        navigation={navigation}
        handleWoStatusFun={WoStatusFun}
      />
       
      <View style={{ position: 'relative', flex: 1 }}>
          <Tab.Navigator
        screenOptions={{
          tabBarLabelPosition: tabBarItemStyleMemo.labelPosition,
          tabBarItemStyle: tabBarItemStyleMemo.labelStyle,
          tabBarLabelStyle: styles.tabBarLabelStyle,
          tabBarActiveTintColor: '#050709',
          tabBarInactiveTintColor: '#ccc',
          tabBarIndicatorStyle: styles.tabBarIndicatorStyle,
        sceneStyle: { backgroundColor: Colors.white},
        }}
         screenListeners={({route})=>{
              setTitle(route.name)
          }}  
      >
          <Tab.Screen
            name={Strings.DETAILS}
            component={WorkdetailsComponent}
            initialParams={route?.params}
            options={{
              sceneStyle: { backgroundColor: Colors.white },
              tabBarIcon: ({ focused }) => focused ? (
                <FileIcon
                  {...tabIconDimensions}
                />
              ) : (
                <FileOutlineIcon
                  {...tabIconDimensions}
                />
              ),
              unmountOnBlur: true
            }}
          />

          <Tab.Screen
            name={Strings.WORKFLOW}
            component={WorkFlowComponent}
            initialParams={route?.params}
            options={{
              tabBarIcon: ({ focused }) => focused ? (
                <WfWrenchIcon
                  {...tabIconDimensions}
                />
              ) : (
                <WrenchOutLineIcon
                  {...tabIconDimensions}
                />
              ),
              unmountOnBlur: true
            }}
          />

          <Tab.Screen
            name={Strings.MEDIACENTER2}
            initialParams={route?.params}
            component={LibraryComponent}
            options={{
              tabBarIcon: ({ focused }) => focused ? (
                <ManualsIcon
                  {...tabIconDimensions}
                />
              ) : (
                <MediaIcon
                  {...tabIconDimensions}
                />
              ),
              unmountOnBlur: true,
            }}
          />

           {subscribedPackages?.hasVisualTechPartsLabour && (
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
</View>
      </View>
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
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor:Colors.white,
  },
  iconStyle: {
    padding: 0,
  },
  tabBarItemStyle: {
    padding: 0,
    paddingVertical: 2,
    elevation: 8,
  },
  tabBarLabelStyle: {
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 20,
    fontWeight: '700',
    fontFamily: 'Roboto',
    textAlign: 'center',
    
  },
  tabBarIndicatorStyle: { backgroundColor: Colors.LibText},
  landscapeTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    columnGap: 6, // Optional: adds clean spacing between icon and text
  },
  statusWrapper: {
  position: 'absolute',
  left: 0,
  right: 0,
  backgroundColor: 'white',
  // paddingVertical: 4,
  zIndex: 999,

  // ⭐ Shadow / Elevation line fix
  // borderTopWidth: 0.5,
  // borderBottomColor: '#dedede',

  // ⭐ Android shadow
  // elevation: 8,

  // ⭐ iOS shadow
  // shadowColor: '#000',
  // shadowOpacity: 0.1,
  // shadowRadius: 4,
  // shadowOffset: { width: 0, height: 2 },
},

});
