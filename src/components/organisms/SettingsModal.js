import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Text,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Pressable,
  Switch,
  Platform,
} from 'react-native';
import { VERSION } from '@env';
import {
  ENTERPASSCODE,
  LABORTIMESHEET,
  RESET_PASSWORD,
  TOP_TABS_NAVIGATION,
  USERSCREEN,
  notesTagsTypes,
  settingsTechName,
  Varaitions,
} from '../../utils/constants';
import UpdateModal from './UpdateModal';
import LogoutModal from './LogoutModal';
import {theme} from '../../theme';
import {
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import MessageDialog from '../../technician/profile/modals/MessageDialog';
import TextManagerModal from './TextManagerModal';
import { SubNavigation} from '../../navigation/SubNavigation';
import {UseAppContext} from '../../screens/AppContextLogin/LoginAppContext';
import {HandleModeChange} from '../../utils/OrientationChange';
import {useFontSize} from '../FontSizeContext';
import {uploadTransactions} from '../../services/TransactionUploader';
import {WorkOrderUseContext} from '../../screens/workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {getTransactions} from '../../services/DbInteractor';
import {localdbAllCustomers} from '../../sqlDatabase/LocalDbComponents/DbAllCustomers';
// import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import ModalHeader from '../molecules/ModalHeader';
import LunchIcon from '../../assets/Images/LunchOutline.svg';
import { fetchDetails } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import useWorkflowUIStore from '../../screens/workflow/WorkflowStore/stores/WorkflowUIStore';
import { CommonActions, useNavigation } from '@react-navigation/native';
import { reusable_component_test_ids, settings_modal_test_ids } from '../../utils/AutomationTestId';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getPassCodePin } from '../../screens/login/pinStore';
import { scale,moderateScale,responsiveFont,isTablet } from '../../utils/Responsive';
import Icon from 'react-native-vector-icons/Ionicons';
import { isForceOffline, setForceOffline } from '../../utils/DevOfflineMode';
import Toast from '../../utils/Toast';
import { getUsersActiveWo, getActivityLines, clockInOut } from '../../services/StatusChangeService';
import useIsConnected from '../atoms/useIsConnected';
import { getTechWoRefreshAync } from '../../services/TechnicianService';
import { ProcessTechDataApi, getTechDataApi, processWoAttachmentApi } from '../../services/WorkOrderService';
import { useWorkOrderListStore } from '../../screens/workorder/Store/WorkOrderListStore';
import { useAuthStore } from '../../store/globalStore';
import { useTimesheetClockInStore } from '../../store/TimesheetClockInStore';
import LaborTotalHoursText from '../../screens/Labors/LaborTotalHoursText';

import { useGlobalSessionStore, useLoginDetailsStore } from '../../store/globalStore';

