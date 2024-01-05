import React from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import EquipmentInfo from '../screens/equipment/info/EquipmentInfo';
import EquipmentLibrary from '../screens/equipment/library/EquipmentLibrary';
import EquipmentNotes from '../screens/equipment/notes/EquipmentNotes';
import EquipmentWorkFlows from '../screens/equipment/workflows/EquipmentWorkFlows';
import {
  FontsValues,
  FontsFamily,
  LettersSpacing,
  FlexProps,
  JustifyContentProps,
} from '../utils/Values';
import {Dimensions, SafeAreaView, StyleSheet} from 'react-native';
import {Image} from 'react-native';
import EquipDynamicHeader from '../components/molecules/EquipDynamicHeader';
import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import { Varaitions } from '../utils/constants';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const FilledWrench = '../assets/Images/focusWrench.png';
const UnFilledWrench = '../assets/Images/WrenchImg.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';
const FilledNotes = '../assets/Images/Notes.png';
const UnFilledNotes = '../assets/Images/UnFilledNotes.png';

const Tab = createMaterialTopTabNavigator();
const renderEquipmentInfo = (route, navigation) => (
  <EquipmentInfo
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);
const renderEquipmentLibrary = (route, navigation) => (
  <EquipmentLibrary
    route={route.params.params !== undefined ? route.params : route}
    navigation={navigation}
  />
);
const renderEquipmentNotes = (route, navigation) => (
  <EquipmentNotes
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
  const [_title, setTitle] = React.useState(
    route?.params?.params?.customerName,
  );
  const [orientation,setOrientation] = React.useState(null);

  const handleBIcon = (focused, tabName) => {
    switch (tabName) {
      case Strings.EQUIPMENT_INFO:
        return (
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            style={styles.resizeImg1}
          />
        );
      case Strings.EQUIPMENT_LIBRARY:
        return (
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            style={styles.resizeImg2}
          />
        );
      case Strings.EQUIPMENT_NOTES:
        return (
          <Image
            source={focused ? require(FilledNotes) : require(UnFilledNotes)}
            style={styles.resizeImg3}
          />
        );
      case Strings.EQUIPMENT_WORKFLOWS:
        return (
          <Image
            source={focused ? require(FilledWrench) : require(UnFilledWrench)}
            style={styles.resizeImg4}
          />
        );
      default:
        return null;
    }
  };

  const getOrientation = () => {
    const { width, height } = Dimensions.get(Varaitions.WINDOW);
    if (width > height) {
      setOrientation(Varaitions.LANDSCAPE);
    } else {
      setOrientation(Varaitions.PORTRAIT);
    }
  };

  React.useEffect(()=>{
    // settabwidth(orientation);
    const onOrientationChange = () => {
      getOrientation();
    };
    // Add event listener
    Dimensions.addEventListener(Varaitions.CHANGE, onOrientationChange);
    // Initial orientation check
    getOrientation();
  },
  [orientation]);

  return (
    <SafeAreaView style={styles.MainView}>
      <EquipDynamicHeader
        title={_title}
        route={route.params}
        navigation={navigation}
        reload={''}
      />

      <Tab.Navigator
        style={{}}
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
            fontSize: FontsValues.SMALL,
            height: 40,
          },
          tabBarScrollEnabled: false,
          tabBarItemStyle: {
            width:  Dimensions.get(Varaitions.WINDOW).width / 4,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: orientation === Varaitions.LANDSCAPE ? 180 : 100,
            // marginLeft: 18,
            justifyContent: JustifyContentProps.CONTENTCENTER,
          },
          tabBarStyle: {
            elevation: 0,
            shadowOpacity: 0,
          },
          tabBarIconStyle: {
            height: 40,
          },
        }}>
        <Tab.Screen
          name={'Info'}
          component={() => renderEquipmentInfo(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_INFO),
          }}
          listeners={() => setTitle('Equipment Info')}
        />

        <Tab.Screen
          name={'Workflows'}
          component={() => renderEquipmentWorkFlows(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_WORKFLOWS),
          }}
          listeners={() => setTitle('Equipment Workflows')}
        />

        <Tab.Screen
          name={'Notes'}
          component={() => renderEquipmentNotes(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_NOTES),
          }}
          listeners={() => setTitle('Equipment Notes')}
        />

        <Tab.Screen
          name={'Library'}
          component={() => renderEquipmentLibrary(route, navigation)}
          options={{
            unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.EQUIPMENT_LIBRARY),
          }}
          listeners={() => setTitle('Equipment Library')}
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
  resizeImg1: {resizeMode: 'contain', width: 22, height: 22},
  resizeImg2: {resizeMode: 'contain', width: 22, height: 22},
  resizeImg3: {resizeMode: 'contain', width: 20, height: 20},
  resizeImg4: {resizeMode: 'contain', width: 22, height: 22},
});
