import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import useKeyboardAwareScroll from '../../Hooks/useKeyboardAwareScroll';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { WoDetailsStyles } from './WoDetailsStyles';
import NotesItem from './NotesItem';
import moment from 'moment';
import { getSponsorCountry } from '../../services/LocalStorage';
import { getWorkorderDetailsasync } from '../../services/WorkOrderService';

import Strings from '../../utils/Strings';
import EmptyListView from '../../components/molecules/EmptyListView';
import Colors from '../../utils/Colors';
import {theme, useThemeColors} from '../../theme';
import { alignProps, FlexProps, JustifyContentProps } from '../../utils/Values';
import {
  Status,
  WINDOWWIDTH,
  Varaitions,
  PREFERENCES,
  ORIGINALWOMASTERFIELDS,
  getCountryCodeFromName,
} from '../../utils/constants';
import { useIsFocused } from '@react-navigation/native';
import {
  getModifiedWoByDate,
  workorderListAsync,
} from '../../services/AuthService';
import { applyAttachmentSyncEvents } from '../../services/ModifiedWoSync';
import { syncWoAttachmentsFromServer, WO_SIGNATURE_SYNC_TYPES } from '../../services/AttachmentServices';
import { SocketChangesFunction } from '../../components/SocketChanges';
import { canSyncFromErp, fetchUpdatedDataFromErp } from './DetailAsyncServices';
import { useWebSocket } from '../WebSocket/WebSocketContext';import SelectComTypeModal from './modals/SelectComTypeModal';
import AdditionalFields from './AdditionalFields/AdditionalFields';
import { EventRegister } from 'react-native-event-listeners';
import { useFontSize } from '../../components/FontSizeContext';

import Loader from '../../utils/Loader';
import { WorkFlowStyles } from '../workflow/WorkFlowStyles';

import insertOrReplaceBulkObjects from '../../sqlDatabase/DownloadWoData';
import { deleteWoRecordsMissingFromServer } from '../../sqlDatabase/LocalDbComponents/DbSyncMaintenance';

import { HandleModeChange } from '../../utils/OrientationChange';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import ChatIcon from '../../assets/Images/chat.svg';
import AddIconSvg from '../../assets/Images/AddIcon.svg';
import { MathTruncHandler, MathTruncStringHandler } from '../../components/MathTruncHandler';
import DeviceInfo from 'react-native-device-info';
import parsePhoneNumberFromString, { isValidPhoneNumber } from 'libphonenumber-js';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import DetailInfoSection from './WorkorderContainer/DetailSection/DetailInfoSection';

