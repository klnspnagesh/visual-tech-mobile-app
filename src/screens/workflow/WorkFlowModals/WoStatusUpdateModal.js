import React, {useEffect, useRef, useState} from 'react';
import {
  View,
  Modal,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
  ActivityIndicator,
  Animated,
  FlatList,
  useWindowDimensions,
  Pressable,
  Keyboard,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../../theme';
import {
  FlexProps,
  ModalPositions,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {wostatusasync} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import {updateOfflineStatus} from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {useFontSize} from '../../../components/FontSizeContext';
import {ALLOWED_STATUSES, completedStatus, tempDepartStatus, Varaitions} from '../../../utils/constants';
import {isPostWorkSignatureMissing} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import { getRolePermission } from '../../../utils/rolePermissions';
import {loadAllDropdownData} from '../../equipment/components/EquipDropDownAPI';
import {HandleModeChange} from '../../../utils/OrientationChange';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import StatusIcon from '../../../assets/Images/Status.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import SignatureIcon from '../../../assets/Images/signature.svg';
import ShowMessageModal from './ShowMessageModal';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import {workFlowCount} from '../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import Search from '../../workorder/search/Search';
import { modal_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { moderateScale, scale } from '../../../utils/Responsive';
import DynamicButton from '../../../components/DynamicButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyListView from '../../../components/molecules/EmptyListView';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';

const WoStatusUpdateModal = ({
  modalVisible,
  handleModal,
  status,
  sono,
  assignmentId,
  handleNewStatusPush,
  handleWorkFlowHeaderModal,
  onGoToWorkflow,
}) => {
  const {fontSize} = useFontSize();
  const insets = useSafeAreaInsets();
  const [allStatus, setallStatus] = useState([]);
  const [statusUpdagte, setStatusUpdagte] = useState('');
  const internetConnection = useIsConnected();
  const {handleWorkFlowModalOpen} = WorkOrderUseContext();
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [postSignatureRequiredVisible, setPostSignatureRequiredVisible] = useState(false);
  const pendingRetryRef = useRef(null);

  // Heights of fixed sections — measured once via onLayout, no circular dependency.
  const [headerH, setHeaderH] = useState(0);
  const [buttonsH, setButtonsH] = useState(0);
  const [searchBarH, setSearchBarH] = useState(0);
  const [search, setSearch] = useState('');
  const [filteredStatus, setFilteredStatus] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardWillShow', e => setKeyboardHeight(e.endCoordinates.height));
    const hideSub = Keyboard.addListener('keyboardWillHide', () => setKeyboardHeight(0));
    // Android fallback
    const showSubDid = Keyboard.addListener('keyboardDidShow', e => setKeyboardHeight(e.endCoordinates.height));
    const hideSubDid = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
      showSubDid.remove();
      hideSubDid.remove();
    };
  }, []);

  const {width: screenWidth, height: screenHeight} = useWindowDimensions();
  let orientation = HandleModeChange();
  const isPortrait = orientation !== Varaitions.LANDSCAPE;
  const shortSide = Math.min(screenWidth, screenHeight);
  const longSide = Math.max(screenWidth, screenHeight);
  // landscapeWidth uses longSide so numColumns is correct even during the brief window
  // where HandleModeChange fires before useWindowDimensions updates (avoids 2-col iPhone landscape).
  // Use longSide/shortSide for responsive width — they update immediately on rotation,
  // unlike screenWidth which lags behind HandleModeChange() causing layout issues.
  const responsiveWidth = isPortrait ? shortSide : longSide;
  const modalContentWidth = responsiveWidth * 0.95;
  // Search bar is width:'95%' centered → left edge at modalContentWidth * 0.025 from modal left.
  // Shift FlatList right by the same amount so items align with the search bar.
  const flatListMarginLeft = modalContentWidth * 0.025;
  // FlatList wrapper has marginLeft and marginRight, so actual available width is reduced.
  const actualFlatListWidth = modalContentWidth - 2 * flatListMarginLeft;
  // numColumns based on device type and orientation
  // Phone: 2 cols (portrait) / 4 cols (landscape)
  // Tablet: 3 cols (portrait) / 5 cols (landscape)
  const isPhone = shortSide < 600;
  const numColumns = isPhone
    ? (isPortrait ? 2 : 4)
    : (isPortrait ? 3 : 5);
  const itemColumnWidth = actualFlatListWidth / numColumns;
  const flatListKey = `flatlist-${numColumns}`;

  const iconSizeValue = 24;

  useEffect(() => {
    Keyboard.dismiss();
    setKeyboardHeight(0);
    setSelectedStatus(status);
    setStatusUpdagte(status);
  }, [orientation, status]);

  const handleStatusChange = async (newstatus, statusColor) => {
    const updatedStatus = allStatus.find(it => it.status === newstatus);
    if (updatedStatus) {
      setSelectedStatus(updatedStatus.status);
      setStatusUpdagte(updatedStatus.status);
    } else {
    }
  };

  const handleChangeStatusFun = async (newstatus, action) => {
    if (!getRolePermission('workOrders.details.statusChange')) return;
    // The `status` prop is NOT always the WO's actual backend status — when
    // this modal is opened from the Departed labor-status flow (WorkflowModalHost),
    // it's a labor status like "Departed" instead, which doesn't exist as a row
    // in the local status table, so a signature check keyed off it silently finds
    // nothing and never blocks. signature_settings lives on the real WO status,
    // so look that up directly rather than trusting the prop's meaning here.
    const realWoStatus = useWorkOrderListStore.getState().workOrdersById[assignmentId]?.status;
    if(status == 'Departed'){
      // This branch skips straight to handleNewStatusPush and used to bypass
      // the post-work-signature check entirely — "Completed" is a normal next
      // status right after "Departed", so it needs the same gate as every
      // other path that can complete the WO.
      if (completedStatus.includes(newstatus)) {
        let missing;
        try {
          missing = await isPostWorkSignatureMissing(sono, realWoStatus);
        } catch (error) {
          console.error('Post-work signature check failed:', error);
          return;
        }
        if (missing) {
          pendingRetryRef.current = () => handleChangeStatusFun(newstatus, action);
          setPostSignatureRequiredVisible(true);
          return;
        }
      }
      setLoading(true);
      try {
        await handleNewStatusPush(newstatus, assignmentId);
      } finally {
        setLoading(false);
      }
      return;
    }
    const matchedStatus = allStatus?.find(i => i?.status === newstatus)?.complete_status
    if (action) {
      setLoading(true);

      if (completedStatus.includes(newstatus)) {
        let missing;
        try {
          missing = await isPostWorkSignatureMissing(sono, realWoStatus);
        } catch (error) {
          // Without this, a DB error would leave the Change Status spinner stuck forever.
          console.error('Post-work signature check failed:', error);
          setLoading(false);
          return;
        }
        if (missing) {
          setLoading(false);
          // Captured now, before this modal closes — handleChangeStatusFun
          // itself doesn't depend on this component staying mounted (only its
          // own setLoading calls do, which harmlessly no-op after unmount).
          pendingRetryRef.current = () => handleChangeStatusFun(newstatus, action);
          setPostSignatureRequiredVisible(true);
          return;
        }
      }

      if (matchedStatus == 1) {
        const count = await workFlowCount(sono);
        if (count === 0) {
          let res = null;
            const onlineResp = await wostatusasync(sono, newstatus);
            const offlineResp = await updateOfflineStatus(sono, newstatus);
            res = !internetConnection ? offlineResp : onlineResp;
          if (res?.success) {
            handleNewStatusPush(res);
            handleModal(!modalVisible);
            handleWorkFlowHeaderModal();
            EventRegister.emit(
            'Wo status change',
            newstatus,
          );
          }
          setLoading(false);
        } else {
          handleCloseModal();
          handleWorkFlowHeaderModal?.();
          handleModal(!modalVisible);
          onGoToWorkflow?.();
          EventRegister.emit(
            'EventListener for work order status change',
            newstatus,
          );

          if (
            matchedStatus == 1
            //  &&
            // !getWorkflowComplete(workflows)
          ) {
            // SubNavigation({
            //   to: Strings.WORKFLOW,
            //   navigation: navigation,
            // });
            handleWorkFlowModalOpen();
          }
          setLoading(false);
        }
      } else {
        let res = null;
          const onlineResp = await wostatusasync(sono, newstatus);
          const offlineResp = await updateOfflineStatus(sono, newstatus);
          res = !internetConnection ? offlineResp : onlineResp;
        if (res?.success) {
          EventRegister.emit(
            'Wo status change',
            newstatus,
          );
          handleNewStatusPush(res);
          handleModal(!modalVisible);
          handleWorkFlowHeaderModal();
        }
        setLoading(false);
      }
    }
  };

  // useEffect(() => {
  //   if (modalVisible) {
  //     setSearch('');
  //     setFilteredStatus(allStatus);
  //     setSelectedStatus(status);
  //     setStatusUpdagte(status);
  //   }
  // }, [modalVisible]);
  

  // at top-level (outside component or inside component but outside useEffect)

const ALLOWED_SET = new Set(ALLOWED_STATUSES);
const ORDER_INDEX = Object.fromEntries(ALLOWED_STATUSES.map((k, i) => [k, i]));

useEffect(() => {

  fetchAllStatus();
}, [status]);

  const fetchAllStatus = async () => {
    try {
      const data = await loadAllDropdownData();

      const sortedData =
        data?.allStatus?.sort((a, b) =>
          (a?.status || '').localeCompare(b?.status || '')
        ) || [];

      // always keep the full sorted list if you need it elsewhere
      setallStatus(sortedData);

      if (status === 'Departed') {
        // ✅ whitelist + stable order based on ALLOWED_STATUSES
        const filtered = sortedData
          .filter(s => ALLOWED_SET.has(String(s?.status || '').toUpperCase().trim()))
          .sort((a, b) => {
            const ak = String(a?.status || '').toUpperCase().trim();
            const bk = String(b?.status || '').toUpperCase().trim();
            return (ORDER_INDEX[ak] ?? 999) - (ORDER_INDEX[bk] ?? 999);
          });

        setFilteredStatus(filtered);
      } else {
        // existing behavior: just use all sorted
        setFilteredStatus(sortedData);
      }
    } catch (err) {
    } finally {
      setIsDataLoaded(true);
    }
  };

  const handleCloseModal = () => {
    handleModal();
    handleStatusChange(status);
  };

  const searchFilterFunction = text => {
    setSearch(text);
    const trimmedText = text.trim().toLowerCase();

    const sourceList = status == 'Departed'
      ? allStatus.filter(s => ALLOWED_SET.has(String(s?.status || '').toUpperCase().trim()))
      : allStatus;

    if (trimmedText.length === 0) {
      setFilteredStatus(sourceList);
      return;
    }
    const newData = sourceList.filter(item =>
      item.status?.toLowerCase().includes(trimmedText)
    );
    setFilteredStatus(newData);
  };

  if (!isDataLoaded) {
  return null; // ✅ nothing rendered until data fetched
}

  const WoStatusModalHeader = ({ fontSize, iconSizeValue, onClose }) => {
    return (
      <View style={styles.settingstxtView}>
        <View style={styles.filterIconView}>
          {/* Title */}
          <View style={styles.headerTextView}>
            <CustomText
              txtStyle={styles.headertext(fontSize)}
              text={Strings.WORKORDERSTATUS}
            />
          </View>

          {/* Close Button */}
          <View>
            <Pressable testID={modal_test_ids.update_work_order_status_modal_close}
              accessible={true}
              accessibilityLabel={modal_test_ids.update_work_order_status_modal_close}
              hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }}
              onPress={onClose}>
              <CloseIcon width={iconSizeValue} height={iconSizeValue} />
            </Pressable>
          </View>
        </View>
      </View>
    );
  };

  const renderStatusItem = ({ item }) => {
    return (
      <Pressable
        testID={workflow_modal_test_ids.workflow_status_update_item(item?.status)}
        accessible={true}
        accessibilityLabel={workflow_modal_test_ids.workflow_status_update_item(item?.status)}
        style={[styles.stauschangebtn, {width: itemColumnWidth}]}
        onPress={() => handleStatusChange(item?.status, item?.color)}
        disabled={loading}
      >
        <View style={{flexDirection:'row'}}>
        <Icon
          name={selectedStatus === item.status ? 'ellipse' : 'ellipse-outline'}
          size={theme.iconSize.sm}
          color={Colors.black}
          style={styles.iconStyle}
        />
        <Text
          style={{
            flexShrink: 1,
            color: item?.color?.length > 0 ? item?.color : Colors.STATUS_DEFAULT_COLOR,
            fontFamily: theme.fontFamily.medium,
            fontSize: theme.fontSize.sm,
            flexWrap: 'wrap',
          }}
        >
          {item?.status}
        </Text>
        </View>
      </Pressable>

    );
  };

  const renderEmptyList = () => {
    return <EmptyListView message={Strings.NO_DATA_FOUND} />;
  };

  const WoStatusBottomButtons = ({ fontSize, loading, onCancel, onChangeStatus, disabled }) => {
    return (
      <Animated.View style={styles.fixedBottomButtons}>
       
        <DynamicButton
          testID={modal_test_ids.update_work_order_status_modal_cancel}
          accessible={true}
          accessibilityLabel={modal_test_ids.update_work_order_status_modal_cancel}
          title={'Cancel'}
          Icon={CloseRoundIcon}
          btnSizeValue={iconSizeValue}
          onPress={onCancel}
          disabled={loading}
        />

         <DynamicButton
          testID={modal_test_ids.update_work_order_status_modal_save}
          accessible={true}
          accessibilityLabel={modal_test_ids.update_work_order_status_modal_save}
          title={'Change Status'}
          Icon={StatusIcon}
          btnSizeValue={iconSizeValue}
          loading={loading}
          onPress={onChangeStatus}
          disabled={disabled}
        />

      </Animated.View>
    );
  };

  const isValidSelectedStatus =
    !!statusUpdagte && filteredStatus.some(item => item?.status === statusUpdagte);
  const isChangeStatusDisabled = filteredStatus.length === 0 || loading || !isValidSelectedStatus;

  // Portrait keeps the original behavior unchanged: stay centered, shrink the available
  // space via marginBottom so the modal re-centers higher up.
  // Landscape (any platform) un-centers instead, so the modal top-aligns and moves up —
  // previously this only happened on iOS, leaving Android landscape stuck behind the keyboard.
  const isLandscapeKeyboardVisible = !isPortrait && keyboardHeight > 50;
  const modalBottomOffset = isPortrait ? keyboardHeight : 0;

  // Cap at a reasonable maximum so the modal doesn't dwarf content on large iPads.
  // Reduce max height when keyboard is visible to keep search bar in view.
  const keyboardAdjustment = keyboardHeight > 50 ? keyboardHeight : 0;
  const modalMaxHeight = isPortrait
    ? Math.max(100, Math.min(longSide * 0.80 - keyboardAdjustment, 750))
    : Math.max(100, Math.min(shortSide * 0.85 - keyboardAdjustment, 700));

  // Compute modal height synchronously from estimated row count — no async callbacks,
  // no race conditions after orientation changes.
  // modalPadding = statusupdatemodalView paddingVertical:5 * 2 = 10
  const fixedOverhead = headerH > 0 && buttonsH > 0
    ? headerH + buttonsH + searchBarH + 10
    : 190; // conservative fallback for first render before onLayout fires
  const ESTIMATED_ROW_HEIGHT = 30; // logical pts; matches actual item height, prevents crop and blank space
  const numRows = Math.ceil(Math.max(filteredStatus.length, 1) / numColumns);
  const estimatedListH = numRows * ESTIMATED_ROW_HEIGHT + 16; // +16 for paddingVertical:8
  const modalHeight = Math.min(estimatedListH + fixedOverhead, modalMaxHeight);

  const LAYOUT_TOLERANCE = 1;
  const onHeaderLayout = e => {
    const h = e.nativeEvent.layout.height;
    setHeaderH(prev => (Math.abs(prev - h) > LAYOUT_TOLERANCE ? h : prev));
  };
  const onButtonsLayout = e => {
    const h = e.nativeEvent.layout.height;
    setButtonsH(prev => (Math.abs(prev - h) > LAYOUT_TOLERANCE ? h : prev));
  };
  const onSearchBarLayout = e => {
    const h = e.nativeEvent.layout.height;
    setSearchBarH(prev => (Math.abs(prev - h) > LAYOUT_TOLERANCE ? h : prev));
  };

  return (
    <>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_status_update_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_status_update_backdrop}
          onPress={loading ? undefined : handleCloseModal} style={[styles.modalfirst,{paddingTop: insets.top}]}>
          <View style={[styles.centeredView(isLandscapeKeyboardVisible), {marginBottom: modalBottomOffset}]}>
            <TouchableWithoutFeedback>
              <View style={[styles.statusupdatemodalView(orientation), {height: modalHeight}]}>
                <View onLayout={onHeaderLayout}>
                  <WoStatusModalHeader
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                    onClose={loading ? undefined : handleCloseModal}
                  />
                </View>
                <View style={{flex: 1, minHeight: 0}}>
                  {allStatus?.length > 10 &&
                    <View onLayout={onSearchBarLayout}>
                      <Search
                        onChangeText={text => searchFilterFunction(text)}
                        placeholder={Strings.SEARCH}
                        value={search}
                        borderWidth={1}
                        borderColor={Colors.gray4}
                        elevation={5}
                        width={SearchDimensions.WIDTH95}
                        height={SearchDimensions.HEIGHT}
                        backgroundColor={Colors.white}
                        inputStyle={styles.searchInputStyle}
                        borderBottomWidth={4}
                        borderBottomColor={Colors.shadowColor}
                        isIconVisible={true}
                      />
                    </View>
                  }
                  <View style={{flex: 1, marginLeft: flatListMarginLeft, marginRight: flatListMarginLeft}}>
                    <FlatList
                      key={flatListKey}
                      data={filteredStatus}
                      numColumns={numColumns}
                      keyExtractor={(item, index) => index.toString()}
                      renderItem={renderStatusItem}
                      initialNumToRender={filteredStatus.length || 20}
                      style={{flex: 1}}
                      contentContainerStyle={{
                        paddingVertical: 8,
                      }}
                      ListEmptyComponent={renderEmptyList}
                    />
                  </View>
                </View>
                <View onLayout={onButtonsLayout}>
                  <WoStatusBottomButtons
                    fontSize={fontSize}
                    loading={loading}
                    onCancel={handleCloseModal}
                    onChangeStatus={() => handleChangeStatusFun(statusUpdagte, true)}
                    disabled={isChangeStatusDisabled}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
        {/* Must stay inside this <Modal>: on iOS (Fabric) a Modal presents from its
            nearest view controller, so a sibling would try to present from the root
            VC — which is already presenting this modal — and UIKit silently drops it,
            making "Change Status" look dead. */}
        {postSignatureRequiredVisible && (
          <ShowMessageModal
            messageModalVisible={postSignatureRequiredVisible}
            showMessage="This work order needs a post-work signature before it can be completed. Please add it first."
            multipleActions={true}
            primaryResponseButton="Sign"
            primaryButtonIcon={SignatureIcon}
            handleMessageModal={() => {
              setPostSignatureRequiredVisible(false);
              handleCloseModal();
              // Same Android Modal-teardown race as the pre-work prompt: give both
              // this Modal and the status-update Modal a beat to close before the
              // signature pad Modal opens.
              setTimeout(() => {
                EventRegister.emit('OPEN_POST_WORK_SIGNATURE_MODAL', { sono, onSigned: pendingRetryRef.current });
              }, 300);
            }}
            secondaryResponseButton={Strings.CANCEL}
            closeModal={() => setPostSignatureRequiredVisible(false)}
          />
        )}
      </Modal>
    </>
  );
};

