import React from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  FlexProps,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
  IconNames,
  IconSizes,
} from '../utils/Values';
import {Dimensions, SafeAreaView, StyleSheet} from 'react-native';
import {Image} from 'react-native';
import EquipDynamicHeader from '../components/molecules/EquipDynamicHeader';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {CREATEEQUIPMENT, Varaitions, WINDOWWIDTH} from '../utils/constants';
import {SubNavigation} from './SubNavigation';
import {useFontSize} from '../components/FontSizeContext';
import {useIsFocused} from '@react-navigation/native';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/FilledDocument.png';
const UnFilledWrench = '../assets/Images/UnFilledDoc.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';
const FilledNotes = '../assets/Images/Notes.png';
const UnFilledNotes = '../assets/Images/UnFilledNotes.png';

const Tab = createMaterialTopTabNavigator();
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

    React.useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderEquipmentInfo(route, navigation) : null;
  };

  const EquipmentWorkOrdersComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    React.useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderEquipmentWorkFlows(route, navigation) : null;
  };

  const EquipmentLibraryComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    React.useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
        setlibraryProp('Library');
      } else {
        setShouldRender(false);
        setlibraryProp('');
      }
    }, [isFocused]);

    return shouldRender ? renderEquipmentLibrary(route, navigation) : null;
  };

  const handleBIcon = (focused, tabName) => {
    switch (tabName) {
      case Strings.EQUIPMENT_INFO:
        return (
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            style={styles.resizeImg1(iconSize)}
          />
        );
      case Strings.EQUIPMENT_LIBRARY:
        return (
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            style={styles.resizeImg2(iconSize)}
          />
        );
      case Strings.EQUIPMENT_NOTES:
        return (
          <Image
            source={focused ? require(FilledNotes) : require(UnFilledNotes)}
            style={styles.resizeImg3(iconSize)}
          />
        );
      case Strings.EQUIPMENT_WORKFLOWS:
        return (
          <Image
            source={focused ? require(FilledWrench) : require(UnFilledWrench)}
            style={styles.resizeImg4(iconSize)}
          />
        );
      default:
        return null;
    }
  };

  const getOrientation = () => {
    const {width, height} = Dimensions.get(Varaitions.WINDOW);
    if (width > height) {
      setOrientation(Varaitions.LANDSCAPE);
    } else {
      setOrientation(Varaitions.PORTRAIT);
    }
  };

  React.useEffect(() => {
    const onOrientationChange = () => {
      getOrientation();
    };
    // Add event listener
    Dimensions.addEventListener(Varaitions.CHANGE, onOrientationChange);
    // Initial orientation check
    getOrientation();
  }, [orientation]);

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
        initialRouteName={
          route.params?.screenName
            ? Strings.EQUIPMENT_WORKFLOWS
            : Strings.EQUIPMENT_INFO
        }
        screenOptions={{
          tabBarLabelStyle: {
            textTransform: 'none',
            fontFamily: FontsFamily.SOFIAPROBOLD,
            letterSpacing: LettersSpacing.NORMAL,
            fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
            height: 40,
            marginHorizontal: 0,
          },
          tabBarScrollEnabled: false,
          tabBarItemStyle: {
            width: Dimensions.get(Varaitions.WINDOW).width / 3.2,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
            // justifyContent: 'flex-start',
            marginHorizontal: 0,
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: Dimensions.get(Varaitions.WINDOW).width / 3.2,
            justifyContent: JustifyContentProps.CONTENTCENTER,
            marginHorizontal: 2,
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
            marginHorizontal: (WINDOWWIDTH * 5) / 100,
          },
          tabBarIconStyle: {
            height: 40,
            alignItems: 'center',
          },
        }}>
        <Tab.Screen
          name={'Details'}
          component={EquipmentInfoComponent}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_INFO),
          }}
          listeners={() => setScrName(true)}
        />

        <Tab.Screen
          name={'Work Orders'}
          component={EquipmentWorkOrdersComponent}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_WORKFLOWS),
          }}
          listeners={() => setScrName(false)}
        />

        <Tab.Screen
          name={'Library'}
          component={() => EquipmentLibraryComponent(route, navigation)}
          options={{
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_LIBRARY),
          }}
          listeners={() => setScrName(false)}
        />
      </Tab.Navigator>
    </SafeAreaView>
  );
};
export default TopEquipTabsNavigation;
const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  resizeImg1: iconSize => ({
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  resizeImg2: iconSize => ({
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  resizeImg3: iconSize => ({
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  resizeImg4: iconSize => ({
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
});
