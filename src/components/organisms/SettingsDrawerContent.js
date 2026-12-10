import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Pressable,
  ScrollView,
  Switch,
  Platform,
  useWindowDimensions,
} from 'react-native';
import {DrawerContentScrollView, useDrawerStatus} from '@react-navigation/drawer';
import { VERSION } from '@env';
import {
  // ALL_LOGS, - All Logs row moved to the Logs screen's dropdown (THeader)
  LABORTIMESHEET,
  RESET_PASSWORD,
  SURVEY_FORMS,
  TIME_LOG_VIEW_PERMISSION,
  TOP_TABS_NAVIGATION,
  USERSCREEN,
  notesTagsTypes,
} from '../../utils/constants';
import UpdateModal from './UpdateModal';
import LogoutModal from './LogoutModal';
import {
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import {theme, SvgTint, useThemeColors} from '../../theme';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import MessageDialog from '../../technician/profile/modals/MessageDialog';
import TextManagerModal from './TextManagerModal';
import { SubNavigation} from '../../navigation/SubNavigation';
import {useCanOpenSurveyForms} from '../../screens/survey/SurveyFormsScreen';
// OLD: All Logs row moved to the Logs screen's dropdown (THeader).
// import {ALL_LOGS_PERMISSION} from '../../screens/logs/AllLogsScreen';
// import {useRolePermission} from '../../utils/rolePermissions'; - only the All Logs row used it
import SurveyFormsIcon from '../../assets/Images/SurveyForms.svg';
// OLD: import LogsIcon from '../../assets/Images/logs.svg';
// import LogsIcon from '../../screens/logs/LogsIcon';
import {SURVEY_FORMS as SURVEY_FORMS_TEXT} from '../../screens/survey/surveyKioskStrings';
import {useFontSize} from '../FontSizeContext';
import {uploadTransactions} from '../../services/TransactionUploader';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {getTransactions} from '../../services/DbInteractor';
import {localdbAllCustomers} from '../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import LunchIcon from '../../assets/Images/LunchOutline.svg';
import TimeLogIcon from '../../assets/Images/TimeLog.svg';
import { fetchDetails } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import useWorkflowUIStore from '../../screens/workflow/WorkflowStore/stores/WorkflowUIStore';
import { reusable_component_test_ids, settings_modal_test_ids } from '../../utils/AutomationTestId';
import appStorage from '../../store/appStorage';
import { getPassCodePin } from '../../screens/login/pinStore';
import { scale,moderateScale,responsiveFont,isTablet } from '../../utils/Responsive';
import Icon from 'react-native-vector-icons/Ionicons';
import Avatar from '../atoms/Avatar';
import { useUserProfileImage } from '../../Hooks/useUserProfileImage';
// import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { isForceOffline, setForceOffline } from '../../utils/DevOfflineMode';
import Toast from '../../utils/Toast';
import { getUsersActiveWo, getActivityLines, clockInOut } from '../../services/StatusChangeService';
import useIsConnected from '../atoms/useIsConnected';
import { getTechWoRefreshAync } from '../../services/TechnicianService';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { useAuthStore, useGlobalSessionStore, useLoginDetailsStore, useSubscribedPackagesStore } from '../../store/globalStore';
import { useWalkthroughStore } from '../../store/walkthroughStore';
import { WALKTHROUGH_LABELS } from './walkthrough/walkthroughText';
import LaborTotalHoursText from '../../screens/Labors/LaborTotalHoursText';
import { useAiFabStore } from '../../store/AiAssistantStore';
import { useRolePermission } from '../../utils/rolePermissions';
import { renameText } from '../../Hooks/usePageNames';



const SettingsDrawerContent = props => {
  const {navigation} = props;
  const {fontSize, iconSize} = useFontSize();
  const isDrawerOpen = useDrawerStatus() === 'open';
  // useWindowDimensions re-renders on rotation, so the clock card and Total Hours
  // switch between stacked (portrait) and side by side (landscape).
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;
  const headerHalf = isLandscape && styles.headerHalfLandscape;
  // Total Hours bar: the tenant's header colour with its contrast text colour.
  const themeColors = useThemeColors();
  const [textManagerModal, setTextManagerModal] = React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);
  const [messageDialogVisible, setMessageDialogVisible] = React.useState(false);
  const [logoutModal, setLogoutModal] = React.useState(false);
  const [transData, setTransData] = useState([]);
  const [progress, setProgress] = useState(0);
  const [currentMode, setCurrentMode] = useState('production');
  const [forceOffline, setForceOfflineState] = useState(isForceOffline());
  const [thirdPartySyncLoading, setThirdPartySyncLoading] = useState(false);
  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
  const canOpenSurveyForms = useCanOpenSurveyForms();
  // Same key web's Settings > Logs and VTAPI's /activity-log check.
  // const canViewAllLogs = useRolePermission(ALL_LOGS_PERMISSION);
  const aiFabHidden = useAiFabStore(state => state.fabHidden);
  const setAiFabHidden = useAiFabStore(state => state.setFabHidden);
  const workOrderState = WorkOrderUseContext();
  const {handleSyncInProgress, handleSyncComplete} = workOrderState;
  const userDetails = useLoginDetailsStore.getState()?.userDetails;
  const [activeWo, setActiveWo] = useState({});
  const [activeWoLoading, setActiveWoLoading] = useState(false);
  const [clockText, setClockText] = useState('');
  const [activityLines, setActivityLines] = useState([]);
  const [clockActionLoading, setClockActionLoading] = useState(false);
  const [activeWoNavLoading, setActiveWoNavLoading] = useState(false);
  // const [userAvatar, setUserAvatar] = useState(null);
  const isConnected = useIsConnected();
  const canViewAi = useRolePermission('aiAssistant.view');
  // Same key web checks for its profile Time Log section and the WO details icon.
  const canViewTimeLog = useRolePermission(TIME_LOG_VIEW_PERMISSION);

  const showAiToggle = isConnected && !!subscribedPackages?.hasAI && canViewAi;
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;
  // Page Tutorials: the user's own switch for every page tour, saved in their
  // settings and shared with the web (see store/walkthroughStore.js).
  const tutorialsOn = useWalkthroughStore(state => state.enabled);
  const hasDismissedTutorials = useWalkthroughStore(state => state.dismissed.length > 0);
  const setTutorialsOn = useWalkthroughStore(state => state.setEnabled);
  const resetDismissedTutorials = useWalkthroughStore(state => state.resetDismissed);
  const ensureTutorialsLoaded = useWalkthroughStore(state => state.ensureLoaded);
  const setTourDrawerOpen = useWalkthroughStore(state => state.setDrawerOpen);
  const setTourClockShown = useWalkthroughStore(state => state.setDrawerClockShown);

  const getUserFromStorage = async () => {
   const appMode = await appStorage.getItem(Strings.APPMODE) ?? "production";
   setCurrentMode(appMode);
  };

  React.useEffect(() => {
    getUserFromStorage();
  }, []);

  // Nothing writes 'userAvatar' - the photo set in Profile > Details is shown instead.
  // useEffect(() => {
  //   const loadUserAvatar = async () => {
  //     const avatarPath = await getUserFromStorageAsync('userAvatar');
  //     setUserAvatar(avatarPath ? { uri: `file://${avatarPath}` } : null);
  //   };
  //   loadUserAvatar();
  // }, []);
  const userImageUri = useUserProfileImage();
  const [userImageFailed, setUserImageFailed] = useState(false);
  useEffect(() => {
    setUserImageFailed(false);
  }, [userImageUri]);

  const handleLogoutModal = () => {
    setLogoutModal(true);
    // handleOpenLogoutModal();
    // handleUsePasswordLogin();
  };

  const transactionFun = () => {
    handleModal();
    navigation.navigate(Strings.DBTRANSACTION);
  };

    const reportBugFun = () => {
     handleModal();
    navigation.navigate(Strings.REPORTABUG);
  };

  const [isClockedIn, setIsClockedIn] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [toastVisible, setToastVisible] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const timerRef = useRef(null);

  useEffect(() => {
    if (isClockedIn) {
      timerRef.current = setInterval(() => setElapsedSeconds(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isClockedIn]);

  useEffect(() => {
    const clockedIn = clockText === 'Clock Out';
    setIsClockedIn(clockedIn);
    if (clockedIn && activeWo?.clock_In_start_time) {
      const startMs = new Date(activeWo.clock_In_start_time).getTime();
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    } else {
      setElapsedSeconds(0);
    }
  }, [clockText, activeWo?.clock_In_start_time]);

  const showToast = msg => {
    setToastMessage(msg);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2500);
  };

  const formatTime = secs => {
    const m = Math.floor(secs / 60).toString().padStart(2, '0');
    const s = (secs % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const getNameInitials = name => {
    if (!name) return '';
    const nameArray = name.trim().toUpperCase().split(/\s+/);
    if (nameArray.length > 1) {
      return `${nameArray[0][0]}${nameArray[1][0]}`;
    }
    return nameArray[0].substring(0, 2);
  };

  const formatTimeHHMM = isoString => {
    if (!isoString) return '';
    const match = isoString.match(/T(\d{2}):(\d{2})/);
    if (!match) return '';
    const hours = parseInt(match[1], 10);
    const h = hours % 12 || 12;
    const m = match[2];
    const ampm = hours < 12 ? 'AM' : 'PM';
    return `${h}:${m} ${ampm}`;
  };


  const [isDownloading, setIsDownloading] = useState(false);

  const downloadCustomers = async () => {
    setIsDownloading(true);
    setProgress(0);

    await localdbAllCustomers(percent => {
      setProgress(percent);
    });

    setIsDownloading(false);
  };

  const changePasscode = useGlobalSessionStore(state => state.changePasscode);

  const handlePinManager = async () => {
    const storedPassCode = await getPassCodePin();

    if (storedPassCode?.length > 0) {
      handleModal();
      changePasscode();
    }
  };

  const handleSyncOfflineTransactionsButtonClick = () => {
    setTimeout(async () => {
      await uploadTransactions();
      handleSyncComplete();
      const remaining = await getTransactions();
      if (!remaining?.length) {
        handleModal();
      }
    }, 0);
  };

  const handleSyncToThirdParty = async () => {
    setThirdPartySyncLoading(true);
    try {
      const res = await getTechWoRefreshAync();
      if (res?.success) {
        handleModal();
      }
    } catch (error) {
      console.error('Sync to GE failed:', error);
    } finally {
      setThirdPartySyncLoading(false);
    }
  };

  const handleOpenTextManagerModal = () => {
  setTextManagerModal(true);
};

  useEffect(() => {
    getTransData();
    if (isDrawerOpen && isConnected) {
      fetchActiveWo();
      fetchClockText();
    }
  }, [isDrawerOpen, isConnected]);

  useEffect(() => {
    if (isDrawerOpen) ensureTutorialsLoaded();
    setTourDrawerOpen(isDrawerOpen);
  }, [isDrawerOpen, ensureTutorialsLoaded, setTourDrawerOpen]);

  // Unmounting while open (e.g. Log Out from the drawer) never reports the
  // close, which would keep every tour waiting; the clock row is per user.
  useEffect(
    () => () => {
      setTourDrawerOpen(false);
      setTourClockShown(null);
    },
    [setTourDrawerOpen, setTourClockShown],
  );

  const fetchActiveWo = async () => {
    setActiveWoLoading(true);
    try {
      const res = await getUsersActiveWo();
      setActiveWo(res?.data || {});
    } catch (err) {
      console.error('fetchActiveWo error:', err);
      setActiveWo({});
    } finally {
      setActiveWoLoading(false);
    }
  };

  const fetchClockText = async () => {
    try {
      const res = await getActivityLines();
      setClockText(res?.Clock || '');
      // The "Your menu" tour step lists Clock In / Clock Out only when this row shows.
      useWalkthroughStore.getState().setDrawerClockShown(!!res?.Clock);
      setActivityLines(res?.data || []);
    } catch (err) {
      console.error('fetchClockText error:', err);
    }
  };

  const handleClockInOutPress = async () => {
    if (clockActionLoading) return;
    setClockActionLoading(true);
    try {
      await clockInOut(clockText);
      // showToast('Clock Out time has been recorded.');
      await Promise.all([fetchActiveWo(), fetchClockText()]);
    } catch (err) {
      console.error('Clock out error:', err);
      // showToast('Failed to clock out.');
    } finally {
      setClockActionLoading(false);
    }
  };


  const getTransData = async () => {
    const data = await getTransactions();
    setTransData(data);
  };

  const handleLunchIconPress = async () => {
    if (!activeWo?.interface_number) return;
    try {
      const navWoData = await fetchDetails(
        activeWo?.work_order_id,
        activeWo?.customer_id,
        activeWo?.interface_number,
        activeWo?.status || '',
        activeWo?.assignment_id,
        notesTagsTypes.work_order,
      );
      handleModal();
      navigation.navigate(TOP_TABS_NAVIGATION, {
        sono: navWoData?.id,
        interfacenumber: navWoData?.interfacenumber,
        custNo: navWoData?.Customer?.id,
        customerName: navWoData?.Customer?.name,
        customerDesc: navWoData?.Customer?.description || '',
        cookies: '',
        attachment: navWoData?.attachments,
        woObject: navWoData,
        woName: navWoData?.name || '',
        screen: Strings.WORKFLOW,
        assignmentId: navWoData?.assignmentId,
      });
      useWorkflowUIStore.getState().setPendingStatusTrigger('LUNCHCOMPLETE');
    } catch (err) {
      console.error('Error navigating to workflow for lunch:', err);
    }
  };

  const iconSizeValue = theme.iconSize.base;

  const navigateToWo = async () => {
    if (!activeWo?.interface_number || activeWoNavLoading) return;
    setActiveWoNavLoading(true);
    try {
      const navWoData = await fetchDetails(
        activeWo?.work_order_id,
        activeWo?.customer_id,
        activeWo?.interface_number,
        activeWo?.status || '',
        activeWo?.assignment_id,
        activeWo?.reference_type ?? notesTagsTypes.work_order,
      );
      if (!navWoData?.id && !navWoData?.isTaskLunch) {
        showToast(renameText('Work order details are not available offline.'));
        return;
      }
      await addAssignmentWithDetails(navWoData);
      handleModal();
      navigation.navigate(TOP_TABS_NAVIGATION, {
        sono: navWoData?.id,
        interfacenumber: navWoData?.interfacenumber,
        custNo: navWoData?.Customer?.id || activeWo?.customer_id,
        customerName: navWoData?.Customer?.name || '',
        customerDesc: navWoData?.Customer?.description || '',
        cookies: '',
        attachment: navWoData?.attachments,
        woObject: navWoData,
        woName: navWoData?.name || '',
        screen: Strings.DETAILS,
        assignmentId: navWoData?.assignmentId,
        workorderPreferences: useAuthStore.getState().preferences.work_order,
        from_screen: 'SettingsModal',
        isRemoveAssignment: false,
      });
    } catch (err) {
      console.error('Error navigating to active work order:', err);
    } finally {
      setActiveWoNavLoading(false);
    }
  };

  const handleModal = () => {
    navigation.closeDrawer();
  };

  const handleTimeLogPress = () => {
    handleModal();
    navigation.navigate(LABORTIMESHEET, {sono: 0});
  };

  const menuRow = (testID, icon, text, onPress) => (
    <Pressable
      key={testID}
      testID={testID}
      accessible={true}
      accessibilityLabel={testID}
      onPress={onPress}
      style={styles.firstView}>
      <View style={styles.menuRowLeft}>
        {typeof icon === 'string' ? (
          <Icon name={icon} size={theme.iconSize.sm} color={Colors.black3} />
        ) : (
          React.createElement(icon, {
            width: theme.iconSize.sm,
            height: theme.iconSize.sm,
            color: Colors.black3,
          })
        )}
        <CustomText txtStyle={styles.innerTextView(fontSize)} text={text} />
      </View>
    </Pressable>
  );

  // TOTAL HOURS — same look as the LaborTimeSheet total bar. In landscape with an active WO it
  // sits in the card's button row instead of below the card, to save height.
  const totalHoursInCard = isLandscape && !!activeWo?.interface_number;
  const renderTotalHours = extraStyle =>
    activityLines.length > 0 && (
      <View style={[styles.totalHoursBar, extraStyle, {backgroundColor: themeColors.header}]}>
        <Text style={[styles.totalHoursLabel, {color: themeColors.headerText}]}>
          Total Hours:
        </Text>
        <LaborTotalHoursText
          items={activityLines}
          enabled={isDrawerOpen}
          style={[styles.totalHoursValue, {color: themeColors.headerText}]}
        />
      </View>
    );

  return (
    <>
      <View style={styles.drawerRoot}>
        {/* Sticky: header, profile, clock and total hours stay put while the options scroll.
            Scrolls itself only when a large text size makes it taller than the
            room left above the options' minimum (styles.scrollView). */}
        <ScrollView
          style={styles.stickyHeader}
          contentContainerStyle={styles.stickyHeaderContent}
          bounces={false}
          alwaysBounceVertical={false}
          showsVerticalScrollIndicator={false}>
          {/* HEADER */}
          <View style={styles.settingstxtView}>
            <Pressable
              testID={settings_modal_test_ids.settings_modal_user_profile}
              accessible={true}
              accessibilityLabel={settings_modal_test_ids.settings_modal_user_profile}
              style={styles.headerProfileRow}
              onPress={() => {
                handleModal();
                navigation.navigate(USERSCREEN);
              }}
            >
              {userImageUri && !userImageFailed ? (
                // Ring keeps the circle visible when the photo's edges match the drawer.
                <View
                  style={[
                    styles.avatarRing,
                    // Exact half of the photo: boxShadow didn't clamp a 999
                    // radius, so the rim drew square.
                    { borderRadius: theme.iconSize.xxl / 2 },
                  ]}>
                  <Avatar.Image
                    size={theme.iconSize.xxl}
                    source={{ uri: userImageUri }}
                    style={[styles.avatar, styles.avatarClip]}
                    onError={() => setUserImageFailed(true)}
                  />
                </View>
              ) : (
                <Avatar.Text
                  size={theme.iconSize.xxl}
                  label={getNameInitials(
                    `${userDetails?.first_name || ''} ${userDetails?.last_name || ''}`,
                  )}
                  style={styles.avatar}
                  labelStyle={styles.avatarLabel}
                />
              )}
              <CustomText
                txtStyle={styles.headertext(fontSize)}
                text={`Hello ${userDetails?.first_name || ''}`}
              />
            </Pressable>
            <Pressable
             testID={settings_modal_test_ids.settings_modal_close}
             accessible={true}
             accessibilityLabel={settings_modal_test_ids.settings_modal_close}
             hitSlop={styles.hitSlopAvatar}

              onPress={handleModal}
            >
              <CloseIcon width={iconSizeValue} height={iconSizeValue} />
            </Pressable>
          </View>

          {/* PROFILE INFO */}
          {userDetails && Object.keys(userDetails).length > 0 && (
            <View style={styles.profileView}>
              <Text style={styles.profileInfo(fontSize)}>
                {userDetails?.telephone}
              </Text>
              <Text style={styles.profileInfo(fontSize)}>
                {userDetails?.email}
              </Text>
            </View>
          )}
          <View style={isLandscape && styles.clockTotalRowLandscape}>

          {/* ACTIVE WORK ORDER / CLOCK CARD */}
          {activeWo?.interface_number ? (
            <View style={[styles.activeWoCard, headerHalf]}>
              <View style={[styles.activeWoCardTopRow, isLandscape && styles.activeWoCardTopRowInline]}>
                <Pressable
                  testID={settings_modal_test_ids.settings_modal_active_work_order}
                  accessible={true}
                  accessibilityLabel={settings_modal_test_ids.settings_modal_active_work_order}
                  style={styles.activeWorkOrderLabelRow}
                  disabled={activeWoNavLoading}
                  onPress={navigateToWo}
                >
                  <View style={styles.greenDot} />
                  <Text style={styles.innerTextView(fontSize)} numberOfLines={1}>
                    Active
                  </Text>
                  <Text
                    style={[
                      styles.innerWOView(fontSize),
                      // Fixed blue7 vanished on a blue body. tertiaryInk is blue7 on the
                      // default theme and is kept readable on any other body.
                      { color: themeColors.tertiaryInk },
                    ]}
                    numberOfLines={1}
                    ellipsizeMode="tail">
                    {`WO#${activeWo.interface_number}`}
                  </Text>
                </Pressable>
                {isLandscape && activeWo?.clock_In_start_time && (
                  <Text style={[styles.profileInfo(fontSize), styles.clockedInInline]} numberOfLines={1}>
                    Clocked In : {formatTimeHHMM(activeWo.clock_In_start_time)}
                  </Text>
                )}
              </View>

              {!isLandscape && activeWo?.clock_In_start_time && (
                <Text style={styles.profileInfo(fontSize)}>
                  Clocked In : {formatTimeHHMM(activeWo.clock_In_start_time)}
                </Text>
              )}

              {/* {isClockedIn && (
                <Text style={styles.bigTimer}>{formatTime(elapsedSeconds)}</Text>
              )} */}

              <View style={styles.clockActionsRow}>
                {clockText && (
                  <Pressable
                    testID={settings_modal_test_ids.settings_modal_clock_in_out}
                    accessible={true}
                    accessibilityLabel={settings_modal_test_ids.settings_modal_clock_in_out}
                    style={styles.clockInPill}
                    disabled={clockActionLoading}
                    onPress={handleClockInOutPress}
                  >
                    {clockActionLoading ? (
                      <ActivityIndicator size="small" color={Colors.blue7} />
                    ) : (
                      <Icon name="time-outline" size={theme.iconSize.xs} color={Colors.black3} />
                    )}
                    <Text
                      style={styles.clockInPillText(fontSize)}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.5}>
                      {clockText}
                    </Text>
                  </Pressable>
                )}

                {canViewTimeLog && (
                  <Pressable
                    testID={settings_modal_test_ids.settings_modal_time_log_icon}
                    accessible={true}
                    accessibilityLabel={settings_modal_test_ids.settings_modal_time_log_icon}
                    style={styles.squareIconBtn}
                    onPress={handleTimeLogPress}
                  >
                    <SvgTint color={themeColors.bodyText} surface={themeColors.body}>
                      <TimeLogIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
                    </SvgTint>
                  </Pressable>
                )}

                <Pressable
                  testID={settings_modal_test_ids.settings_modal_lunch_icon}
                  accessible={true}
                  accessibilityLabel={settings_modal_test_ids.settings_modal_lunch_icon}
                  style={styles.squareIconBtn}
                  onPress={handleLunchIconPress}
                >
                  <LunchIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
                </Pressable>

                {totalHoursInCard && renderTotalHours(styles.totalHoursInCard)}
              </View>
            </View>
          ) : (
            clockText && (
              <View style={[styles.clockActionsRow, styles.clockActionsRowStandalone, headerHalf]}>
                <Pressable
                  testID={settings_modal_test_ids.settings_modal_clock_in_out}
                  accessible={true}
                  accessibilityLabel={settings_modal_test_ids.settings_modal_clock_in_out}
                  style={styles.clockInPill}
                  disabled={clockActionLoading}
                  onPress={handleClockInOutPress}
                >
                  {clockActionLoading ? (
                    <ActivityIndicator size="small" color={Colors.blue7} />
                  ) : (
                    <Icon name="time-outline" size={theme.iconSize.xs} color={Colors.black3} />
                  )}
                  <Text
                    style={styles.clockInPillText(fontSize)}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}>
                    {clockText}
                  </Text>
                </Pressable>

                {canViewTimeLog && (
                  <Pressable
                    testID={settings_modal_test_ids.settings_modal_time_log_icon}
                    accessible={true}
                    accessibilityLabel={settings_modal_test_ids.settings_modal_time_log_icon}
                    style={styles.squareIconBtn}
                    onPress={handleTimeLogPress}
                  >
                    <SvgTint color={themeColors.bodyText} surface={themeColors.body}>
                      <TimeLogIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
                    </SvgTint>
                  </Pressable>
                )}
              </View>
            )
          )}

          {!totalHoursInCard && renderTotalHours(headerHalf)}
          </View>
        </ScrollView>

      <DrawerContentScrollView
        {...props}
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.modalContainer}>
          {/* OPTIONS */}

          {menuRow(
            settings_modal_test_ids.settings_modal_change_password,
            'person-outline',
            Strings.CHANGEPSWD,
            () => {
              handleModal();
              SubNavigation({
                to: RESET_PASSWORD,
                params: '',
                navigation: navigation,
              });
            },
          )}

          {canViewTimeLog &&
            menuRow(
              settings_modal_test_ids.settings_modal_time_log,
              'time-outline',
              Strings.TIMELOG,
              handleTimeLogPress,
            )}

          {menuRow(
            settings_modal_test_ids.settings_modal_transaction_log,
            'receipt-outline',
            Strings.TRANSACTIONLOG,
            transactionFun,
          )}

          {/* OLD: All Logs row - moved to the Logs screen's dropdown (THeader), above All Tables.
          {canViewAllLogs &&
            menuRow(
              settings_modal_test_ids.settings_modal_all_logs,
              // OLD: 'list-outline'
              LogsIcon,
              Strings.ALLLOGS,
              () => {
                handleModal();
                navigation.navigate(ALL_LOGS);
              },
            )} */}

          {canOpenSurveyForms &&
            menuRow(
              settings_modal_test_ids.settings_modal_survey_forms,
              SurveyFormsIcon,
              SURVEY_FORMS_TEXT.TITLE,
              () => {
                handleModal();
                navigation.navigate(SURVEY_FORMS);
              },
            )}

          {/* Sync */}
          <Pressable
            testID={settings_modal_test_ids.settings_modal_sync_third_party}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_sync_third_party}
            disabled={thirdPartySyncLoading}
            style={styles.firstView}
            onPress={handleSyncToThirdParty}
          >
            <View style={styles.menuRowLeft}>
              <Icon name="sync-outline" size={theme.iconSize.sm} color={Colors.black3} />
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text="3rd Party Sync"
              />
            </View>
            {thirdPartySyncLoading && (
              <ActivityIndicator size="small" color={Colors.blue7} style={styles.syncSpinner} />
            )}
          </Pressable>

          <Pressable
            testID={settings_modal_test_ids.settings_modal_sync_offline}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_sync_offline}
            disabled={workOrderState.transactionProcess}
            style={[styles.firstView, transData.length > 0 && styles.firstViewPending]}
            onPress={() => {
              handleSyncOfflineTransactionsButtonClick();
              handleSyncInProgress();
            }}
          >
            <View style={styles.menuRowLeft}>
              <Icon name="cloud-upload-outline" size={theme.iconSize.sm} color={Colors.black3} />
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={workOrderState.transactionProcess ? 'Sync in Progression' : 'Offline Sync'}
              />
            </View>
            {workOrderState.transactionProcess && (
              <ActivityIndicator size="small" color={Colors.blue7} style={styles.syncSpinner} />
            )}
          </Pressable>

          {menuRow(
            settings_modal_test_ids.settings_modal_report_bug,
            'bug-outline',
            Strings.REPORTABUG,
            reportBugFun,
          )}

          {menuRow(
            settings_modal_test_ids.settings_modal_text_icon_setting,
            'text-outline',
            Strings.TEXT_ICON_SETTING,
            handleOpenTextManagerModal,
          )}

          <View style={styles.firstView}>
            <View style={styles.menuRowLeft}>
              <Icon name="help-circle-outline" size={theme.iconSize.sm} color={Colors.black3} />
              <CustomText txtStyle={styles.innerTextView(fontSize)} text={WALKTHROUGH_LABELS.MENU_TITLE} />
            </View>
            <Switch
              testID={settings_modal_test_ids.settings_modal_page_tutorials_switch}
              accessible={true}
              accessibilityLabel={settings_modal_test_ids.settings_modal_page_tutorials_switch}
              value={tutorialsOn}
              onValueChange={setTutorialsOn}
              trackColor={{ false: Colors.gray4, true: Colors.blue7 }}
              thumbColor={Colors.white}
            />
          </View>

          {tutorialsOn && hasDismissedTutorials && menuRow(
            settings_modal_test_ids.settings_modal_page_tutorials_reset,
            'refresh-outline',
            WALKTHROUGH_LABELS.MENU_RESET,
            () => {
              resetDismissedTutorials();
              showToast(WALKTHROUGH_LABELS.MENU_RESET_DONE);
            },
          )}

          {/* Brings back the AI button after it was dragged onto its X. */}
          {showAiToggle ? (
            <View style={styles.firstView}>
              <View style={styles.menuRowLeft}>
                <Icon name="sparkles-outline" size={theme.iconSize.sm} color={Colors.black3} />
                <CustomText txtStyle={styles.innerTextView(fontSize)} text={Strings.SHOW_AI_BUTTON} />
              </View>
              <Switch
                testID={settings_modal_test_ids.settings_modal_show_ai_button}
                accessible={true}
                accessibilityLabel={settings_modal_test_ids.settings_modal_show_ai_button}
                value={!aiFabHidden}
                onValueChange={show => setAiFabHidden(!show)}
              />
            </View>
          ) : null}

          {menuRow(
            settings_modal_test_ids.settings_modal_pin_manager,
            'keypad-outline',
            Strings.PIN_MANAGER_MODAL,
            handlePinManager,
          )}

          {menuRow(
            reusable_component_test_ids.logout_button,
            'log-out-outline',
            Strings.LOGOUT,
            handleLogoutModal,
          )}

          {/* DEV: Simulate Offline */}
          {__DEV__ && Platform.OS === 'ios' && (
            <View style={[styles.firstView, forceOffline && { backgroundColor: '#fff0f0', borderColor: 'tomato' }]}>
              <CustomText
                txtStyle={[styles.innerTextView(fontSize), forceOffline && { color: 'tomato' }]}
                text={forceOffline ? 'Offline Simulation ON' : 'Simulate Offline'}
              />
              <Switch
                testID={settings_modal_test_ids.settings_modal_simulate_offline_switch}
                accessible={true}
                accessibilityLabel={settings_modal_test_ids.settings_modal_simulate_offline_switch}
                value={forceOffline}
                onValueChange={value => {
                  setForceOffline(value);
                  setForceOfflineState(value);
                }}
                trackColor={{ false: '#ccc', true: 'tomato' }}
              />
            </View>
          )}

        </View>
      </DrawerContentScrollView>

      <View style={styles.versionView}>
        <Text style={styles.profileInfo(fontSize)}>
          V{VERSION}{currentMode !== 'production' && ` - ${currentMode}`}
        </Text>
      </View>
      </View>

      <Toast visible={toastVisible} message={toastMessage} />

      {/* MODALS */}
      <TextManagerModal
        handlePswdModal={() => setTextManagerModal(false)}
        handleModal={textManagerModal}
        navigation={navigation}
      />
      <UpdateModal
        handleUpdateModal={() => setupdateModalVisible(false)}
        handleModal={updateModalVisible}
        navigation={navigation}
      />
      <MessageDialog
        isVisible={messageDialogVisible}
        onClose={() => setMessageDialogVisible(false)}
        navigation={navigation}
      />
      {logoutModal && (
        <LogoutModal
          navigation={navigation}
          handlePswdModal={() => setLogoutModal(false)}
          handleSettingsModal={handleModal}
          visible={logoutModal}
          isclockedIn={clockText === 'Clock Out'}
        />
      )}
    </>
  );
};

