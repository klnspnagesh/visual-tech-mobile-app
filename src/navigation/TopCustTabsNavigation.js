import React, {useEffect} from 'react';
import {createMaterialTopTabNavigator} from '@react-navigation/material-top-tabs';
import CustInfo from '../screens/customer/info/CustInfo';
import CustLibrary from '../screens/customer/library/CustLibrary';
import CustSettings from '../screens/customer/settings/CustSettings';
import Strings from '../utils/Strings';
import {
  FontsValues,
  FontsFamily,
  FlexProps,
  JustifyContentProps,
  LettersSpacing,
  increaseFontSize,
  increaseIconSize,
  IconSizes,
} from '../utils/Values';
import {Dimensions, StyleSheet, View} from 'react-native';
import {Image, Text} from 'react-native';
import CustDynamicHeader from '../components/molecules/CustDynamicHeader';
import Colors from '../utils/Colors';
import CustEquipments from '../screens/customer/equipments/CustEquipments';
import {getUserFromStorageAsync} from '../services/LocalStorage';
import {getCustomerInfoAsync} from '../services/WorkOrderService';
import {Status, Varaitions, WINDOWWIDTH} from '../utils/constants';
import {useFontSize} from '../components/FontSizeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import {useIsFocused} from '@react-navigation/native';

const FilledDoc = '../assets/Images/docfilled.png';
const UnFilledDoc = '../assets/Images/docunfilled.png';
const Filledbreifcase = '../assets/Images/breifcase.png';
const FilledLibrary = '../assets/Images/bookshelf.png';
const UnFilledLibrary = '../assets/Images/Library.png';
const FilledEquipment = '../assets/Images/Vector.png';
const UnFilledEquipment = '../assets/Images/filledEqpt.png';
const UnFilledBriefCase = '../assets/Images/unfilledbreifcase.png';

const Tab = createMaterialTopTabNavigator();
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

// const renderCustInfo = ({route, navigation, info}) => {
//   const isFocused = useIsFocused();
//   const [shouldRender, setShouldRender] = React.useState(false);

//   useEffect(() => {
//     setShouldRender(isFocused);
//   }, [isFocused]);

//   return shouldRender ? (
//     <CustInfo
//       route={route?.params?.params !== undefined ? route?.params : route}
//       navigation={navigation}
//       data={info}
//     />
//   ) : null;
// };

// const renderCustLibrary = ({route, navigation, info}) => {
//   const isFocused = useIsFocused();
//   const [shouldRender, setShouldRender] = React.useState(false);

//   useEffect(() => {
//     setShouldRender(isFocused);
//   }, [isFocused]);

//   return shouldRender ? (
//     <CustLibrary
//       route={route?.params?.params !== undefined ? route?.params : route}
//       navigation={navigation}
//       data={info}
//     />
//   ) : null;
// };

// const renderSettings = ({route, navigation, info}) => {
//   const isFocused = useIsFocused();
//   const [shouldRender, setShouldRender] = React.useState(false);

//   useEffect(() => {
//     setShouldRender(isFocused);
//   }, [isFocused]);

//   return shouldRender ? (
//     <CustSettings
//       route={route?.params?.params !== undefined ? route?.params : route}
//       navigation={navigation}
//       data={info}
//     />
//   ) : null;
// };

// const renderCustEquipments = ({route, navigation, info}) => {
//   const isFocused = useIsFocused();
//   const [shouldRender, setShouldRender] = React.useState(false);

//   useEffect(() => {
//     setShouldRender(isFocused);
//   }, [isFocused]);

//   return shouldRender ? (
//     <CustEquipments
//       route={route?.params?.params !== undefined ? route?.params : route}
//       navigation={navigation}
//       data={info}
//     />
//   ) : null;
// };

const CustomTabLabel = (label, focused, fontSize) => (
  <Text style={styles.customLabelStyle(focused, fontSize)}>{label}</Text>
);

