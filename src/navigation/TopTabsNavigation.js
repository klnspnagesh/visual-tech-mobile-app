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
  Platform,
  Keyboard
} from 'react-native';
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import {WORK_ORDER_DETAILS, WORKFLOWS, MEDIA_CENTER} from '../utils/constants';
import DynamicHeader from '../components/molecules/DynamicHeader';
import Colors from '../utils/Colors';
import {saveUserInLocalStorageAsync} from '../services/LocalStorage';
import {useIsFocused} from '@react-navigation/native';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import WfWrenchIcon from '../assets/Images/WfWrench.svg';
import WrenchOutLineIcon from '../assets/Images/WrenchOutline.svg';
import MediaIcon from '../assets/Images/bookOutline.svg';
import ManualsIcon from '../assets/Images/Manuals.svg';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookmark.png';
const UnFilledLibrary = '../assets/Images/bookmarklight.png';

import {useFontSize} from '../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import { TouchableWithoutFeedback } from 'react-native';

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
        style={styles.animatedView(translateX, tabWidth)}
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
}
const renderWoDetails = (route, navigation, _title) => {

  return (
    <WorkOrderDetails
    route={route?.params?.params !== undefined ? route?.params : route}
    navigation={navigation}
    />
  );
}

const renderWorkFlows = (route, navigation, _title, jobStatus, WoStatusFun) => {
  return (
    <WorkFlow
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
      handleWoStatusFun={WoStatusFun}
      jobStatus={jobStatus}
    />
  );
}

const renderLibrary = (route, navigation, _title) => {
   return (
    <Library
      route={route.params.params !== undefined ? route.params : route}
      navigation={navigation}
    />
  );
}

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

  const WorkFlowComponent = () => {
    // const isFocused = useIsFocused();
    // const [shouldRender, setShouldRender] = React.useState(false);

    // useEffect(() => {
    //   if (isFocused) {
    //     setShouldRender(true);
    //   } else {
    //     setShouldRender(false);
    //   }
    // }, [isFocused]);

    // return shouldRender
    //   ? renderWorkFlows(route, navigation, _title, jobStatus, WoStatusFun)
    //   : null;

      return renderWorkFlows(route, navigation, _title, jobStatus, WoStatusFun)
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
      <KeyboardAvoidingView
             style={styles.flexView}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 133 : 0}
             >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
                <>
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
          component={WorkFlowComponent}
          listeners={() => setTitle(WORKFLOWS)}
          options={{animationEnabled: false}}
        />

        <Tab.Screen
          name={Strings.MEDIACENTER2}
          component={LibraryComponent}
          listeners={() => setTitle(MEDIA_CENTER)}
        />
      </Tab.Navigator>
      </>
      </TouchableWithoutFeedback>
    </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default TopTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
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
