import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  ScrollView,
  useWindowDimensions,
} from 'react-native';
import { TabView } from 'react-native-tab-view';

import ArrowIcon from '../assets/Images/arrow.svg';
import SaveIcon from '../assets/Images/save.svg';
import PersonsIcon from '../assets/Images/user.svg';
import CalendarIcon from '../assets/Images/calendarFilled.svg';
import FilterIcon from '../assets/Images/Preferences.svg';
import WorkflowIcon from '../assets/Images/WrenchOutline.svg';
import WorkflowIconFocused from '../assets/Images/WorkFlowWrench.svg';
import CreditCardIcon from '../assets/Images/Creditcard.svg';

import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {theme} from '../theme';
import { scale } from '../utils/Responsive';
import { dynamic_screen_header_test_ids } from '../utils/AutomationTestId';

import { getUserSettingAsync } from '../services/UserService';
import { loginUserDataAsync } from '../services/AuthService';
import { useLoginDetailsStore } from '../store/globalStore';

import UserDetailsScreen from '../screens/ProfileUser/components/tabScreens/UserDetailsScreen';
import UserSchedulesScreen from '../screens/ProfileUser/components/tabScreens/UserSchedulesScreen';
import UserPreferencesScreen from '../screens/ProfileUser/components/tabScreens/UserPreferencesScreen';
import UserWorkFlowsScreen from '../screens/ProfileUser/components/tabScreens/UserWorkFlowsScreen';
import UserPaymentScreen from '../screens/ProfileUser/components/tabScreens/UserPaymentScreen';

// --------------------------------------------------

const DAY_KEY_MAP = [
  ['monday', 'Monday'],
  ['tuesday', 'Tuesday'],
  ['wednesday', 'Wednesday'],
  ['thursday', 'Thursday'],
  ['friday', 'Friday'],
  ['saturday', 'Saturday'],
  ['sunday', 'Sunday'],
];

const ROUTES = [
  { key: 'details', title: 'Details' },
  { key: 'schedule', title: 'Schedule' },
  { key: 'preferences', title: 'Preferences' },
  { key: 'workflows', title: 'Workflows' },
  { key: 'payment', title: 'Payment' },
];

const ICONS = {
  details: PersonsIcon,
  schedule: CalendarIcon,
  preferences: FilterIcon,
  workflows: WorkflowIcon,
  payment: CreditCardIcon,
};

const FOCUSED_ICONS = {
  workflows: WorkflowIconFocused,
};

// --------------------------------------------------

