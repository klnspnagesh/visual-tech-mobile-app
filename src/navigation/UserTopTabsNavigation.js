import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  Animated,
  ScrollView,
  useWindowDimensions,
  Alert,
  ActivityIndicator,
  PixelRatio,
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
import DeleteIcon from '../assets/Images/Delete.svg';

import Colors from '../utils/Colors';
import Strings from '../utils/Strings';
import {theme} from '../theme';
import { ScaleLimit, applyLimit, useLimitedIconScale, HEADER_SCALE_LIMIT } from '../theme/ScaleLimit';
import { scale } from '../utils/Responsive';
import { dynamic_screen_header_test_ids, top_tabs_test_ids } from '../utils/AutomationTestId';

import {
  pickThemeColors,
  userColorsFromSettingData,
  userColorsToSettingData,
} from '../theme/themeColors';
import { setUserThemeColors } from '../store/themeColorStore';

import {
  getUserSettingAsync,
  userSettingAnswered,
  getUserSetupAsync,
  saveUserSetupAsync,
  mergeUserSettingAsync,
  getLocalUserAttachmentAsync,
  saveUserSignatureAsync,
  saveUserImageAsync,
  USER_SIGNATURE_PREFIX,
  USER_IMAGE_PREFIX,
} from '../services/UserService';
import { loginUserDataAsync } from '../services/AuthService';
import { useLoginDetailsStore } from '../store/globalStore';
import { EventRegister } from 'react-native-event-listeners';
import { USER_IMAGE_CHANGED } from '../Hooks/useUserProfileImage';

import UserDetailsScreen from '../screens/ProfileUser/components/tabScreens/UserDetailsScreen';
import UserSchedulesScreen from '../screens/ProfileUser/components/tabScreens/UserSchedulesScreen';
import UserComingSoon from '../screens/ProfileUser/components/utils/UserComingSoon';
import UserPaymentScreen from '../screens/ProfileUser/components/tabScreens/UserPaymentScreen';
import CreateWoSaveDiscardModal from '../screens/workorder/workorder/modals/CreateWoSaveDiscardModal';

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