import DetailEquipmentSection from './WorkorderContainer/DetailSection/DetailEquipmentSection';
import DetailNotesSection from './WorkorderContainer/DetailSection/DetailNotesSection';
import useWorkflowUIStore from '../workflow/WorkflowStore/stores/WorkflowUIStore';
import useWorkOrderDetailsStore from './WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import { useLoginDetailsStore, useSubscribedPackagesStore } from '../../store/globalStore';
import { fetchDetails, getadditionalFields } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import DetailContactsSection from './WorkorderContainer/DetailSection/DetailContactsSection';
import RecordLogsSection from '../logs/RecordLogsSection';
import { moderateScale, scale } from '../../utils/Responsive';
import useLabourStore from '../../components/TopDetailLabour/LabourStore';
import { work_order_test_ids } from '../../utils/AutomationTestId';
import { useWalkthroughScroller, useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { WORK_ORDER_DETAILS_TOUR_ID } from './WorkOrderDetailsWalkthrough';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { getRolePermission } from '../../utils/rolePermissions';
import { useNodeText } from '../../Hooks/usePageNames';
import { getAssignmentStatus } from '../workflow/WorkFlowUtils/WorkFlowTimerUtils/WfTimerUtils';
import { recordWorkOrderView } from '../../services/RecentViewService';

// isPreviewPending: opened on a date-filter / search preview whose download is still running. Only
// the Info section renders (from the preview's store entry, read-only); the sections that read
// SQLite wait until TopTabsNavigation swaps in the downloaded ids and this screen remounts.
const WorkOrderDetails = ({ route, navigation, isPreviewPending = false, isReadOnly, isWoCompleted, isGeneralLockdown, onReadOnlyPress }) => {
  const {
    sono,
    custNo,
    customerName,
    selectedNoteId,
    interfacenumber,
    assignmentId,
    justDownloadedSono,
    woObject,
  } = route?.params;
const { scrollRef, keyboardPadding, onInputFocus, onScrollUpdate } = useKeyboardAwareScroll();
  // Page tour (TopTabsNavigation): the sections it points at, and this
  // ScrollView so it can scroll down to them.
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(WORK_ORDER_DETAILS_TOUR_ID, scrollRef, tourScrollYRef);
  const infoTourRef = useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, 'info');
  const contactsTourRef = useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, 'contacts');
  const equipmentTourRef = useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, 'equipment');
  const notesTourRef = useWalkthroughTarget(WORK_ORDER_DETAILS_TOUR_ID, 'notes');
  const handleScroll = useCallback(e => {
    tourScrollYRef.current = e.nativeEvent.contentOffset.y;
    onScrollUpdate(e);
  }, [onScrollUpdate]);
  const { fontSize, iconSize } = useFontSize();
  const themeColors = useThemeColors();
  const { saveFlagForSocketRender } = useWebSocket();
  const iconSizeValue = 20;
  const [refreshing, setRefreshing] = useState(false);
  // OLD: Communication's own open/closed state; now collapseStates in the store.
  // const [CommunicationsExpanded, setCommunicationsExpanded] =
  //   useState(false);
  const [id, setId] = useState(null);

  const showHideFields = useWorkOrderDetailsStore(state => state.showHideFields);
  // New reference whenever this assignment is re-fetched after a sync/refresh,
  // which only happens once the DB write has committed.
  const woStoreEntry = useWorkOrderListStore(
    state => state.workOrdersById?.[MathTruncStringHandler(assignmentId)],
  );
  const setAllCollapsesFalse = useWorkOrderDetailsStore(state => state.setAllCollapsesFalse);
  // Communication and Logs open / close with Expand / Collapse all, like the other sections.
  const communicationCollapsed = useWorkOrderDetailsStore(state => state.collapseStates[Strings.WODETAILSCOMMUNICATIONS]);
  const logsCollapsed = useWorkOrderDetailsStore(state => state.collapseStates[Strings.WODETAILSLOGS]);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const statusData = useLabourStore(state => state.statusData);

  const canViewInfoTab = getRolePermission('workOrders.details.tabs.info');
  const canViewEquipmentTab = getRolePermission('workOrders.details.tabs.equipment');
  const canViewCommunicationTab = getRolePermission('workOrders.details.tabs.communication');
  const canEditCommunication = getRolePermission('communication.edit');
  // Sponsor's name for the communication tab node (e.g. "chat"), else "Communication".
  const nt = useNodeText();

  const [initialLoading, setInitialLoading] = useState(false);

  const [additionalFields, setAdditionalFields] = useState([]);

  const [selComTypeModal, setSelComTypeModal] = useState(false);
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);

  const onRefresh = async () => {
    const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;
    setRefreshing(true);
    try {
      if (await canSyncFromErp()) {
        await fetchUpdatedDataFromErp(interfacenumber || sono, saveFlagForSocketRender);
      }
      const modifiedResPromise = sono
        ? getModifiedWoByDate(MathTruncHandler(sono), moment().startOf('day').format('YYYY-MM-DD HH:mm:ssZ')).catch(error => {
          console.warn('[WorkOrderDetails] attachment sync failed', error?.message);
          return null;
        })
        : null;
      const woRes = await workorderListAsync(interfacenumber);
      await deleteWoRecordsMissingFromServer(sono, woRes?.data).catch(error => {
        console.error('Error removing records deleted on server:', error);
      });
      await insertOrReplaceBulkObjects(woRes?.data);
      const modifiedRes = await modifiedResPromise;
      if (modifiedRes) {
        await applyAttachmentSyncEvents(modifiedRes, event => SocketChangesFunction(event, saveFlagForSocketRender))
          .catch(error => console.warn('[WorkOrderDetails] attachment sync failed', error?.message));
      }
      if (sono) {
        await syncWoAttachmentsFromServer(sono, WO_SIGNATURE_SYNC_TYPES, { forceRefresh: true });
      }
      // Read the status the sync just wrote; woObject is the stale navigation param,
      // and fetchDetails stores whatever status it is given as assignStatus.
      const latestAssignStatus = await getAssignmentStatus(MathTruncHandler(sono), assignmentId);
      const workorder = await fetchDetails(
        MathTruncHandler(sono),
        custNo,
        interfacenumber,
        latestAssignStatus || woObject?.assignStatus,
        assignmentId,
      );
      addAssignmentWithDetails(workorder);
    } catch (error) {
      console.error('Error refreshing work order details:', error);
    } finally {
      setRefreshing(false);
    }
  };

  const getWorkOrdersDetails = useCallback(async () => {
    try {
      const response = await getDynamicPreferences(PREFERENCES.WorkOrder);
      const parsed = JSON.parse(response[0].work_order_preferences);
      const additional_fields = parsed?.filter(item => item?.additional);
      const resAdditional = await getadditionalFields(
        MathTruncHandler(sono),
        additional_fields,
      );
      setAdditionalFields(resAdditional);
    } catch (error) {
      console.error(error, 'getWorkOrdersDetailsgetWorkOrdersDetails>>>');
    } finally {
      setInitialLoading(false);
    }
  }, [sono]);

  const showWorkOrderDetailsHandle = useCallback(() => {
    const toggleHeaderState = useWorkOrderDetailsStore.getState().toggleHeaderState;
    toggleHeaderState();
  }, []);

  const userIdHandler = async() => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID]
    setId(user)
  }
  
  useEffect(() => {
    setAllCollapsesFalse();
    // Opening a work order adds it to File Room's Recently Viewed, as it does on the web. Runs before
    // the early return so previews and just-downloaded work orders are recorded too; repeat calls for
    // the same work order are skipped by recordWorkOrderView.
    recordWorkOrderView(sono);
    // A preview isn't on the device yet, and a work order that was just downloaded was synced by
    // that download - neither needs the landing sync.
    if (isPreviewPending || (sono && String(justDownloadedSono) === String(sono))) return;
    // Sync this work order from the ERP on landing - online + ERP search only.
    // canSyncFromErp().then(canSync => {
    //   if (canSync) fetchUpdatedDataFromErp(interfacenumber || sono, saveFlagForSocketRender);
    // });
  }, [sono, setAllCollapsesFalse, isPreviewPending, justDownloadedSono]);

  useEffect(() => {
    userIdHandler()
    // Info was already on screen from the preview, so a just-downloaded work order doesn't blank the
    // page again while its additional fields load.
    const isJustDownloaded = sono && String(justDownloadedSono) === String(sono);
    if (!isPreviewPending && !isJustDownloaded) setInitialLoading(true);
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_WORKORDER_DETAILS',
      () => {
        showWorkOrderDetailsHandle();
      },
    );

    return () => {
        EventRegister.removeEventListener(showInst);
    };
  }, []);

  const subscribedPackages = useSubscribedPackagesStore(state => state.subscribedPackages);
 
  // Additional fields are read straight from SQLite, not the store, so re-read
  // them whenever the store entry for this assignment changes.
  useEffect(() => {
     if (isPreviewPending) return;
     triggerApiIfNeeded();
 
  }, [ getWorkOrdersDetails, woStoreEntry, isPreviewPending]);
 
  const triggerApiIfNeeded = () => {

    getWorkOrdersDetails();
    
  };

