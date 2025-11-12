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
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Animated,
  Platform,
  useWindowDimensions,
  TouchableWithoutFeedback,
  Keyboard
} from 'react-native';
import {WORK_ORDER_DETAILS, WORKFLOWS, MEDIA_CENTER} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';
import {saveUserInLocalStorageAsync} from '../services/LocalStorage';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import WfWrenchIcon from '../assets/Images/WfWrench.svg';
import WrenchOutLineIcon from '../assets/Images/WrenchOutline.svg';
import MediaIcon from '../assets/Images/bookOutline.svg';
import ManualsIcon from '../assets/Images/Manuals.svg';

import {useFontSize} from '../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';

const Tab = createMaterialTopTabNavigator();
const MyTabBar = React.memo(({
  state,
  descriptors,
  navigation,
  position,
  fontSize,
  iconSize,
  screenWidth
}) => {
  const translateX = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * screenWidth,
      useNativeDriver: true,
    }).start();
  }, [state.index]);

  const iconSizeValue = increaseIconSize(24, iconSize);

  const getLabelIcon = (label, focus) => {
    switch (label) {
      case 'Details':
        return focus ? (
          <FileIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={styles.marginBottom3}
          />
        ) : (
          <FileOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={styles.marginBottom3}
          />
        );
      case 'Workflows':
        return focus ? (
          <WfWrenchIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={styles.marginBottom3}
          />
        ) : (
          <WrenchOutLineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={styles.marginBottom3}
          />
        );
      case 'Media Center':
        return focus ? (
          <ManualsIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={styles.marginBottomRight3}
          />
        ) : (
          <MediaIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={styles.marginBottomRight3}
          />
        );
      default:
        return focus ? (
          <FileIcon height={30} width={30} />
        ) : (
          <FileIcon height={30} width={30} />
        );
    }
  };
  return (
    <View style={styles.labelContainer}>
      <Animated.View
        style={styles.animatedView(translateX, screenWidth)}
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
            {getLabelIcon(label, isFocused)}
            <Text style={styles.detailsText(isFocused, fontSize)}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
})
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

const TopTabsNavigation = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();

  const [_title, setTitle] = React.useState(WORK_ORDER_DETAILS);
  const [params, setParams] = React.useState({});
  const [jobStatus, setJobStatus] = React.useState(route?.params?.jobStatus);
  const {width} = useWindowDimensions()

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
                <>
      <DynamicHeader
        title={_title}
        route={params}
        navigation={navigation}
        reload={''}
        jobStatus={jobStatus}
        handleWoStatusFun={WoStatusFun}
      />
      <Tab.Navigator
      // screenOptions={{lazy:true}}
      // removeClippedSubviews={true}
        tabBar={props => (
          <MyTabBar {...props} fontSize={fontSize} iconSize={iconSize} screenWidth={width/3} />
        )}>
        <Tab.Screen
          name={Strings.DETAILS}
          component={WorkdetailsComponent}
          initialParams={route?.params}
          listeners={() => setTitle(WORK_ORDER_DETAILS)}
        />

        <Tab.Screen
          name={Strings.WORKFLOW}
          component={WorkFlowComponent}
          initialParams={route?.params}
          listeners={() => setTitle(WORKFLOWS)}
          // options={{animationEnabled: false}}
        />

        <Tab.Screen
          name={Strings.MEDIACENTER2}
          initialParams={route?.params}
          component={LibraryComponent}
          listeners={() => setTitle(MEDIA_CENTER)}
        />
      </Tab.Navigator>
      </>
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
  flexView:{
    flex:1,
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
  marginBottom3:{marginBottom: 3},
  marginBottomRight3:{marginBottom: 3, marginRight: 3},
  labelContainer:{flexDirection: 'row', position: 'relative'},
  animatedView:(translateX,tabWidth)=>({
          position: 'absolute',
          height: 2,
          width: tabWidth,
          bottom: 0,
          backgroundColor: Colors.LibText,
          transform: [{translateX:translateX}],
        })
});