export default SettingsDrawerContent;
const styles = StyleSheet.create({
  totalHoursBar: {
    justifyContent: 'center',
    flexDirection: 'row',
    // The value drops under the label when both no longer fit the drawer.
    flexWrap: 'wrap',
    rowGap: 2,
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    marginBottom: moderateScale(8),
    backgroundColor: Colors.blue7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ccc',
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 5,
  },
  totalHoursLabel: {
    fontSize: theme.fontSize.px17,
    letterSpacing: 0.5,
    fontWeight: '600',
    color: 'white',
  },
  totalHoursValue: {
    fontSize: theme.fontSize.base,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalContainer: {
    backgroundColor: Colors.white,
    marginTop: 0,
    paddingTop: 0,
    paddingHorizontal: moderateScale(4),
    paddingBottom: moderateScale(14),
  },

  drawerRoot: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollView: {
    flex: 1,
    // Keeps the options reachable when large text makes the sticky block tall
    // (landscape); the sticky block shrinks and scrolls instead.
    minHeight: '25%',
  },
  // Sized to its content (flexGrow 0), shrinking only below the options' minimum.
  stickyHeader: {
    backgroundColor: Colors.white,
    flexGrow: 0,
    flexShrink: 1,
  },
  // Horizontal padding = DrawerContentScrollView's 12 start/end + modalContainer's own,
  // so the sticky block lines up with the scrolling options below it.
  stickyHeaderContent: {
    paddingTop: moderateScale(8),
    paddingHorizontal: 12 + moderateScale(4),
  },
  clockTotalRowLandscape: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: moderateScale(10),
  },
  // Each side takes half the row; same bottom margin on both so the stretched heights match.
  headerHalfLandscape: {
    flex: 1,
    width: 'auto',
    marginBottom: moderateScale(10),
    // centres a wrapped Total Hours label/value vertically when the tile is stretched
    alignContent: 'center',
  },
  activeWoCardTopRowInline: {
    justifyContent: 'flex-start',
  },
  clockedInInline: {
    marginTop: 0,
    marginLeft: moderateScale(12),
    flexShrink: 1,
  },
  // Total Hours inside the active WO card (landscape): same height and corners as the
  // Clock Out / icon buttons beside it, and wider than Clock Out so label + time fit on one line.
  totalHoursInCard: {
    flex: 1.6,
    alignSelf: 'stretch',
    alignContent: 'center',
    paddingVertical: 0,
    paddingHorizontal: moderateScale(10),
    marginBottom: 0,
    borderRadius: moderateScale(6),
    elevation: 0,
    shadowOpacity: 0,
  },
  // DrawerContentScrollView pads its content by 12 + the safe-area inset on the
  // drawer side. App.tsx's SafeAreaView already clears the notch, so in iPhone
  // landscape that inset was applied twice and the options sat right of the
  // header. Plain 12 keeps them lined up with stickyHeader (12 + modalContainer's).
  scrollContent: {
    flexGrow: 1,
    paddingTop: 0,
    paddingBottom: moderateScale(10),
    paddingStart: 12,
    paddingEnd: 12,
  },
  headertext: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
  }),
  settingstxtView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  profileView: {
    marginBottom: moderateScale(8),
  },

  profileInfo: fontSize => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: '#585A5B',
    marginTop: moderateScale(2),
  }),

  firstView: {
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: scale(6),
    paddingVertical: scale(10),
    borderBottomWidth: 1,
    borderBottomColor: '#E0E0E0',
  },
  innerTextView: fontSize => ({
    letterSpacing: theme.letterSpacing.wide,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
  }),
    innerWOView: fontSize => ({
    // Gives way (ellipsized) instead of running out of the card.
    flexShrink: 1,
    letterSpacing: theme.letterSpacing.wide,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7,
    textDecorationLine:'underline'
  }),
  versionView: {
    alignItems: 'flex-end',
    paddingTop: moderateScale(6),
    paddingBottom: moderateScale(10),
    paddingHorizontal: moderateScale(8),
  },
  hitSlopAvatar: {
    top: scale(20),
    bottom: scale(20),
    left: scale(20),
    right: scale(20),
  },
  headerProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(10),
    flexShrink: 1,
  },
  avatar: {
    backgroundColor: Colors.gray4,
  },
  avatarLabel: {
    color: Colors.black3,
  },
  // Clips the photo to the circle - Android doesn't always round the Image itself.
  avatarClip: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  // OLD: thin white rim + grey hairline with a drop shadow.
  // avatarRing: {
  //   borderRadius: 999,
  //   borderWidth: StyleSheet.hairlineWidth,
  //   borderColor: Colors.gray4,
  //   padding: 1,
  //   backgroundColor: Colors.white,
  //   elevation: 10,
  //   shadowColor: Colors.black,
  //   shadowOffset: { width: 0, height: 4 },
  //   shadowOpacity: 0.35,
  //   shadowRadius: 5,
  // },
  avatarRing: {
    // 999: stays a circle at any icon-size setting.
    borderRadius: 999,
    // OLD: outer neumorphic shadow.
    // boxShadow: '-3px -3px 6px rgba(255, 255, 255, 0.22), 4px 5px 9px rgba(0, 0, 0, 0.5)',
    // OLD: raised-button rim (read as a border).
    // padding: 3,
    // boxShadow: 'inset 3px 3px 3px rgba(255, 255, 255, 0.55), inset -3px -3px 4px rgba(0, 0, 0, 0.5)',
  },
  // OLD: bevel overlay on the photo (cut its edge).
  // avatarBevel: {
  //   ...StyleSheet.absoluteFillObject,
  //   borderRadius: 999,
  //   boxShadow: 'inset 3px 3px 3px rgba(255, 255, 255, 0.55), inset -3px -3px 4px rgba(0, 0, 0, 0.5)',
  // },
  activeWoCard: {
    width: '100%',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(10),
    padding: moderateScale(10),
    marginBottom: moderateScale(10),
    backgroundColor: Colors.white,
  },
  activeWoCardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  activeWorkOrderLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(6),
    flexShrink: 1,
  },
  activeWorkOrderRow: {
    alignSelf: 'flex-start',
    marginTop: moderateScale(2),
  },
  clockActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(8),
    marginTop: moderateScale(8),
  },
  // matches activeWoCard's marginBottom so Total Hours gets the same gap with or without an active WO
  clockActionsRowStandalone: {
    marginBottom: moderateScale(10),
  },
  clockInPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: moderateScale(6),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(6),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(10),
    backgroundColor: Colors.white,
  },
  clockInPillStandalone: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: moderateScale(6),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(6),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(10),
    backgroundColor: Colors.white,
    marginBottom: moderateScale(10),
  },
  squareIconBtn: {
    width: moderateScale(40),
    height: moderateScale(40),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(6),
    backgroundColor: Colors.white,
  },
  clockInPillText: (fontSize) => ({
    flexShrink: 1,
    fontSize: theme.fontSize.px13,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
  }),
  clockInPillTimeText: (fontSize) => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: '#585A5B',
  }),
  bigTimer: {
    fontSize: theme.fontSize.display,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    textAlign: 'center',
    marginVertical: moderateScale(6),
  },
  greenDot: {
    width: moderateScale(8),
    height: moderateScale(8),
    borderRadius: moderateScale(4),
    backgroundColor: '#22C55E',
  },
  // Shrinks so a long label wraps inside the drawer instead of running past it.
  menuRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(10),
    flexShrink: 1,
  },
  firstViewPending: {
    backgroundColor: '#fff0f0',
  },
  syncSpinner: {
    marginLeft: moderateScale(6),
  },
});
