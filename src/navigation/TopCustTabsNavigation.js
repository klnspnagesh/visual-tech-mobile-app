import React, {useEffect, useRef} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
  AttachmentDimensions,
} from '../utils/Values';
import {
  // SafeAreaView,
  StyleSheet,
  Image,
  Text,
  View,
  TouchableOpacity,
  Dimensions,
  Animated,
  Platform,
} from 'react-native';
import CustDynamicHeader from '../components/molecules/CustDynamicHeader';
import Colors from '../utils/Colors';
import CustEquipments from '../screens/customer/equipments/CustEquipments';
import {Status, Varaitions} from '../utils/constants';
import {useFontSize} from '../components/FontSizeContext';
import {useIsFocused} from '@react-navigation/native';
 
import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import BriefCaseOutlineIcon from '../assets/Images/BriefCaseOutline.svg';
import BriefCaseIcon from '../assets/Images/BriefCase.svg';
import EqptOutlineIcon from '../assets/Images/EqptOutline.svg';
import EqptIcon from '../assets/Images/equipment.svg';
import BookShelfIcon from '../assets/Images/bookshelf.svg';
import BookShelfOutlineIcon from '../assets/Images/BookShelfOutline.svg';
import {SafeAreaView} from 'react-native-safe-area-context';
import { HandleModeChange } from '../utils/OrientationChange';
 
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
  const orientation = HandleModeChange();
  const tabWidth =  orientation === Varaitions.LANDSCAPE ? Dimensions.get('window').width *0.9/ state.routes.length : Dimensions.get('window').width/ state.routes.length;
  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [state.index]);
 
  const iconSizeValue = increaseIconSize(20, iconSize);
 
  const getLabelIcon = (label, focus) => {
    switch (label) {
      case 'Details':
        return focus ? (
          <FileIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        ) : (
          <FileOutlineIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        );
 
      case Strings.TITLECUSTSETTINGS:
        return focus ? (
          <BriefCaseIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        ) : (
          <BriefCaseOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        );
 
      case Strings.TITLECUSTEQUIPMENTS:
        return focus ? (
          <EqptIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        ) : (
          <EqptOutlineIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        );
 
      case Strings.TITLELIBRARY:
        return focus ? (
          <BookShelfIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        ) : (
          <BookShelfOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        );
      default:
        return focus ? (
          <FileIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        ) : (
          <FileOutlineIcon height={iconSizeValue} width={iconSizeValue} style={{marginBottom: 3}} />
        );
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
            onPress={onPress}
            onLongPress={onLongPress}
            style={[styles.tabContainer(isFocused, tabWidth)]}>
            {getLabelIcon(label, isFocused)}
            <Text style={[styles.detailsText(isFocused, fontSize), {}]}>
              {label === 'Info' ? 'Details' : label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
 
const renderCustInfo = (route, navigation, info) => (
  <CustInfo
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);
 
const renderCustLibrary = (route, navigation, info) => (
  <CustLibrary
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);
const renderSettings = (route, navigation, info) => (
  <CustSettings
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);
 
const renderCustEquipments = (route, navigation, info) => (
  <CustEquipments
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
    data={info}
  />
);
 
const CustomTabLabel = (label, focused, fontSize) => (
  <Text style={styles.customLabelStyle(focused, fontSize)}>{label}</Text>
);
 
const CustomWoTabLabel = (label, focused, fontSize) => (
  <Text style={styles.customWoLabelStyle(focused, fontSize)}>
    {fontSize > 1.5 ? 'WO' : label}
  </Text>
);
 
const TopCustTabsNavigation = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [_title, setTitle] = React.useState(
    route?.params?.custItem?.Customer?.name,
  );
 
  const [info, setInfo] = React.useState('');
 
  const MemoCustInfoComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
 
    useEffect(() => {
      setShouldRender(isFocused);
    }, [isFocused]);
 
    return shouldRender ? renderCustInfo(route, navigation, info) : null;
  });
 
  const MemoCustWorkOrderComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
 
    useEffect(() => {
      setShouldRender(isFocused);
    }, [isFocused]);
 
    return shouldRender ? renderSettings(route, navigation, info) : null;
  });
 
  const MemoCustEquipmentComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
 
    useEffect(() => {
      setShouldRender(isFocused);
    }, [isFocused]);
 
    return shouldRender ? renderCustEquipments(route, navigation, info) : null;
  });
 
  const MemoCustLibraryComponent = React.memo(({route, navigation, info}) => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
 
    useEffect(() => {
      setShouldRender(isFocused);
    }, [isFocused]);
 
    return shouldRender ? renderCustLibrary(route, navigation, info) : null;
  });
 
  return (
    <SafeAreaView style={styles.MainView}>
      <CustDynamicHeader
        title={_title}
        route={route.params}
        navigation={navigation}
        reload={''}
      />
 
      <Tab.Navigator
        initialRouteName={
          route.params?.screenName ? Strings.WORKFLOW : Strings.DETAILS
        }
        tabBar={props => (
          <MyTabBar {...props} fontSize={fontSize} iconSize={iconSize} />
        )}>
        <Tab.Screen
          name={Strings.TITLECUSTINFO}
          children={() => (
            <MemoCustInfoComponent
              route={route}
              navigation={navigation}
              info={info}
            />
          )}
          listeners={() => setTitle(Strings.TITLECUSTINFO)}
        />
 
        <Tab.Screen
          name={Strings.TITLECUSTSETTINGS}
          children={() => (
            <MemoCustWorkOrderComponent
              route={route}
              navigation={navigation}
              info={info}
            />
          )}
          listeners={() => setTitle(Strings.TITLECUSTSETTINGS)}
        />
 
        <Tab.Screen
          name={Strings.TITLECUSTEQUIPMENTS}
          children={() => (
            <MemoCustEquipmentComponent
              route={route}
              navigation={navigation}
              info={info}
            />
          )}
          listeners={() => setTitle(Strings.TITLECUSTEQUIPMENTS)}
        />
 
        <Tab.Screen
          name={Strings.TITLELIBRARY}
          children={() => (
            <MemoCustLibraryComponent
              route={route}
              navigation={navigation}
              info={info}
            />
          )}
          listeners={() => setTitle(Strings.TITLELIBRARY)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};
 
export default TopCustTabsNavigation;
 
const styles = StyleSheet.create({
  customLabelStyle: (focused, fontSize) => ({
    textTransform: Status.NONE,
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    fontSize: focused
      ? increaseFontSize(FontsValues.MINISMALL, fontSize)
      : increaseFontSize(FontsValues.SEMISMALL, fontSize),
    height: 40,
    marginTop: 6,
    color: focused ? Colors.black : Colors.black,
  }),
 
  customWoLabelStyle: (focused, fontSize) => ({
    textTransform: Status.NONE,
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    fontSize: focused
      ? increaseFontSize(FontsValues.MINISMALL, fontSize)
      : increaseFontSize(FontsValues.SEMISMALL, fontSize),
    height: 40,
    marginTop: 6,
    color: focused ? Colors.black : Colors.black,
  }),
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  tabContainer: (isFocused, tabWidth) => ({
    width: tabWidth,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  }),
  iconTop: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginRight: 5,
    marginBottom: 2,
  }),
  detailsText: (focused, fontSize) => ({
    textAlign: 'center',
    flexWrap: 'wrap',
    fontFamily: focused ? FontsFamily.SOFIAPROBOLD : FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: focused ? Colors.black : Colors.grey35,
    marginTop: 2,
  }),
});