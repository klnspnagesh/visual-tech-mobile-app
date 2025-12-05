import React, {useRef, useEffect} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';
import {
  FontsValues,
  FontsFamily,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
  AttachmentDimensions,
} from '../utils/Values';
import {
  Dimensions,
  StyleSheet,
  TouchableOpacity,
  Text,
  View,
  Animated,
} from 'react-native';
import EquipDynamicHeader from '../components/molecules/EquipDynamicHeader';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {Varaitions} from '../utils/constants';
import {useFontSize} from '../components/FontSizeContext';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';

import FileIcon from '../assets/Images/File.svg';
import FileOutlineIcon from '../assets/Images/FileOutline.svg';
import ClipboardIcon from '../assets/Images/clipboard.svg';
import BookShelfIcon from '../assets/Images/bookshelf.svg';
import ClipBoardOutlineIcon from '../assets/Images/ClipBoardOutline.svg';
import BookShelfOutlineIcon from '../assets/Images/BookShelfOutline.svg';
import { SafeAreaView } from 'react-native-safe-area-context';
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

    const [tabWidth, setTabWidth] = React.useState(Dimensions.get('window').width / state.routes.length);

 const onLayout = (event) => {
  const width = event.nativeEvent.layout.width;
  const newWidth = width / state.routes.length;
 
  if (newWidth !== tabWidth) {
    setTabWidth(newWidth);
  }
};
    const Orientation = HandleModeChange();

  useEffect(() => {
    Animated.spring(translateX, {
      toValue: state.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [state.index,tabWidth]);

  const iconSizeValue = increaseIconSize(24, iconSize);

  const getLabelIcon = (label, focus) => {
    switch (label) {
      case 'Details':
        return focus ? (
          <FileIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        ) : (
          <FileOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        );

      case 'Work Orders':
        return focus ? (
          <ClipboardIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        ) : (
          <ClipBoardOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        );

      case 'Library':
        return focus ? (
          <BookShelfIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        ) : (
          <BookShelfOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        );

      default:
        return focus ? (
          <FileIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        ) : (
          <FileOutlineIcon
            height={iconSizeValue}
            width={iconSizeValue}
            style={{marginBottom: 3}}
          />
        );
    }
  };

  return (
    <View 
     onLayout={onLayout}
    style={{flexDirection: 'row', position: 'relative'}}>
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
            style={[styles.tabContainer,{flexDirection:Orientation === Varaitions.LANDSCAPE ? 'row' : 'column'}]}>
            {getLabelIcon(label, isFocused)}

            <Text style={[styles.detailsText(isFocused, fontSize), {}]}>
              {label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const renderEquipmentInfo = (route, navigation) => (
  <EquipmentInfo
    route={route?.params?.params !== undefined ? route?.params : route}
    navigation={navigation}
  />
);
const renderEquipmentLibrary = (route, navigation) => (
  <EquipmentLibrary
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);
const renderEquipmentWorkFlows = (route, navigation) => (
  <EquipmentWorkFlows
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);
const TopEquipTabsNavigation = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const _title =
    typeof route?.params?.params?.equipmentName === 'number'
      ? route?.params?.params?.equipObj?.name
      : route?.params?.params?.equipmentName;
  const [scrName, setScrName] = React.useState(false);
  const [orientation, setOrientation] = React.useState(null);
  const [libraryProp, setlibraryProp] = React.useState('');

  const EquipmentInfoComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useFocusEffect(
      React.useCallback(() => {
        if (isFocused) {
          setShouldRender(true);
        } else {
          setShouldRender(false);
        }
      }, [isFocused]),
    );

    return shouldRender ? renderEquipmentInfo(route, navigation) : null;
  };

  const EquipmentWorkOrdersComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useFocusEffect(
      React.useCallback(() => {
        if (isFocused) {
          setShouldRender(true);
        } else {
          setShouldRender(false);
        }
      }, [isFocused]),
    );

    return shouldRender ? renderEquipmentWorkFlows(route, navigation) : null;
  };

  const EquipmentLibraryComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);
    useFocusEffect(
      React.useCallback(() => {
        if (isFocused) {
          setShouldRender(true);
        } else {
          setShouldRender(false);
        }
      }, [isFocused]),
    );

    return shouldRender ? renderEquipmentLibrary(route, navigation) : null;
  };

  const getOrientation = () => {
    const {width, height} = Dimensions.get(Varaitions.WINDOW);
    if (width > height) {
      setOrientation(Varaitions.LANDSCAPE);
    } else {
      setOrientation(Varaitions.PORTRAIT);
    }
  };
  useFocusEffect(
    React.useCallback(() => {
      const onOrientationChange = () => {
        getOrientation();
      };
      Dimensions.addEventListener(Varaitions.CHANGE, onOrientationChange);
      getOrientation();
    }, [orientation]),
  );

  return (
    <SafeAreaView style={styles.MainView}>
      <EquipDynamicHeader
        title={_title}
        // route={route.params}
        route={route.params.params !== undefined ? route.params : route}
        navigation={navigation}
        reload={''}
        scrName={scrName}
        libraryProp={libraryProp}
      />

      <Tab.Navigator
        tabBar={props => (
          <MyTabBar {...props} fontSize={fontSize} iconSize={iconSize} />
        )}   
        >
        <Tab.Screen
          name={'Details'}
          component={EquipmentInfoComponent}
          listeners={() => {
            setScrName(true);
            setlibraryProp('');
          }}
        />

        <Tab.Screen
          name={'Work Orders'}
          component={EquipmentWorkOrdersComponent}
          listeners={() => {
            setScrName(false);
            setlibraryProp('');
          }}
        />

        <Tab.Screen
          name={'Library'}
          component={EquipmentLibraryComponent}
          listeners={() => {
            setScrName(false);
            setlibraryProp('Library');
          }}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};
export default TopEquipTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    // width: '100%',
    backgroundColor: Colors.white,
  },
  tabContainer: {
    flex: 1,
    marginTop: 8,
    paddingBottom: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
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