const SettingsModal = ({ModalVisible, handleModal, navigation}) => {
  const {fontSize} = useFontSize();
  const naviga = useNavigation()
  const [textManagerModal, setTextManagerModal] = React.useState(false);
  const [updateModalVisible, setupdateModalVisible] = React.useState(false);
  const [messageDialogVisible, setMessageDialogVisible] = React.useState(false);
  const [logoutModal, setLogoutModal] = React.useState(false);
  const [transData, setTransData] = useState([]);
  const [currentMode, setCurrentMode] = useState('production');
  const [forceOffline, setForceOfflineState] = useState(isForceOffline());
  const workOrderState = WorkOrderUseContext();
  const {handleSyncInProgress, handleSyncComplete} = workOrderState;
  const [activeWo, setActiveWo] = useState({});
  const [activeWoLoading, setActiveWoLoading] = useState(false);
  const [clockText, setClockText] = useState('');
  const [activityLines, setActivityLines] = useState([]);
  const clockActionLoading = useTimesheetClockInStore(s => s.clockActionInProgress);
  const setClockActionLoading = useTimesheetClockInStore(s => s.setClockActionInProgress);
  const [activeWoNavLoading, setActiveWoNavLoading] = useState(false);
  const isConnected = useIsConnected();
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;

   const userDetails = useLoginDetailsStore.getState()?.userDetails
   const changePasscode = useGlobalSessionStore((state)=>state.changePasscode)
  const orientation = HandleModeChange();

  const getUserFromStorage = async () => {
   const appMode = await AsyncStorage.getItem(Strings.APPMODE) ?? "production";
   setCurrentMode(appMode);
  };

  React.useEffect(() => {
    getUserFromStorage();
  }, []);

  const handleLogoutModal = () => {
    setLogoutModal(true);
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

  const handleClockIn = () => {
    setElapsedSeconds(0);
    setIsClockedIn(true);
    showToast('Clock started');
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
    }, 0);
  };

  const handleSyncToThirdParty = async () => {
    try {
     await getTechWoRefreshAync();
    } catch (error) {
      console.error('Sync to GE failed:', error);
    }
  };

  const handleOpenTextManagerModal = () => {
  setTextManagerModal(true);
};

  useEffect(() => {
    getTransData();
    if (ModalVisible && isConnected) {
      fetchActiveWo();
      fetchClockText();
    }
  }, [ModalVisible, isConnected]);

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
      showToast(clockText === 'Clock In' ? 'Clock in time has been recorded.' : 'Clock out time has been recorded.');
      await Promise.all([fetchActiveWo(), fetchClockText()]);
    } catch (err) {
      console.error('Clock out error:', err);
      showToast(clockText === 'Clock In' ? 'Failed to clock in.' : 'Failed to clock out.');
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
      await addAssignmentWithDetails(navWoData);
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
        workorderPreferences: useAuthStore.getState().preferences.work_order,
        from_screen: 'SettingsModal',
        isRemoveAssignment: false,
      });
      useWorkflowUIStore.getState().setPendingStatusTrigger('LUNCHCOMPLETE');
    } catch (err) {
      console.error('Error navigating to workflow for lunch:', err);
    }
  };

  // const iconSizeValue = 24;

  const navigateToWo = async () => {
    if (!activeWo?.interface_number || activeWoNavLoading) return;
    setActiveWoNavLoading(true);
    try {
      let navWoData = await fetchDetails(
        activeWo?.work_order_id,
        activeWo?.customer_id,
        activeWo?.interface_number,
        activeWo?.status || '',
        activeWo?.assignment_id,
        activeWo?.reference_type ?? notesTagsTypes.work_order,
      );

      if (!navWoData?.id && !navWoData?.isTaskLunch && isConnected) {
        // Not synced locally yet (e.g. just assigned/clocked into) - pull it
        // from the server before giving up, same pattern GlobalSearch uses
        // for online-only results.
        const techId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
        const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
        try {
          await ProcessTechDataApi({
            TechCode: techId,
            TechDate: 'Today',
            SponsorId: sponsorId,
            WorkOrderNo: activeWo?.interface_number,
            rowid: activeWo?.assignment_id,
            Operation: '2',
          });
          await getTechDataApi(activeWo?.interface_number, techId, new Date().toISOString());
          await processWoAttachmentApi(activeWo?.interface_number).catch(error =>
            console.error('[SettingsModal] processWoAttachmentApi error:', error),
          );
          navWoData = await fetchDetails(
            activeWo?.work_order_id,
            activeWo?.customer_id,
            activeWo?.interface_number,
            activeWo?.status || '',
            activeWo?.assignment_id,
            activeWo?.reference_type ?? notesTagsTypes.work_order,
          );
        } catch (hydrateError) {
          console.error('[SettingsModal] Failed to hydrate active work order from server:', hydrateError);
        }
      }

      if (!navWoData?.id && !navWoData?.isTaskLunch) {
        showToast('Unable to load work order details. Please try again.');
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

  return (
    <>
<Modal
  animationType={Strings.FADE}
  supportedOrientations={['portrait', 'landscape']}
  transparent={true}
  visible={ModalVisible}
  onRequestClose={handleModal}
  onDismiss={handleModal}
>
  <TouchableWithoutFeedback>
    <View style={styles.modalOverlay}>
      <View
        style={[
          styles.modalContainer,
          orientation === Varaitions.LANDSCAPE
            ? styles.modalContainerLandscape
            : styles.modalContainerPortrait,
        ]}
      >
          {/* HEADER */}
          <ModalHeader
            title={settingsTechName(
              `${userDetails?.first_name} ${userDetails?.last_name?.trim()}`,
            )}
            onClose={handleModal}
            closeTestID={settings_modal_test_ids.settings_modal_close}
            inset={moderateScale(14)}
            radius={moderateScale(12)}
          />
          {/* <View style={styles.settingstxtView}> */}
          {/*   <CustomText */}
          {/*     txtStyle={styles.headertext(fontSize)} */}
          {/*     text={settingsTechName( */}
          {/*       `${userDetails?.first_name} ${userDetails?.last_name?.trim()}`, */}
          {/*     )} */}
          {/*   /> */}
          {/*   <Pressable */}
          {/*    testID={settings_modal_test_ids.settings_modal_close} */}
          {/*    accessible={true} */}
          {/*    accessibilityLabel={settings_modal_test_ids.settings_modal_close} */}
          {/*    hitSlop={styles.hitSlopAvatar} */}
          {/*  */}
          {/*     onPress={handleModal} */}
          {/*   > */}
          {/*     <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
          {/*   </Pressable> */}
          {/* </View> */}

          {/* Everything under the title row scrolls: at a large text size the
              profile and clock block alone can fill the modal, which left the
              options below it (Adjust Icon/Text, Logout) out of reach. */}
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}
            alwaysBounceVertical={false}
          >
          {/* PROFILE INFO */}
          {userDetails && Object.keys(userDetails).length > 0 && (
            <View style={styles.profileView}>
              <Text style={styles.profileInfo(fontSize)}>
                Phone Number: {userDetails?.telephone}
              </Text>
              <Text style={styles.profileInfo(fontSize)}>
                Email: {userDetails?.email}
              </Text>
            </View>
          )}
          {/* TIME LOG & CLOCK IN */}
          <View style={styles.timeLogRow}>
            {activeWo?.interface_number && (
                <Pressable
                  testID={settings_modal_test_ids.settings_modal_active_work_order}
                  accessible={true}
                  accessibilityLabel={settings_modal_test_ids.settings_modal_active_work_order}
                  style={styles.activeWorkOrderRow}
                  disabled={activeWoNavLoading}
                  onPress={navigateToWo}
                >
                  <View style={{ flexDirection: 'column' }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: moderateScale(6) }}>
                      <View style={styles.greenDot} />
                      <CustomText
                        txtStyle={styles.innerTextView(fontSize)}
                        text={Strings.ACTIVEWORKORDER}
                      />
                    </View>
                    <CustomText
                      txtStyle={styles.innerWOView(fontSize)}
                      text={`WO-${activeWo.interface_number}`}
                    />
                  </View>
                </Pressable>
              )}

                
                {clockText && (
                  <Pressable
                    testID={settings_modal_test_ids.settings_modal_clock_in_out}
                    accessible={true}
                    accessibilityLabel={settings_modal_test_ids.settings_modal_clock_in_out}
                    style={styles.clockInPill}
                    disabled={clockActionLoading}
                    onPress={handleClockInOutPress}
                  >
                    <View style={styles.clockInPillTopRow}>
                      <Text style={styles.clockInPillText(fontSize)}>{clockText}</Text>
                      {clockActionLoading ? (
                        <ActivityIndicator size="small" color={Colors.blue7} />
                      ) : (
                        <Icon name="time-outline" size={moderateScale(14)} color={Colors.black3} />
                      )}
                    </View>
                    {clockText === 'Clock Out' && activeWo?.clock_In_start_time && (
                      <Text style={styles.clockInPillTimeText(fontSize)}>
                        {formatTimeHHMM(activeWo?.clock_In_start_time)}
                      </Text>
                    )}
                  </Pressable>
                )}
                

               {activeWo?.interface_number && (
              <Pressable
                testID={settings_modal_test_ids.settings_modal_lunch_icon}
                accessible={true}
                accessibilityLabel={settings_modal_test_ids.settings_modal_lunch_icon}
                style={styles.lunchIcon}
                onPress={handleLunchIconPress}
              >
                <LunchIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </Pressable>
               )}

            {/* <Pressable
              style={styles.timeLogBtn}
              onPress={() => {
                handleModal();
                navigation.navigate(LABORTIMESHEET,{
                  sono: 0
                });
              }}
              >
              <CustomText
                txtStyle={styles.timeLogBtnText(fontSize)}
                text="Time Log"
              />
            </Pressable> */}
            {/* {isClockedIn ? (
              <>
                <Pressable style={styles.timeLogBtn} onPress={handleClockOut}>
                  <CustomText
                    txtStyle={styles.timeLogBtnText(fontSize)}
                    text="Clock Out"
                  />
                  <Icon name="time-outline" size={moderateScale(16)} color={Colors.black3} />
                  <CustomText
                    txtStyle={styles.timeLogBtnText(fontSize)}
                    text={formatTime(elapsedSeconds)}
                  />
                </Pressable>
                <Pressable
                  style={styles.timeLogBtn}
                  onPress={() => {
                    handleModal();
                    navigation.navigate(LABORTIMESHEET);
                  }}>
                  <Icon name="calendar-outline" size={moderateScale(16)} color={Colors.black3} />
                </Pressable>
              </>
            ) : (
              <Pressable style={styles.timeLogBtn} onPress={handleClockIn}>
                <CustomText
                  txtStyle={styles.timeLogBtnText(fontSize)}
                  text="Clock In"
                />
                <Icon name="time-outline" size={moderateScale(16)} color={Colors.black3} />
              </Pressable>
            )} */}
          </View>

          {/* TOTAL HOURS — same look as the LaborTimeSheet total bar */}
          {activityLines.length > 0 && (
            <View style={styles.totalHoursBar}>
              <Text style={styles.totalHoursLabel}>Total Hours:</Text>
              <LaborTotalHoursText
                items={activityLines}
                enabled={ModalVisible}
                style={styles.totalHoursValue}
              />
            </View>
          )}

          {/* OPTIONS */}

          
               <Pressable
            testID={settings_modal_test_ids.settings_modal_user_profile}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_user_profile}
            onPress={() => {
              handleModal();
              navigation.navigate(USERSCREEN);
            }}
          >
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.PROFILE}
              />
            </View>
          </Pressable>
          
          <Pressable
            testID={settings_modal_test_ids.settings_modal_change_password}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_change_password}
            onPress={() => {
              handleModal();
              SubNavigation({
                to: RESET_PASSWORD,
                params: '',
                navigation: navigation,
              });
            }}
          >
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.CHANGEPSWD}
              />
            </View>
          </Pressable>

           <Pressable
              testID={settings_modal_test_ids.settings_modal_time_log}
              accessible={true}
              accessibilityLabel={settings_modal_test_ids.settings_modal_time_log}
              onPress={() => {
                handleModal();
                navigation.navigate(LABORTIMESHEET,{
                  sono: 0
                });
              }}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.TIMELOG}
              />
            </View>
          </Pressable>

          <Pressable
            testID={settings_modal_test_ids.settings_modal_transaction_log}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_transaction_log}
            onPress={transactionFun}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.TRANSACTIONLOG}
              />
            </View>
          </Pressable>

          <Pressable
            testID={settings_modal_test_ids.settings_modal_report_bug}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_report_bug}
            onPress={reportBugFun}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.REPORTABUG}
              />
            </View>
          </Pressable>

          <Pressable
          testID={settings_modal_test_ids.settings_modal_text_icon_setting}
          accessible={true}
          accessibilityLabel={settings_modal_test_ids.settings_modal_text_icon_setting}
          onPress={handleOpenTextManagerModal}
          >
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.TEXT_ICON_SETTING}
              />
            </View>
          </Pressable>

          <Pressable
            testID={settings_modal_test_ids.settings_modal_pin_manager}
            accessible={true}
            accessibilityLabel={settings_modal_test_ids.settings_modal_pin_manager}
            onPress={handlePinManager}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.PIN_MANAGER_MODAL}
              />
            </View>
          </Pressable>

          {/* Sync Offline */}
          <View style={styles.syncRow}>
            {workOrderState.transactionProcess === false ? (
              <Pressable
                testID={settings_modal_test_ids.settings_modal_sync_offline}
                accessible={true}
                accessibilityLabel={settings_modal_test_ids.settings_modal_sync_offline}
                style={styles.syncBtn(transData.length > 0 ? '#ffcccb' : '#ffffff', 1.2)}
                onPress={() => {
                  handleSyncOfflineTransactionsButtonClick();
                  handleSyncInProgress();
                }}
              >
                <CustomText
                  txtStyle={styles.innerTextView(fontSize)}
                  numberOfLines={1}
                  text="Sync Offline"
                />
              </Pressable>
            ) : (
              <Pressable disabled style={styles.syncBtn('#ffffff', 1.2)}>
                <CustomText
                  txtStyle={styles.innerTextView(fontSize)}
                  numberOfLines={1}
                  text="Sync in Progression"
                />
                <ActivityIndicator size="small" color={Colors.blue7} style={{marginLeft: 6}} />
              </Pressable>
            )}
            <Pressable
              testID={settings_modal_test_ids.settings_modal_sync_third_party}
              accessible={true}
              accessibilityLabel={settings_modal_test_ids.settings_modal_sync_third_party}
              style={styles.syncBtn('#ffffff', 0.8)}
              onPress={handleSyncToThirdParty}
            >
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                numberOfLines={1}
                text="Sync 3rd Party"
              />
            </Pressable>
          </View>

          <Pressable
            testID={reusable_component_test_ids.logout_button}
            accessible={true}
            accessibilityLabel={reusable_component_test_ids.logout_button}
            onPress={handleLogoutModal}>
            <View style={styles.firstView}>
              <CustomText
                txtStyle={styles.innerTextView(fontSize)}
                text={Strings.LOGOUT}
              />
            </View>
          </Pressable>

          {/* DEV: Simulate Offline */}
          {__DEV__ && Platform.OS === 'ios' && (
            <View style={[styles.firstView, forceOffline && { backgroundColor: '#fff0f0', borderColor: 'tomato' }]}>
              <CustomText
                txtStyle={[styles.innerTextView(fontSize), forceOffline && { color: 'tomato' }]}
                text={forceOffline ? 'Offline Simulation ON' : 'Simulate Offline'}
              />
              <Switch
                value={forceOffline}
                onValueChange={value => {
                  setForceOffline(value);
                  setForceOfflineState(value);
                }}
                trackColor={{ false: '#ccc', true: 'tomato' }}
              />
            </View>
          )}

          {/* VERSION */}
                <View style={styles.versionView}>
                  <Text style={styles.profileInfo(fontSize)}>
                    V{VERSION}{currentMode !== 'production' && ` - ${currentMode}`}
                  </Text>
                </View>
        </ScrollView>
      </View>
    </View>
  </TouchableWithoutFeedback>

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
</Modal>
    </>
  );
};