const isFieldVisible = fieldName =>
    showHideFields?.some(i => i?.master_field === fieldName && i?.view);

  const isContactVisible = isFieldVisible(
    ORIGINALWOMASTERFIELDS.CONTACT,
  );

  const closeShowMessageModalhandler = () => {
    setMessageModalVisible(false);
    setShowMessage('');
  }

  // OLD: did nothing, so tapping the Communication title never collapsed it.
  //   const communicationExpandHandler = () => {
  //   // funExpand(Strings.WODETAILSCOMMUNICATIONS)
  // }
  const communicationExpandHandler = () => toggleCollapse(Strings.WODETAILSCOMMUNICATIONS);

  // OLD: see CommunicationsExpanded above.
  // const toggleCommunicationExpand = (isExpanded) => {
  //   setCommunicationsExpanded(isExpanded)
  // }

  const handleCommuncationTypeModal = () => {
    if (!canViewCommunicationTab || !canEditCommunication) return;
    setSelComTypeModal(!selComTypeModal);
  };

  return (
    <KeyboardAvoidingView
style={{flex:1}}
 behavior={Platform.OS === "ios" ? "padding" : undefined}
//  keyboardVerticalOffset={180}
>
    <ScrollView
      ref={scrollRef}
      // The Details page is the tenant's body colour, as web (TopTabsNavigation
      // wraps it in BodySurface for the text and icons).
      style={[WoDetailsStyles.mainView, { backgroundColor: themeColors.body }]}
      // handleScroll records the tour's scroll offset, then calls onScrollUpdate.
      onScroll={handleScroll}
      scrollEventThrottle={16}
       contentContainerStyle={{ flexGrow: 1, paddingBottom: keyboardPadding }}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} enabled={!isPreviewPending} />
      }>
      {initialLoading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <>
      <View
          pointerEvents={
            statusData?.complete_status == 1 || isWoCompleted ? Status.NONE : Status.AUTO
          }
        >
          {/* Rendered outside the blocked/overlaid region below: its own signature
              pencil + memory-board icons stay tappable even while the rest of the
              Details page is gated behind the pre-work signature requirement. */}
          {canViewInfoTab && <View ref={infoTourRef} collapsable={false}><DetailInfoSection sono={sono} assignmentId={assignmentId} customerName ={customerName} navigation={navigation} subscribedPackages={subscribedPackages} isReadOnly={statusData?.complete_status == 1 || isReadOnly} isGeneralLockdown={statusData?.complete_status == 1 || isGeneralLockdown} onReadOnlyPress={onReadOnlyPress} isWoCompleted={statusData?.complete_status == 1 || isWoCompleted} /></View>}

          {isPreviewPending ? (
            <View style={styles.previewSectionsLoader}>
              <ActivityIndicator size="small" color={Colors.blue7} />
            </View>
          ) : (
          <>
          {isContactVisible && <View ref={contactsTourRef} collapsable={false}><DetailContactsSection sono={sono} navigation={navigation} custNo={custNo} assignmentId={assignmentId} onInputFocus={onInputFocus}/></View>}
          <AdditionalFields
            additionalFieldsRes={additionalFields}
            assignmentId={assignmentId}
          />

          {canViewEquipmentTab && <View ref={equipmentTourRef} collapsable={false}><DetailEquipmentSection route={route} navigation={navigation} id={id} assignmentId={assignmentId} onInputFocus={onInputFocus} /></View>}

          <View ref={notesTourRef} collapsable={false}><DetailNotesSection route={route} navigation={navigation} id={id} assignmentId={assignmentId} statusData={statusData}/></View>
            {canViewCommunicationTab && subscribedPackages?.hasCommunications !== false && (
              <Collapse
                // OLD: isExpanded={!CommunicationsExpanded} onToggle={toggleCommunicationExpand}
                // - local state, so Expand / Collapse all skipped Communication.
                key={`communication-${communicationCollapsed}`}
                isExpanded={!communicationCollapsed}
                onToggle={communicationExpandHandler}>
                <CollapseHeader>
                  <Pressable
                    testID={work_order_test_ids.work_order_details_communication_toggle}
                    accessible={true}
                    accessibilityLabel={work_order_test_ids.work_order_details_communication_toggle}
                    onPress={communicationExpandHandler}
                    style={WoDetailsStyles.collapseHeaderView}>
                    <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                      <View style={WoDetailsStyles.iconTxtView}>
                        <Pressable
                        style={styles.touchWrapper}>
                          <View
                            style={WoDetailsStyles.newVectorEqptIcon(iconSize)}>
                            <ChatIcon
                              width={iconSizeValue}
                              height={iconSizeValue}
                              color={'black'}
                            />
                          </View>
                        </Pressable>
                        <View style={{ flexShrink: 1 }}>
                          <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                            {nt('workOrders.details.tabs.communication', Strings.COMMUNICATION)}
                          </Text>
                        </View>
                      </View>
                      {statusData?.complete_status != 1 && canEditCommunication && (

                        <View>
                          <Pressable testID={work_order_test_ids.work_order_notes_add_icon}
                            accessible={true}
                            accessibilityLabel={work_order_test_ids.work_order_notes_add_icon}
                            onPress={handleCommuncationTypeModal}
                            style={WoDetailsStyles.touchWrapper}>
                            <Icon
                              name={Strings.ADDPLUS}
                              size={theme.iconSize.px25}
                              color={Colors.shadow}
                              style={WoDetailsStyles.iconStyle}
                            />
                          </Pressable>
                        </View>
                      )}
                      {/* No "+" (completed, or no communication.edit): an invisible one
                          keeps the row as tall as the other sections, for equal gaps. */}
                      {!(Number(statusData?.complete_status) !== 1 && canEditCommunication) && (
                        <View
                          style={[WoDetailsStyles.touchWrapper, styles.rowSpacer]}
                          pointerEvents="none"
                          accessible={false}
                          importantForAccessibility="no-hide-descendants">
                          <AddIconSvg width={24} height={24} />
                        </View>
                      )}
                    </View>
                  </Pressable>
                </CollapseHeader>
                <CollapseBody>
                  <EmptyListView message={Strings.COMING_SOON_MSG} />
                </CollapseBody>
              </Collapse>
            )}
          {/* OLD: bottom spacer; now after the Logs section below.
          <View style={WoDetailsStyles.spacingView} /> */}

          {selComTypeModal && (<SelectComTypeModal
            navigation={navigation}
            handleModal={selComTypeModal}
            handleComModal={() => setSelComTypeModal(false)}
          />)}

            {messageModalVisible && (<ShowMessageModal
              handleMessageModal={closeShowMessageModalhandler}
              messageModalVisible={messageModalVisible}
              showMessage={showMessage}
              multipleActions={false}
              primaryResponseButton={Strings.BTNPOSITIVE}
            />)}
          </>
          )}
        {(statusData?.complete_status == 1 || isReadOnly) && (
          <Pressable
            testID={work_order_test_ids.work_order_details_readonly_overlay}
            accessible={true}
            accessibilityLabel={work_order_test_ids.work_order_details_readonly_overlay}
            style={StyleSheet.absoluteFillObject}
            onPress={onReadOnlyPress}
          />
        )}
        </View>
        {/* Logs, below Communication: outside the read-only block above, since
            viewing a completed work order's history changes nothing. */}
        {!isPreviewPending && (
          <>
            <RecordLogsSection
              recordType="work_order"
              recordId={MathTruncHandler(sono)}
              maxItems={5}
              collapsed={logsCollapsed}
              onToggleCollapsed={() => toggleCollapse(Strings.WODETAILSLOGS)}
            />
            <View style={WoDetailsStyles.spacingView} />
          </>
        )}
        </>
      )}
    </ScrollView>
    </KeyboardAvoidingView>
  );
};

export default WorkOrderDetails;

const styles = StyleSheet.create({
  avatarMainView: {
    height: 40,
    width: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  avatarSubView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  customerDetails: iconSize => ({
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginLeft: 8,
    resizeMode: 'contain',
  }),
  wocomment: { paddingHorizontal: 12, flexDirection: 'row', marginTop: 1 },
  addressView: orientation => ({
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    width: orientation == Varaitions.LANDSCAPE ? '115%' : '120%',
  }),
  labelStyles:{color:Colors.black},
  avatar: {
    backgroundColor: Colors.tochableColor,// customize color
    height: 30, width: 30,
    justifyContent: 'center', alignItems: 'center'
  },
  iconView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  mainView: {
    flex: 1,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 4,
    marginTop: 7,
    width: '96%',
  },
   woBillHeadingView: {
    paddingHorizontal: 14,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    marginTop: 4,
  },
  rowSpacer: {
    opacity: 0,
  },
  previewSectionsLoader: {
    paddingVertical: scale(16),
    alignItems: 'center',
  },
  touchWrapper: {
    // padding: scale(4),
    borderRadius: moderateScale(8),
    justifyContent: 'center',
    alignItems: 'center',
  },
});