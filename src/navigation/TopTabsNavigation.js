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
import { Varaitions, WORK_ORDER_DETAILS } from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import { saveUserInLocalStorageAsync } from '../services/LocalStorage';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import WfWrenchIcon from '../assets/Images/WfWrench.svg';
import WrenchOutLineIcon from '../assets/Images/WrenchOutline.svg';
import MediaIcon from '../assets/Images/bookOutline.svg';
import ManualsIcon from '../assets/Images/Manuals.svg';
import RegistryActive from "../assets/Images/RegistryActive.svg"
import RegistryInActive from "../assets/Images/RegistryInActive.svg"

import { useFontSize } from '../components/FontSizeContext';
import Registry from '../screens/Registry/Registry';
import Colors from '../utils/Colors';
import Environment from '../config/Environment';
import TopSocketSyncHandler from './TopTabSocketHandler/TopSocketSyncHandler';
import { HandleModeChange } from '../utils/OrientationChange';

const Tab = createMaterialTopTabNavigator();
const WorkdetailsComponent = ({ route, navigation, syncFlag }) => {
  const params = route?.params?.params ?? route;
  return <WorkOrderDetails route={params} navigation={navigation} syncFlag={syncFlag} />;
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
    <WorkFlow
      route={params}
      navigation={navigation}
      handleWoStatusFun={handleWoStatusFun}
      jobStatus={jobStatus}
    />
  );
};

const LibraryComponent = ({ route, navigation }) => {
  const params = route?.params?.params ?? route;
  return <Library route={params} navigation={navigation} />;
};

const TopTabsNavigation = ({ route, navigation, }) => {
  const { iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(20, iconSize);
  const tabIconDimensions = { width: iconSizeValue, height: iconSizeValue, style: styles.iconStyle }
  const [_title, setTitle] = useState(WORK_ORDER_DETAILS);
  const [params, setParams] = useState({});


    const orientation = HandleModeChange();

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

  return (
   <View style={styles.MainView}>
    <DynamicHeader
        title={_title}
        route={params}
        navigation={navigation}
        handleWoStatusFun={WoStatusFun}
      />
       

          <Tab.Navigator
        screenOptions={{
          tabBarLabelPosition: orientation === Varaitions.LANDSCAPE ? 'beside-icon' : 'below-icon',
          tabBarItemStyle: [
            styles.tabBarItemStyle,
            orientation === Varaitions.LANDSCAPE && styles.landscapeTabItem,
          ],
          tabBarLabelStyle: styles.tabBarLabelStyle,
          tabBarActiveTintColor: '#050709',
          tabBarInactiveTintColor: '#ccc',
          tabBarIndicatorStyle: styles.tabBarIndicatorStyle,
          lazy: true,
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
              unmountOnBlur: true
            }}
          />
          {/* The Following Condtion is using for temp, will remove in future*/}
          {Environment.ninePackUrl !== "https://pack-live-api-fvd2hmehf8a3d7ex.canadacentral-01.azurewebsites.net" && <Tab.Screen
            name={Strings.REGISTRY}
            initialParams={route?.params}
            component={Registry}
            options={{
              tabBarIcon: ({ focused }) => focused ? (
                <RegistryActive
                  {...tabIconDimensions}
                />
              ) : (
                <RegistryInActive
                  {...tabIconDimensions}
                />
              )
            }}
          />}
        </Tab.Navigator>
        {params && <TopSocketSyncHandler
          sono={params?.sono}
          customerId={params?.custNo}
        />}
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
  padding:0
  },
  tabBarItemStyle: {
    padding: 0,
    paddingVertical: 2,
  },
  tabBarLabelStyle:{
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 20,
    fontWeight: "700",
    fontFamily: "Roboto",
    textAlign: "center"
  },
  tabBarIndicatorStyle: { backgroundColor: Colors.LibText },
 
  landscapeTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