// Preferences, Workflows and Payment are hidden until they're built - add them
// back here to show them (their icons and screens below are kept for that).
const ROUTES = [
  { key: 'details', title: 'Details' },
  { key: 'schedule', title: 'Schedule' },
  // { key: 'preferences', title: 'Preferences' },
  // { key: 'workflows', title: 'Workflows' },
  // { key: 'payment', title: 'Payment' },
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
// Save payloads - same shapes the web's User Profile Settings page sends.

// "09:00" / "9:00 AM" -> "09:00" (usersetting/add expects 24-hour "HH:mm").
const to24HourTime = value => {
  const match = /^(\d{1,2}):(\d{2})\s*([AaPp][Mm])?$/.exec(String(value ?? '').trim());
  if (!match) return value;
  let hours = parseInt(match[1], 10);
  const period = match[3]?.toUpperCase();
  if (period) hours = (hours % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
};

// usersetting/fetch's { monday: [{startTime, stopTime, breakTime, note}], ... }
// -> this screen's { Monday: { enabled, shifts: [{startTime, endTime, breakMinutes, note}] } }
const mapApiSchedule = apiSchedule => {
  const schedule = {};
  DAY_KEY_MAP.forEach(([apiKey, dayKey]) => {
    const shifts = apiSchedule?.[apiKey];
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
  return schedule;
};

const hasShiftData = shift => Object.values(shift ?? {}).some(v => v?.toString().trim());

// Reverse of mapApiSchedule. Like the web, the day checkbox doesn't decide what
// is saved - every day's blocks go out; a day is removed with its trash icon.
// Fully empty blocks are dropped.
const buildSchedulePayload = (schedule, autoClockInEnabled) => {
  const payload = { autoClockInEnabled: !!autoClockInEnabled };
  DAY_KEY_MAP.forEach(([apiKey, dayKey]) => {
    const day = schedule?.[dayKey];
    const blocks = (day?.shifts ?? []).filter(hasShiftData).map(shift => ({
      startTime: to24HourTime(shift.startTime),
      breakTime: shift.breakMinutes ?? '',
      stopTime: to24HourTime(shift.endTime),
      note: shift.note ?? '',
    }));
    if (blocks.length) payload[apiKey] = blocks;
  });
  return payload;
};

// First day (ticked or not - both are saved) with a block missing its start or end time.
const findIncompleteDay = schedule =>
  DAY_KEY_MAP.find(([, dayKey]) =>
    (schedule?.[dayKey]?.shifts ?? []).some(s => hasShiftData(s) && (!s.startTime || !s.endTime)),
  )?.[1];

const pickDetails = values => ({
  firstName: values?.firstName ?? '',
  lastName: values?.lastName ?? '',
  email: values?.email ?? '',
  phoneNumber: values?.phoneNumber ?? '',
});

// user/setup/fetch returns user_image / user_signature as attachment rows with a
// SAS url - same pick order as the web's ensureValidImageSrc.
const attachmentUrl = attachment => {
  if (typeof attachment === 'string') return attachment;
  if (!attachment || attachment.active === false) return '';
  return attachment.attachmentsas || attachment.thumbnail_url || attachment.path_url || '';
};

// A local attachment row's image; bare local paths need file:// for Android's Image.
const localAttachmentUri = row => {
  const uri = row?.original_file_path || row?.file_path || '';
  return !uri || /^(https?:|file:|content:|data:)/.test(uri) ? uri : `file://${uri}`;
};

// A profile attachment to show: a pending offline save (local path_url) beats
// the server's; with no server value (offline) the last synced local row is used.
const pickAttachmentUri = (localRow, serverAttachment) =>
  localRow?.local_file_path
    ? localAttachmentUri(localRow)
    : attachmentUrl(serverAttachment) || localAttachmentUri(localRow);

const flag = value => (value === true || Boolean(+value) ? '1' : '0');

// usersetting/add body - setting_data holds just the sections being saved;
// mergeUserSettingAsync keeps the rest of the stored blob.
const userSettingPayload = settingData => ({
  user_id: Number(useLoginDetailsStore.getState()?.[Strings.USER_ID]) || 0,
  sponsor_id: `${useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? ''}`,
  setting_type: 0,
  description: '',
  setting_data: settingData,
});

// maintenance/user/setup is the admin user-save endpoint and expects the full
// record: everything this screen doesn't edit is sent back exactly as
// user/setup/fetch returned it. Image/signature are not part of this API.
const buildUserSetupPayload = (record, details, sponsorId) => ({
  first_name: details.firstName.trim(),
  last_name: details.lastName.trim(),
  email_id: details.email.trim(),
  active: flag(record?.active),
  telephone: details.phoneNumber?.trim()?.replace(/^\+\d+\s*/, '')?.replace(/\s+/g, ''),
  password: record?.password || '',
  user_id: `${record?.user_id}`,
  teams_id: record?.team?.length > 0 ? record.team.map(t => ({ id: t?.team_id })) : [],
  create_equipment: flag(record?.create_equipment),
  communication_enable: flag(record?.communication_enable),
  create_work_order: flag(record?.create_work_order),
  create_customer: flag(record?.create_customer),
  create_contact: flag(record?.create_contact),
  view_limit: record?.view_limit,
  user_name: record?.user_name || '',
  technician_code: record?.technician_code || '',
  division_id: record?.division_id ? Number(record.division_id) || record.division_id : '',
  description: record?.user_packages?.map(p => p?.description) || [],
  user_packages: record?.user_packages?.map(p => p?.sponsor_package_id) || [],
  pdf_enabled: flag(record?.pdf_enabled),
  permissions: record?.permissions && typeof record.permissions === 'object' ? record.permissions : {},
  role_id: record?.role_id || '',
  sponsor_id: sponsorId || record?.sponsor_id,
});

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
            testID={top_tabs_test_ids.user_profile_top_tab(route.key)}
            accessible={true}
            accessibilityLabel={top_tabs_test_ids.user_profile_top_tab(route.key)}
          >
            <View style={{ opacity: focused ? 1 : 0.4 }}>
              <Icon width={theme.iconSize.px22} height={theme.iconSize.px22} />
            </View>
            {focused && (
              // Tab label is chrome: one line, shrunk to fit its half of the bar.
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
                style={[styles.tabLabel, { color: Colors.black3 }]}
              >
                {route.title}
              </Text>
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
  // Icon scale inside the limited header bar (see HEADER_SCALE_LIMIT) - sizes
  // the spinner that stands in for the save icon, so the bar doesn't jump.
  const barIconScale = applyLimit(useLimitedIconScale(), HEADER_SCALE_LIMIT);
  const savingBox = PixelRatio.roundToNearestPixel(theme.iconSize.base * barIconScale);

  const [index, setIndex] = useState(0);
  const [formValues, setFormValues] = useState({});
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [scheduleLoading, setScheduleLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  // Linked to a technician_code -> name/email/phone are owned by the integration.
  const [detailsLocked, setDetailsLocked] = useState(false);
  // Full user/setup record - the base of the Details save payload.
  const userRecordRef = useRef(null);
  // What each tab last loaded, so Save only posts when that tab actually changed.
  const loadedDetailsRef = useRef(JSON.stringify(pickDetails({})));
  const loadedScheduleRef = useRef(JSON.stringify(buildSchedulePayload({}, false)));
  const loadedColorsRef = useRef(JSON.stringify(pickThemeColors(null)));
  // Signature shown on load - a newly drawn one is a different data: URL.
  const loadedSignatureRef = useRef('');

  // Also re-run after a successful save, so the tab shows what the server has.
  const loadUserSetting = async () => {
    const resp = await getUserSettingAsync();
    const data = resp?.data ?? resp;
    const apiSchedule = data?.setting_data?.schedule;
    const schedule = mapApiSchedule(apiSchedule);
    // On unless a saved schedule says otherwise - same default as the web.
    const autoClockInEnabled =
      typeof apiSchedule?.autoClockInEnabled === 'boolean' ? apiSchedule.autoClockInEnabled : true;
    loadedScheduleRef.current = JSON.stringify(buildSchedulePayload(schedule, autoClockInEnabled));
    // The user's own colours (setting_data.colors) - shown on the Details tab.
    const userColors = userColorsFromSettingData(data?.setting_data);
    loadedColorsRef.current = JSON.stringify(userColors);
    setFormValues(prev => ({ ...prev, schedule, autoClockInEnabled, userColors }));
    // Not on an expired token or error reply: its empty colours would wipe the user's.
    if (userSettingAnswered(resp)) setUserThemeColors(userColors);
  };

  const loadUserDetails = async () => {
    const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
    const [resp, record, localSignature, localImage] = await Promise.all([
      loginUserDataAsync(userId, sponsorId),
      getUserSetupAsync().catch(error => {
        console.log(error, 'UserTopTabsNavigation - user/setup fetch error');
        return null;
      }),
      getLocalUserAttachmentAsync(userId, USER_SIGNATURE_PREFIX),
      getLocalUserAttachmentAsync(userId, USER_IMAGE_PREFIX),
    ]);
    const data = resp?.data;
    userRecordRef.current = record;
    const details = pickDetails({
      firstName: record?.first_name ?? data?.first_name,
      lastName: record?.last_name ?? data?.last_name,
      email: record?.email_id ?? data?.email_id ?? data?.email,
      phoneNumber: record?.telephone ?? data?.telephone,
    });
    loadedDetailsRef.current = JSON.stringify(details);
    const signature = pickAttachmentUri(localSignature, record?.user_signature);
    loadedSignatureRef.current = signature;
    // getUserData's user_image is the older source - only used when there is no attachment.
    const userImage =
      (localImage?.local_file_path && localAttachmentUri(localImage)) ||
      attachmentUrl(record?.user_image) ||
      attachmentUrl(data?.user_image) ||
      localAttachmentUri(localImage);
    setDetailsLocked(Boolean(record?.technician_code ?? data?.technician_code));
    // newUserImage: a picked photo not saved yet - cleared once reloaded.
    setFormValues(prev => ({ ...prev, ...details, signature, userImage, newUserImage: null }));
    // The app header's avatar shows the same image. Only when user/setup answered
    // (so an empty image really means "no photo") or there is one to show: offline
    // with nothing local, an empty value would clear the header/drawer photo for the session.
    // OLD: EventRegister.emit(USER_IMAGE_CHANGED, userImage);
    if (record || userImage) EventRegister.emit(USER_IMAGE_CHANGED, userImage);
  };

  useEffect(() => {
    loadUserSetting()
      .catch(error => console.log(error, 'UserTopTabsNavigation - usersetting fetch error'))
      .finally(() => setScheduleLoading(false));
    loadUserDetails()
      .catch(error => console.log(error, 'UserTopTabsNavigation - getUserData fetch error'))
      .finally(() => setDetailsLoading(false));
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

  // User record first (user/setup), then the signature attachment - same order as
  // the web. Each only goes out when it changed, so a signature-only change
  // skips user/setup and also works offline.
  const saveDetails = async () => {
    const details = pickDetails(formValues);
    const fieldsChanged = JSON.stringify(details) !== loadedDetailsRef.current;
    const signatureChanged =
      !!formValues.signature?.startsWith('data:') && formValues.signature !== loadedSignatureRef.current;
    const imageChanged = !!formValues.newUserImage?.uri;
    const userColors = pickThemeColors(formValues.userColors);
    const colorsChanged = JSON.stringify(userColors) !== loadedColorsRef.current;
    if (!fieldsChanged && !signatureChanged && !imageChanged && !colorsChanged) return;
    if (fieldsChanged) {
      if (!details.firstName.trim() || !details.lastName.trim()) {
        Alert.alert('Details', 'First Name and Last Name are required.');
        return;
      }
      if (!userRecordRef.current) {
        Alert.alert('Details', 'Unable to load your user record. Please try again.');
        return;
      }
      const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      await saveUserSetupAsync(buildUserSetupPayload(userRecordRef.current, details, sponsorId));
    }
    const userId = useLoginDetailsStore.getState()?.[Strings.USER_ID];
    let uploadPending = false;
    if (signatureChanged) {
      const result = await saveUserSignatureAsync({
        userId,
        signatureData: formValues.signature,
        existingAttachmentId: userRecordRef.current?.user_signature?.attachment_id,
      });
      uploadPending = !!result?.isPending;
    }
    if (imageChanged) {
      const result = await saveUserImageAsync({
        userId,
        localUri: formValues.newUserImage.uri,
        existingAttachmentId: userRecordRef.current?.user_image?.attachment_id,
      });
      uploadPending = uploadPending || !!result?.isPending;
    }
    // Colours go to the user setting (setting_data.colors), then re-theme the
    // app at once - same as the web's profile save. Not reloaded from the
    // server: that would also reset unsaved Schedule edits.
    if (colorsChanged) {
      await mergeUserSettingAsync(
        userSettingPayload({ colors: userColorsToSettingData(userColors) }),
        'Unable to save colors',
      );
      loadedColorsRef.current = JSON.stringify(userColors);
      setUserThemeColors(userColors);
    }
    if (fieldsChanged || signatureChanged || imageChanged) await loadUserDetails();
    // Alert.alert(
    //   'Details',
    //   uploadPending ? 'Saved. Your changes will upload when you are back online.' : 'Details saved.',
    // );
    return true;
  };

  const saveSchedule = async () => {
    const schedulePayload = buildSchedulePayload(formValues.schedule, formValues.autoClockInEnabled);
    if (JSON.stringify(schedulePayload) === loadedScheduleRef.current) return;
    const incompleteDay = findIncompleteDay(formValues.schedule);
    if (incompleteDay) {
      Alert.alert('Schedule', `Select a start and end time for every time block on ${incompleteDay}.`);
      return;
    }
    // Merged, not replaced: a plain usersetting/add wiped the user's colours
    // (and the web's table settings) on every schedule save.
    await mergeUserSettingAsync(userSettingPayload({ schedule: schedulePayload }), 'Unable to save schedule');
    await loadUserSetting();
    // Alert.alert('Schedule', 'Schedule saved.');
    return true;
  };

  // Saves only the tab that is currently open.
  const SAVE_HANDLERS = { details: saveDetails, schedule: saveSchedule };

  // Go back once a save has posted. Done from an effect, after the reloaded values
  // have rendered, so the discard guard compares fresh values and only stops the
  // back for edits still unsaved (e.g. on the other tab).
  const [leaveAfterSave, setLeaveAfterSave] = useState(false);
  useEffect(() => {
    if (!leaveAfterSave) return;
    setLeaveAfterSave(false);
    navigation.goBack();
  }, [leaveAfterSave, navigation]);

  const handleSave = async () => {
    const save = SAVE_HANDLERS[ROUTES[index]?.key];
    if (!save || saving) return;
    setSaving(true);
    try {
      // true only when something was posted (not on a validation stop or no change)
      if (await save()) setLeaveAfterSave(true);
    } catch (error) {
      Alert.alert(ROUTES[index]?.title, error?.message || 'Unable to save');
    } finally {
      setSaving(false);
    }
  };

  // Same comparisons saveDetails / saveSchedule make: true when Save on either tab would post something.
  const hasUnsavedChanges = values => {
    const signatureChanged =
      !!values.signature?.startsWith('data:') && values.signature !== loadedSignatureRef.current;
    return (
      JSON.stringify(pickDetails(values)) !== loadedDetailsRef.current ||
      signatureChanged ||
      !!values.newUserImage?.uri ||
      JSON.stringify(pickThemeColors(values.userColors)) !== loadedColorsRef.current ||
      JSON.stringify(buildSchedulePayload(values.schedule, values.autoClockInEnabled)) !==
        loadedScheduleRef.current
    );
  };

  // Leaving with unsaved edits asks first, like the work order screens: the header
  // back arrow, Android back and swipe-back all come through beforeRemove.
  const [discardModalVisible, setDiscardModalVisible] = useState(false);
  const formValuesRef = useRef(formValues);
  formValuesRef.current = formValues;
  const leaveActionRef = useRef(null);
  const allowLeaveRef = useRef(false);

  useEffect(
    () =>
      navigation.addListener('beforeRemove', event => {
        if (allowLeaveRef.current || !hasUnsavedChanges(formValuesRef.current)) return;
        event.preventDefault();
        leaveActionRef.current = event.data.action;
        setDiscardModalVisible(true);
      }),
    [navigation],
  );

  const closeDiscardModal = () => {
    leaveActionRef.current = null;
    setDiscardModalVisible(false);
  };

  const handleDiscardChanges = () => {
    const action = leaveActionRef.current;
    setDiscardModalVisible(false);
    allowLeaveRef.current = true;
    if (action) navigation.dispatch(action);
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
              fieldsLocked={detailsLocked}
              colorsLoading={scheduleLoading}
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
        return <UserComingSoon feature="Preferences" />;
      case 'workflows':
        return <UserComingSoon feature="Workflows" />;
      case 'payment':
        return <UserPaymentScreen />;
      default:
        return null;
    }
  };

  return (
    <View style={styles.MainView}>
      {/* The bar grows with the size settings only up to HEADER_SCALE_LIMIT,
          like the app's other screen headers; the tabs and content below grow fully. */}
      <ScaleLimit text={HEADER_SCALE_LIMIT} icon={HEADER_SCALE_LIMIT}>
        <View style={styles.header}>
          <Pressable
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
            testID={dynamic_screen_header_test_ids.back_button}
            accessible
            accessibilityLabel={dynamic_screen_header_test_ids.back_button}
          >
            <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
          </Pressable>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={styles.headerTitle}
          >
            {title}
          </Text>
          <Pressable
            onPress={handleSave}
            disabled={saving}
            hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
            style={({ pressed }) => [styles.saveButton, pressed && styles.pressed]}
            testID={dynamic_screen_header_test_ids.save_button}
            accessible
            accessibilityLabel={dynamic_screen_header_test_ids.save_button}
          >
            {saving ? (
              <ActivityIndicator
                size="small"
                color={Colors.blue7}
                style={{ width: savingBox, height: savingBox }}
              />
            ) : (
              <SaveIcon width={theme.iconSize.base} height={theme.iconSize.base} />
            )}
          </Pressable>
        </View>
      </ScaleLimit>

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

      {discardModalVisible && (
        <CreateWoSaveDiscardModal
          isVisible={discardModalVisible}
          onClose={closeDiscardModal}
          handleDiscardButton={handleDiscardChanges}
          discardIcon={DeleteIcon}
        />
      )}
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
    flexShrink: 0,
  },
  saveButton: {
    padding: 5,
    marginRight: 5,
    flexShrink: 0,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontSize: theme.fontSize.xl,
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
