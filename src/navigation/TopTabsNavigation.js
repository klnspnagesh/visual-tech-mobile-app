import React, { useEffect } from 'react';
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
import { WORK_ORDER_DETAILS } from '../utils/constants';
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
import { AttachNoteUIProvider } from '../screens/workflow/components/ModalContextHandling/AttachNoteModalContext';

const Tab = createMaterialTopTabNavigator();
const WorkdetailsComponent = ({ route, navigation }) => {
  const params = route?.params?.params ?? route;
  return <WorkOrderDetails route={params} navigation={navigation} />;
};


const WorkFlowComponent = ({ route, navigation }) => {
  const params = route?.params?.params ?? route;
  const jobStatus = params?.jobStatus;

  const handleWoStatusFun = (res) => {
    if (res?.data?.status) {
      saveUserInLocalStorageAsync(res?.data?.status, 'PrevS');
    }
  };

  return (
    <AttachNoteUIProvider>
    <WorkFlow
      route={params}
      navigation={navigation}
      handleWoStatusFun={handleWoStatusFun}
      jobStatus={jobStatus}
    />
    </AttachNoteUIProvider>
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
  const [_title, setTitle] = React.useState(WORK_ORDER_DETAILS);
  const [params, setParams] = React.useState({});

  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;

  useEffect(() => {
    setParams(route?.params?.params ? route?.params?.params : route?.params);
  }, [route?.params]);

  const WoStatusFun = res => {
    if (res?.data?.status) {
      setParams({ ...params, jobStatus: res?.data?.status });
      saveUserInLocalStorageAsync(res?.data?.status, 'PrevS');
    }
  };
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
          tabBarLabelPosition: isLandscape ? 'beside-icon' : 'below-icon',
          tabBarItemStyle: [
            styles.tabBarItemStyle,
            isLandscape && styles.landscapeTabItem,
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
              )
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
              )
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
              )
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
    // paddingVertical: 16,
    // alignItems:'center',justifyContent:'center',
    //  paddingVertical:6
    // marginTop:5

  },
  tabBarItemStyle: {
    padding: 0,
    // marginBottom: 2
  },
  tabBarLabelStyle:{
    fontSize: 14,
    letterSpacing: 0.1,
    lineHeight: 20,
    fontWeight: "700",
    fontFamily: "Roboto",
    textAlign: "center"
  },
  tabBarIndicatorStyle: { backgroundColor: "#0045e8" },
 
  landscapeTabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