export default WoStatusUpdateModal;

const styles = StyleSheet.create({
  iconStyle: {paddingRight: 5, marginLeft: 10},
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    paddingHorizontal: 5,
  }),
  settingstxtView: {
    padding: 8,
  },
  statusupdatemodalView: () => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    paddingVertical: 5,
    width: '95%',
    borderRadius: 5,
  }),
  changeStatusText: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
  }),
  centeredView: isLandscapeKeyboardVisible => ({
    flex: 1,
    // Centering is disabled in landscape while the keyboard is visible so the modal top-aligns and moves up
    justifyContent: isLandscapeKeyboardVisible ? undefined : JustifyContentProps.CONTENTCENTER,
    alignItems: isLandscapeKeyboardVisible ? undefined : JustifyContentProps.CONTENTCENTER,
  }),
  headerTextView: {justifyContent: JustifyContentProps.SPACEEVENLY},
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  fixedBottomButtons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    gap: scale(10),
    paddingVertical: 8,
  },
  actionButton: {
    width: 145,
     justifyContent:JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginHorizontal: 8,
    backgroundColor: Colors.white,
  },
  actionButtonContent: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems:alignProps.ITEMSCENTER,
    justifyContent:JustifyContentProps.CONTENTCENTER,
  },
  iconWrapper: {
    height: 28,
    width: 28,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
    marginTop:2
    // marginLeft: 5,
  },
  stauschangebtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems:alignProps.ITEMSCENTER,
    marginHorizontal: 10,
    marginVertical: 5,
  },
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    height: 42,
    marginTop: 2,
  },
noDataFoundView: {
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
  width: '100%',
  paddingHorizontal: 20,
},
});
