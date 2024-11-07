import React, {useEffect} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  IconSizes,
  FlexProps,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
  AttachmentDimensions,
} from '../utils/Values';
import {Dimensions, StyleSheet} from 'react-native';
import {Image, View, Text, Alert} from 'react-native';
import {
  WORK_ORDER_DETAILS,
  WORK_FLOW,
  WORKFLOWS,
  MEDIA_CENTER,
  WINDOWWIDTH,
  WINDOWHEIGHT,
} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../services/LocalStorage';
import {storeLocalDeviceAttachments} from '../services/LocalDeviceStorage';
import insertattachmentlistFn from '../sqlDatabase/LocalDbComponents/DbAttachments';
import {getDownloadData} from '../services/WorkOrderService';
import {insertWorkorderWorkflows} from '../sqlDatabase/LocalDbComponents/DbWorkFlows';
import Loader from '../utils/Loader';
import db from '../sqlDatabase/SqliteMainDb';
import {Varaitions} from '../utils/constants';
import {useIsFocused} from '@react-navigation/native';

const screenWidth = Dimensions.get(Varaitions.WINDOW).width;
const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookmark.png';
const UnFilledLibrary = '../assets/Images/bookmarklight.png';

import RNFS from 'react-native-fs';
import insertWorkorderlistFn from '../sqlDatabase/LocalDbComponents/DbWorkOrder';
import {useFontSize} from '../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';

const Tab = createMaterialTopTabNavigator();

const renderWoDetails = (route, navigation, _title) =>
  _title === WORK_ORDER_DETAILS && (
    <WorkOrderDetails
      route={route?.params?.params !== undefined ? route?.params : route}
      navigation={navigation}
    />
  );

const renderWorkFlows = (route, navigation, _title, jobStatus, WoStatusFun) =>
  _title === WORKFLOWS && (
    <WorkFlow
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
      handleWoStatusFun={WoStatusFun}
      jobStatus={jobStatus}
    />
  );

const renderLibrary = (route, navigation, _title) =>
  _title === MEDIA_CENTER && (
    <Library
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );

const TopTabsNavigation = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [focusEffectCompleted, setFocusEffectCompleted] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [_title, setTitle] = React.useState(WORK_ORDER_DETAILS);
  const [params, setParams] = React.useState({});
  const [jobStatus, setJobStatus] = React.useState(route?.params?.jobStatus);
  const isFocused = useIsFocused();

  const LibraryComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderLibrary(route, navigation, _title) : null;
  };

  const WorkdetailsComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderWoDetails(route, navigation, _title) : null;
  };

  const WorkFlowCompoenent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender
      ? renderWorkFlows(route, navigation, _title, jobStatus, WoStatusFun)
      : null;
  };

  // const LibraryComponent = () => {
  //   const isFocused = useIsFocused();
  //   return isFocused ? renderLibrary(route, navigation, _title) : null;
  // };

  // const WorkdetailsComponent = () => {
  //   const isFocused = useIsFocused();
  //   return isFocused ? renderWoDetails(route, navigation, _title) : null;
  // };

  // const WorkFlowCompoenent = () => {
  //   const isFocused = useIsFocused();
  //   return isFocused
  //     ? renderWorkFlows(route, navigation, _title, jobStatus, WoStatusFun)
  //     : null;
  // };

  // const LibraryComponent = () => renderLibrary(route, navigation, _title);

  // const WorkdetailsComponent = () => renderWoDetails(route, navigation, _title);

  // const WorkFlowCompoenent = () =>
  //   renderWorkFlows(route, navigation, _title, jobStatus, WoStatusFun);

  const [orientation, setOrientation] = React.useState(null);

  const handleLabel = (focused, tabLabel, fontSize) => {
    if (tabLabel === WORK_ORDER_DETAILS) {
      return (
        <View style={styles.detailsView}>
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            style={styles.iconTop(iconSize)}
          />
          <Text style={styles.detailsText(focused, fontSize)} numberOfLines={1}>
            {Strings.DETAILS}
          </Text>
        </View>
      );
    }
    if (tabLabel === WORK_FLOW) {
      return (
        <View style={styles.workflowView}>
          <Image
            source={focused ? require(FilledWrench) : require(UnFilledWrench)}
            style={styles.iconTop(iconSize)}
          />
          <Text
            style={styles.workflowText(focused, fontSize)}
            numberOfLines={1}>
            {Strings.WORKFLOW}
          </Text>
        </View>
      );
    }
    if (tabLabel === MEDIA_CENTER) {
      return (
        <View style={styles.mediacenter}>
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            style={styles.iconTop(iconSize)}
          />
          <Text style={styles.mediatext(focused, fontSize)} numberOfLines={1}>
            {Strings.MEDIACENTER2}
          </Text>
        </View>
      );
    }
  };

  React.useEffect(() => {
    setParams(route?.params?.params ? route?.params?.params : route?.params);
  }, [route?.params]);

  const handleBIcon = (focused, tabName, iconSize) => {
    if (tabName === WORK_ORDER_DETAILS) {
      return (
        <View style={styles.iconStyles}>
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            style={styles.iconTop(iconSize)}
          />
        </View>
      );
    }

    if (tabName === WORK_FLOW) {
      return (
        <View style={styles.iconStyles}>
          <Image
            source={focused ? require(FilledWrench) : require(UnFilledWrench)}
            style={styles.iconTop(iconSize)}
          />
        </View>
      );
    }
    if (tabName === MEDIA_CENTER) {
      return (
        <View style={styles.iconStyles}>
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            style={styles.iconTop(iconSize)}
          />
        </View>
      );
    }
  };

  const WoStatusFun = res => {
    if (res?.data?.status) {
      setJobStatus(res?.data?.status);
      setParams({...params, jobStatus: res?.data?.status});
      saveUserInLocalStorageAsync(res?.data?.status, 'PrevS');
    }
  };

  return (
    <SafeAreaView>
    <View style={styles.MainView}>
      <DynamicHeader
        title={_title}
        route={params}
        navigation={navigation}
        reload={''}
        jobStatus={jobStatus}
        handleWoStatusFun={WoStatusFun}
        isFocused={isFocused}
      />
      <Tab.Navigator
        lazy={true}
        unmountOnBlur={true}
        screenOptions={{
          useNativeDriver: true,
          tabBarLabelStyle: {
            textTransform: Strings.NONE,
            fontFamily: FontsFamily.SOFIAPROBOLD,
            letterSpacing: LettersSpacing.NORMAL,
            fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
            height: 40,
            width:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 33) / 100
                : (WINDOWWIDTH * 33) / 100,
            // paddingTop: 4,
          },
          tabBarScrollEnabled: true,
          tabBarItemStyle: {
            width:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 33) / 100
                : (WINDOWWIDTH * 33) / 100,

            flexDirection: FlexProps.DIRECTIONROW,
            height: 30,
            justifyContent: 'center',
            alignItems: 'center',
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width:
              orientation === Varaitions.LANDSCAPE
                ? (WINDOWHEIGHT * 33) / 100
                : (WINDOWWIDTH * 33) / 100,
            // marginLeft: 8,
            justifyContent: JustifyContentProps.CONTENTCENTER,
            alignItems: 'center',
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
            flexDirection: 'row',
            justifyContent: alignProps.SPACEBETWEEN,
            width:
              orientation === Varaitions.LANDSCAPE ? WINDOWHEIGHT : WINDOWWIDTH,
            alignSelf: 'center',
            // alignItems: 'stretch',
          },
          tabBarIconStyle: {
            height: 40,
          },
        }}>
        <Tab.Screen
          name={Strings.DETAILS}
          component={WorkdetailsComponent}
          options={{
            // lazy: true,
            // unmountOnBlur: true,
            headerShown: false,
            tabBarLabel: ({focused}) =>
              handleLabel(focused, WORK_ORDER_DETAILS, fontSize),
            // tabBarIcon: ({focused}) =>
            //   handleBIcon(focused, WORK_ORDER_DETAILS, iconSize),
          }}
          listeners={() => setTitle(WORK_ORDER_DETAILS)}
        />

        <Tab.Screen
          name={Strings.WORKFLOW}
          component={WorkFlowCompoenent}
          options={{
            // lazy: true,
            // unmountOnBlur: true,
            headerShown: false,
            tabBarLabel: ({focused}) =>
              handleLabel(focused, WORK_FLOW, fontSize),
            // tabBarIcon: ({focused}) =>
            //   handleBIcon(focused, WORK_FLOW, iconSize),
          }}
          listeners={() => setTitle(WORKFLOWS)}
        />

        <Tab.Screen
          name={Strings.MEDIACENTER2}
          component={LibraryComponent}
          options={{
            // lazy: true,
            // unmountOnBlur: true,
            headerShown: false,
            tabBarLabel: ({focused}) =>
              handleLabel(focused, MEDIA_CENTER, fontSize),
            // tabBarIcon: ({focused}) =>
            //   handleBIcon(focused, MEDIA_CENTER, iconSize),
          }}
          listeners={() => setTitle(MEDIA_CENTER)}
        />
      </Tab.Navigator>
    </View>
    </SafeAreaView>
  );
};

export default TopTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    width:'100%',
    height:'100%',
    backgroundColor: Colors.white,
  },
  iconTop: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    // marginBottom: 14,
    marginRight: 5,
  }),
  detailsView: {
    flexDirection: 'row',
    width: (WINDOWWIDTH * 33) / 100,
    height: 40,
    marginHorizontal: 0,
    // marginBottom: 3,
    // backgroundColor: 'red',

    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  iconStyles: {
    // height: 50,
    justifyContent: alignProps.ITEMSCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  detailsText: (focused, fontSize) => ({
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    marginBottom: 10,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.3,
    color: focused ? Colors.black : Colors.grey35,
  }),
  workflowView: {
    flexDirection: 'row',
    width: (WINDOWWIDTH * 33) / 100,
    height: 40,
    marginHorizontal: 0,
    // marginBottom: 3,
    // backgroundColor: 'red',

    justifyContent: 'center',
    alignItems: 'flex-start',
    // width: 80,
    // height: 40,
    // backgroundColor: 'red',
    // // justifyContent: alignProps.ITEMSCENTER,
    // justifyContent: 'flex-start',
    // alignItems: alignProps.ITEMSCENTER,
    // marginRight: 10,
  },
  workflowText: (focused, fontSize) => ({
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    marginBottom: 10,
    color: focused ? Colors.black : Colors.grey35,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    letterSpacing: 0.3,
  }),
  mediacenter: {
    flexDirection: 'row',
    width: (WINDOWWIDTH * 33) / 100,
    height: 40,
    marginHorizontal: 0,
    // marginBottom: 3,
    // backgroundColor: 'red',

    justifyContent: 'center',
    alignItems: 'flex-start',
    // width: 95,
    // justifyContent: 'flex-start',
    // alignItems: alignProps.ITEMSCENTER,
    // height: 40,
  },
  mediatext: (focused, fontSize) => ({
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    marginBottom: 10,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    // letterSpacing: 0.2,
    color: focused ? Colors.black : Colors.grey35,
  }),
});