const UserTopTabsTabBar = ({ navigationState, jumpTo, isLargeScreen }) => {
  const translateX = useRef(new Animated.Value(0)).current;
  const [tabWidth, setTabWidth] = useState(0);

  const onLayout = e => {
    const width = e.nativeEvent.layout.width;
    const newTabWidth = width / navigationState.routes.length;
    if (newTabWidth !== tabWidth) {
      setTabWidth(newTabWidth);
    }
  };

  useEffect(() => {
    if (!tabWidth) return;
    Animated.spring(translateX, {
      toValue: navigationState.index * tabWidth,
      useNativeDriver: true,
    }).start();
  }, [navigationState.index, tabWidth]);

  return (
    <View onLayout={onLayout} style={styles.tabBarContainer}>
      {tabWidth > 0 && (
        <Animated.View
          style={[styles.indicator, { width: tabWidth, transform: [{ translateX }] }]}
        />
      )}

      {navigationState.routes.map((route, index) => {
        const focused = navigationState.index === index;
        const Icon = (focused && FOCUSED_ICONS[route.key]) || ICONS[route.key];

        return (
          <Pressable
            key={route.key}
            onPress={() => jumpTo(route.key)}
            style={[styles.tabItem, isLargeScreen && styles.landscapeItem]}
          >
            <View style={{ opacity: focused ? 1 : 0.4 }}>
              <Icon width={22} height={22} />
            </View>
            {focused && (
              <Text style={[styles.tabLabel, { color: Colors.black3 }]}>{route.title}</Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};

// --------------------------------------------------

const UserTopTabsNavigation = ({ navigation }) => {
  const layout = useWindowDimensions();
  const IS_LARGE_SCREEN = layout.width > 500;

  const [index, setIndex] = useState(0);
  const [formValues, setFormValues] = useState({});
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [scheduleLoading, setScheduleLoading] = useState(true);

  useEffect(() => {
    const fetchUserSetting = async () => {
      try {
        const resp = await getUserSettingAsync();
        const data = resp?.data ?? resp;
        const apiSchedule = data?.setting_data?.schedule;
        if (apiSchedule) {
          const schedule = {};
          DAY_KEY_MAP.forEach(([apiKey, dayKey]) => {
            const shifts = apiSchedule[apiKey];
            if (Array.isArray(shifts) && shifts.length) {
              schedule[dayKey] = {
                enabled: true,
                shifts: shifts.map(shift => ({
                  startTime: shift.startTime ?? '',
                  endTime: shift.stopTime ?? '',
                  breakMinutes: shift.breakTime ?? '',
                  note: shift.note ?? '',
                })),
              };
            }
          });
          setFormValues(prev => ({
            ...prev,
            schedule,
            autoClockInEnabled: apiSchedule.autoClockInEnabled ?? prev.autoClockInEnabled,
          }));
        }
      } catch (error) {
        console.log(error, 'UserTopTabsNavigation - usersetting fetch error');
      } finally {
        setScheduleLoading(false);
      }
    };
    fetchUserSetting();

    const fetchUserData = async () => {
      try {
        const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
        const resp = await loginUserDataAsync(userId, sponsorId);
        const data = resp?.data;
        if (data) {
          setFormValues(prev => ({
            ...prev,
            firstName: data.first_name ?? prev.firstName,
            lastName: data.last_name ?? prev.lastName,
            email: data.email ?? prev.email,
            phoneNumber: data.telephone ?? prev.phoneNumber,
            userImage: data.user_image ?? prev.userImage,
          }));
        }
      } catch (error) {
        console.log(error, 'UserTopTabsNavigation - getUserData fetch error');
      } finally {
        setDetailsLoading(false);
      }
    };
    fetchUserData();
  }, []);

  const handleChange = (key, value) => setFormValues(prev => ({ ...prev, [key]: value }));

  const handleScheduleChange = (day, field, value) =>
    setFormValues(prev => ({
      ...prev,
      schedule: {
        ...prev.schedule,
        [day]: {
          ...prev.schedule?.[day],
          [field]: value,
        },
      },
    }));

  const handleSave = () => {
    console.log(formValues, 'UserTopTabsNavigation - save pressed');
  };

  const title = ROUTES[index]?.title;

  const renderScene = ({ route }) => {
    switch (route.key) {
      case 'details':
        return (
          <ScrollView contentContainerStyle={styles.sceneScrollContent} keyboardShouldPersistTaps="handled">
            <UserDetailsScreen
              formValues={formValues}
              onChange={handleChange}
              expanded
              loading={detailsLoading}
            />
          </ScrollView>
        );
      case 'schedule':
        return (
          <ScrollView contentContainerStyle={styles.sceneScrollContent} keyboardShouldPersistTaps="handled">
            <UserSchedulesScreen
              schedule={formValues.schedule ?? {}}
              onChange={handleScheduleChange}
              expanded
              loading={scheduleLoading}
              autoClockInEnabled={formValues.autoClockInEnabled}
              onAutoClockInChange={val => handleChange('autoClockInEnabled', val)}
            />
          </ScrollView>
        );
      case 'preferences':
        return <UserPreferencesScreen />;
      case 'workflows':
        return <UserWorkFlowsScreen />;
      case 'payment':
        return <UserPaymentScreen />;
      default:
        return null;
    }
  };

  return (
    <View style={styles.MainView}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={28} height={28} />
        </Pressable>
        <Text style={styles.headerTitle}>{title}</Text>
        <Pressable
          onPress={handleSave}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.save_button}
          accessible
          accessibilityLabel={dynamic_screen_header_test_ids.save_button}
        >
          <SaveIcon width={24} height={24} />
        </Pressable>
      </View>

      <TabView
        navigationState={{ index, routes: ROUTES }}
        renderScene={renderScene}
        onIndexChange={setIndex}
        initialLayout={{ width: layout.width }}
        lazy
        swipeEnabled
        renderTabBar={props => (
          <View style={styles.tabBarShadowParent}>
            <UserTopTabsTabBar {...props} isLargeScreen={IS_LARGE_SCREEN} />
          </View>
        )}
        style={{ backgroundColor: Colors.white }}
      />
    </View>
  );
};

export default UserTopTabsNavigation;

// --------------------------------------------------

const styles = StyleSheet.create({
  MainView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  backButton: {
    padding: 5,
    marginLeft: 5,
  },
  saveButton: {
    padding: 5,
    marginRight: 5,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  tabBarShadowParent: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 6,
    zIndex: 5,
  },
  tabBarContainer: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
    position: 'relative',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: scale(4),
  },
  landscapeItem: {
    flexDirection: 'row',
    columnGap: scale(2),
  },
  tabLabel: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    marginTop: scale(2),
  },
  indicator: {
    position: 'absolute',
    bottom: 0,
    height: 2,
    backgroundColor: Colors.LibText,
  },
  sceneScrollContent: {
    paddingBottom: 32,
  },
});
