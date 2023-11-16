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
} from '../utils/Values';
import {Dimensions, SafeAreaView, StyleSheet} from 'react-native';
import {Image} from 'react-native';
import {
  WORK_ORDER_DETAILS,
  WORK_FLOW,
  LIBRARYs,
  WORKFLOWS,
} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';

const screenWidth = Dimensions.get('window').width;
const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';

const Tab = createMaterialTopTabNavigator();

const renderWoDetails = (route, navigation, _title) =>
  _title === WORK_ORDER_DETAILS && (
    <WorkOrderDetails
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );
const renderWorkFlows = (route, navigation, _title) =>
  _title === WORKFLOWS && (
    <WorkFlow
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );

const renderLibrary = (route, navigation, _title) =>
  _title === LIBRARYs && (
    <Library
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );

const TopTabsNavigation = ({route, navigation}) => {
  console.log(route, 'TopTabsNavigationnn');
  const [_title, setTitle] = React.useState(WORK_ORDER_DETAILS);
  const [params, setParams] = React.useState(
    route?.params?.params ? route?.params?.params : route?.params,
  );
  const [jobStatus, setJobStatus] = React.useState(route?.params?.jobStatus);

  const WorkflowComponent = () => renderWorkFlows(route, navigation, _title);

  const LibraryComponent = () => renderLibrary(route, navigation, _title);

  const WorkdetailsComponent = () => renderWoDetails(route, navigation, _title);

  const handleBIcon = (focused, tabName) => {
    if (tabName === WORK_ORDER_DETAILS) {
      return (
        <Image
          source={focused ? require(FilledDoc) : require(UnFilledDoc)}
          size={IconSizes.SMALL}
        />
      );
    }

    if (tabName === WORK_FLOW) {
      return (
        <Image
          source={focused ? require(FilledWrench) : require(UnFilledWrench)}
          size={IconSizes.SMALL}
        />
      );
    }
    if (tabName === LIBRARYs) {
      return (
        <Image
          source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
          size={IconSizes.SMALL}
        />
      );
    }
  };

  const WoStatusFun = res => {
    console.log(res, params, 'WoStatusFun');
    setParams(params => ({
      ...params,
      jobStatus: res?.data?.status ? res?.data?.status : params?.jobStatus,
    }));
  };
  useEffect(() => {
    if (jobStatus) {
      setJobStatus(params?.jobStatus);
    }
    setParams(route?.params?.params ? route?.params?.params : route?.params);
  }, [jobStatus, params, route?.params]);
  //     console.log(route.params.cookies, 'line88');
  //     navigation.navigate(Strings.DETAILS);
  //     setParams({...route?.params, cookies: false});
  //   }
  // }, [route.params.cookies, navigation, route.params]);

  return (
    <SafeAreaView style={styles.MainView}>
      <DynamicHeader
        title={_title}
        route={params}
        navigation={navigation}
        reload={''}
        jobStatus={jobStatus}
      />
      <Tab.Navigator
        initialRouteName={
          route?.params?.screenName ? Strings.WORKFLOW : Strings.DETAILS
        }
        screenOptions={{
          tabBarLabelStyle: {
            textTransform: 'none',
            fontFamily: FontsFamily.SOFIAPROBOLD,
            letterSpacing: LettersSpacing.NORMAL,
            fontSize: FontsValues.MEDIUM,
            height: 40,
          },
          tabBarScrollEnabled: true,
          tabBarItemStyle: {
            width: (screenWidth * 33) / 100,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: 100,
            marginLeft: 18,
            justifyContent: JustifyContentProps.CONTENTCENTER,
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
            justifyContent: 'space-between',
          },
          tabBarIconStyle: {
            height: 40,
          },
        }}>
        <Tab.Screen
          name={Strings.DETAILS}
          component={WorkdetailsComponent}
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_ORDER_DETAILS),
          }}
          listeners={() => setTitle(WORK_ORDER_DETAILS)}
        />

        <Tab.Screen
          name={Strings.WORKFLOW}
          component={() =>
            _title === WORKFLOWS && (
              <WorkFlow
                route={route.params.params !== undefined ? route.params : route}
                navigation={navigation}
                handleWoStatusFun={WoStatusFun}
                jobStatus={jobStatus}
              />
            )
          }
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, WORK_FLOW),
          }}
          listeners={() => setTitle(WORKFLOWS)}
        />

        <Tab.Screen
          name={Strings.LIBRARY}
          component={LibraryComponent}
          options={{
            lazy: true,
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) => handleBIcon(focused, LIBRARYs),
          }}
          listeners={() => setTitle(LIBRARYs)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};

export default TopTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