export default SettingsModal;
const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
    alignItems: 'center',
    // padding: scale(6),
  },
  modalContainer: {
    backgroundColor: Colors.white,
    borderRadius: moderateScale(12),
    padding: moderateScale(14),
    width: isTablet() ? '70%' : '90%',
    maxHeight: isTablet() ? '80%' : '85%',
  },
  modalContainerPortrait: {},
  modalContainerLandscape: {
    width:'55%',
  },

  scrollContent: {
    flexGrow: 1,
    paddingBottom: moderateScale(10),
  },
  headertext: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
  }),
  settingstxtView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the modalContainer padding so the red bar runs edge to edge.
    marginTop: -moderateScale(14),
    marginHorizontal: -moderateScale(14),
    marginBottom: moderateScale(8),
    paddingHorizontal: moderateScale(12),
    paddingVertical: moderateScale(8),
    borderTopLeftRadius: moderateScale(12),
    borderTopRightRadius: moderateScale(12),
  },

  profileView: {
    marginBottom: moderateScale(8),
  },

  profileInfo: fontSize => ({
    fontSize:theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: '#585A5B',
    marginTop: moderateScale(2),
  }),

  firstView: {
    marginTop: moderateScale(4),
    alignItems: alignProps.ITEMSCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: scale(6),
    padding:scale(6),
    // height: scale(30),
    borderRadius: moderateScale(6),
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  innerTextView: fontSize => ({
    letterSpacing: theme.letterSpacing.wide,
  fontSize:theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
  }),
    innerWOView: fontSize => ({
    letterSpacing: theme.letterSpacing.wide,
  fontSize:theme.fontSize.md,
  marginLeft:20,
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7,
    textDecorationLine:'underline'
  }),
  versionView: {
    alignItems: 'flex-end',
    marginTop: moderateScale(10),
    marginRight: moderateScale(6),
  },
  hitSlopAvatar: {
    top: scale(20),
    bottom: scale(20),
    left: scale(20),
    right: scale(20),
  },
  timeLogRow: {
    flexDirection: 'row',
    // The clock pill drops to the next line rather than squeezing the
    // active work order number when the text is large.
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: moderateScale(8),
    marginBottom: moderateScale(8),
    width: '100%',
  },
  timeLogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: scale(12),
    padding: scale(6),
    borderRadius: moderateScale(6),
    borderWidth: 1,
    borderColor: '#CCCCCC',
    gap: moderateScale(4),
  },
  timeLogBtnText: fontSize => ({
    letterSpacing: theme.letterSpacing.wide,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
  }),
  activeWorkOrderRow: {
    flexGrow: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clockInPill: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(6),
    paddingHorizontal: moderateScale(8),
    paddingVertical: moderateScale(6),
    backgroundColor: Colors.white,
  },
  clockInPillTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: moderateScale(6),
  },

  lunchIcon: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    gap: moderateScale(6),
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(6),
    paddingHorizontal: moderateScale(12),
    paddingVertical: moderateScale(6),
    backgroundColor: Colors.white,
  },
  clockInPillText: (fontSize) => ({
    fontSize: theme.fontSize.px13,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black3,
  }),
  clockInPillTimeText: (fontSize) => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.regular,
    color: '#585A5B',
    marginTop: moderateScale(2),
  }),
  totalHoursBar: {
    justifyContent: 'center',
    flexDirection: 'row',
    // The value drops under the label when both no longer fit the modal.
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
  greenDot: {
    width: moderateScale(8),
    height: moderateScale(8),
    borderRadius: moderateScale(4),
    backgroundColor: '#22C55E',
  },
  syncRow: {
    flexDirection: 'row',
    // The two sync buttons stack when their labels no longer fit side by side.
    flexWrap: 'wrap',
    gap: moderateScale(6),
    marginTop: moderateScale(4),
  },
  syncBtn: (bgColor, flexValue = 1) => ({
    // Sized by its label (so the row can wrap), then sharing spare width. A
    // grow factor under 1 would leave a wrapped button short of the edge.
    flexGrow: Math.max(flexValue, 1),
    flexShrink: 1,
    flexBasis: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: scale(6),
    borderRadius: moderateScale(6),
    borderWidth: 1,
    borderColor: '#CCCCCC',
    backgroundColor: bgColor,
  }),
});
