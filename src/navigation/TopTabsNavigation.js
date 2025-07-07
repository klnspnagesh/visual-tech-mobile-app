import React, {useEffect, useRef} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import WorkFlow from '../screens/workflow/WorkFlow';
import Library from '../screens/library/Library';
import WorkOrderDetails from '../screens/workorderdetails/WorkOrderDetails';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  AttachmentDimensions,
} from '../utils/Values';
import {
  Image,
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Dimensions,
  Animated,
} from 'react-native';
import {WORK_ORDER_DETAILS, WORKFLOWS, MEDIA_CENTER} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';
import {saveUserInLocalStorageAsync} from '../services/LocalStorage';
import {useIsFocused} from '@react-navigation/native';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookmark.png';
const UnFilledLibrary = '../assets/Images/bookmarklight.png';

import {useFontSize} from '../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';

const Tab = createMaterialTopTabNavigator();
function MyTabBar({
  state,
  descriptors,
  navigation,
  position,
  fontSize,
  iconSize,
}) {
  const translateX = useRef(new Animated.Value(0)).current;
  const tabWidth = Dimensions.get('window').width / state.routes.length;
  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [state.index]);

  const getLabelIcon = (label, focus) => {
    switch (label) {
      case 'Details':
        return focus ? require(FilledDoc) : require(UnFilledDoc);

      case 'Workflows':
        return focus ? require(FilledWrench) : require(UnFilledWrench);

      case 'Media Center':
        return focus ? require(FilledLibrary) : require(UnFilledLibrary);

      default:
        return focus ? require(FilledDoc) : require(UnFilledDoc);
    }
  };

  return (
    <View style={{flexDirection: 'row', position: 'relative'}}>
      <Animated.View
        style={{
          position: 'absolute',
          height: 2,
          width: tabWidth,
          bottom: 0,
          backgroundColor: Colors.LibText,
          transform: [{translateX}],
        }}
      />
      {state.routes.map((route, index) => {
        const {options} = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
            ? options.title
            : route.name;

        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
          });

          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={isFocused ? {selected: true} : {}}
            accessibilityLabel={options.tabBarAccessibilityLabel}
            key={index}
            onPress={onPress}
            onLongPress={onLongPress}
            style={styles.tabContainer(isFocused)}>
            <Image
              source={getLabelIcon(label, isFocused)}
              style={styles.iconTop(iconSize)}
              resizeMode="contain"
            />
            <Text style={[styles.detailsText(isFocused, fontSize), {}]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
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

  React.useEffect(() => {
    setParams(route?.params?.params ? route?.params?.params : route?.params);
  }, [route?.params]);

  const WoStatusFun = res => {
    if (res?.data?.status) {
      setJobStatus(res?.data?.status);
      setParams({...params, jobStatus: res?.data?.status});
      saveUserInLocalStorageAsync(res?.data?.status, 'PrevS');
    }
  };

  return (
    <SafeAreaView style={styles.MainView}>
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
        tabBar={props => (
          <MyTabBar {...props} fontSize={fontSize} iconSize={iconSize} />
        )}>
        <Tab.Screen
          name={Strings.DETAILS}
          component={WorkdetailsComponent}
          listeners={() => setTitle(WORK_ORDER_DETAILS)}
        />

        <Tab.Screen
          name={Strings.WORKFLOW}
          component={WorkFlowCompoenent}
          listeners={() => setTitle(WORKFLOWS)}
          options={{animationEnabled: false}}
        />

        <Tab.Screen
          name={Strings.MEDIACENTER2}
          component={LibraryComponent}
          listeners={() => setTitle(MEDIA_CENTER)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};

export default TopTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    width: '100%',
    height: '100%',
    backgroundColor: Colors.white,
  },
  tabContainer: isFocused => ({
    flex: 1,
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    // borderBottomWidth: isFocused ? 2 : 0,
    // borderBottomColor:Colors.LibText
  }),
  iconTop: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: AttachmentDimensions.AttachmentDimensions,
    marginRight: 5,
    marginBottom: 2,
  }),
  detailsText: (focused, fontSize) => ({
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: focused ? Colors.black : Colors.grey35,
    marginBottom: 2,
  }),
});