const TopCustTabsNavigation = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [_title, setTitle] = React.useState(
    route?.params?.custItem?.Customer?.name,
  );
  //this are for future implimentation setStartIndex setEndIndex
  const [startIndex] = React.useState(0);
  const [endIndex] = React.useState(3);
  const [info, setInfo] = React.useState('');

  const CustInfoComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderCustInfo(route, navigation, info) : null;
  };

  const CustWorkOrderComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderSettings(route, navigation, info) : null;
  };

  const CustEquipmentComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderCustEquipments(route, navigation, info) : null;
  };

  const CustLibraryComponent = () => {
    const isFocused = useIsFocused();
    const [shouldRender, setShouldRender] = React.useState(false);

    useEffect(() => {
      if (isFocused) {
        setShouldRender(true);
      } else {
        setShouldRender(false);
      }
    }, [isFocused]);

    return shouldRender ? renderCustLibrary(route, navigation, info) : null;
  };

  const handleBIcon = (focused, tabName, iconSize) => {
    switch (tabName) {
      case Strings.TITLECUSTINFO:
        return (
          <Image
            source={focused ? require(FilledDoc) : require(UnFilledDoc)}
            style={styles.tabIconStyle(iconSize)}
          />
        );
      case Strings.TITLELIBRARY:
        return (
          <Image
            source={focused ? require(FilledLibrary) : require(UnFilledLibrary)}
            style={styles.tabIconStyle(iconSize)}
          />
        );
      case Strings.TITLECUSTSETTINGS:
        return (
          <Image
            source={
              focused ? require(Filledbreifcase) : require(UnFilledBriefCase)
            }
            style={styles.tabIconStyle(iconSize)}
          />
        );

      case Strings.TITLECUSTEQUIPMENTS:
        return (
          <Image
            source={
              focused ? require(UnFilledEquipment) : require(FilledEquipment)
            }
            style={styles.tabIconStyle(iconSize)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={{flex:1}}>
    <View style={styles.MainView}>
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
        lazy={true}
        unmountOnBlur={true}
        screenOptions={{
          tabBarScrollEnabled: false,
          tabBarItemStyle: {
            // width: Dimensions.get(Varaitions.WINDOW).width / 3.9,
            // paddingHorizontal: 5,
            flexDirection: FlexProps.DIRECTIONROW,
            height: 34,
            // marginLeft: 10,
            alignItems: 'center',
          },
          tabBarIndicatorStyle: {
            backgroundColor: Colors.LibText,
            width: Dimensions.get(Varaitions.WINDOW).width / 4,
            // justifyContent: JustifyContentProps.CONTENTCENTER,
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
          name={Strings.TITLECUSTINFO}
          component={CustInfoComponent}
          options={{
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTINFO, iconSize),
            tabBarLabel: ({focused}) =>
              CustomTabLabel('Details', focused, fontSize),
          }}
          listeners={() => setTitle(Strings.TITLECUSTINFO)}
        />
        <Tab.Screen
          name={Strings.TITLECUSTSETTINGS}
          component={CustWorkOrderComponent}
          options={{
            // lazy: true,
            // unmountOnBlur: true,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTSETTINGS, iconSize),
            tabBarLabel: ({focused}) =>
              CustomTabLabel(Strings.TITLECUSTSETTINGS, focused, fontSize),
          }}
          listeners={() => setTitle(Strings.TITLECUSTSETTINGS)}
        />
        <Tab.Screen
          name={Strings.TITLECUSTEQUIPMENTS}
          component={CustEquipmentComponent}
          options={{
            // lazy: true,
            // unmountOnBlur: true,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLECUSTEQUIPMENTS, iconSize),
            tabBarLabel: ({focused}) =>
              CustomTabLabel(Strings.TITLECUSTEQUIPMENTS, focused, fontSize),
          }}
          listeners={() => setTitle(Strings.TITLECUSTEQUIPMENTS)}
        />
        <Tab.Screen
          name={Strings.TITLELIBRARY}
          component={CustLibraryComponent}
          options={{
            // lazy: true,
            // unmountOnBlur: true,
            headerShown: false,
            tabBarIcon: ({focused}) =>
              handleBIcon(focused, Strings.TITLELIBRARY, iconSize),
            tabBarLabel: ({focused}) =>
              CustomTabLabel(Strings.TITLELIBRARY, focused, fontSize),
          }}
          listeners={() => setTitle(Strings.TITLELIBRARY)}
        />
      </Tab.Navigator>
    </View>
    </SafeAreaView>
  );
};

export default TopCustTabsNavigation;

const styles = StyleSheet.create({
  tabIconStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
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
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
});
