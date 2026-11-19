import React, {useState,useEffect} from 'react';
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
// import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import { wostatusasync } from '../../../services/WorkOrderService';
import { EventRegister } from 'react-native-event-listeners';
import { updateOfflineStatus } from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import StatusChangeAlert from './StatusChangeAlert';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import { Varaitions} from '../../../utils/constants';
import { ensureSignatureForStatus } from '../../../services/StatusSignatureGate';
import { reportStatusRejection } from '../../../store/WoSignatureStore';
import { useFontSize } from '../../../components/FontSizeContext';

import { loadAllDropdownData} from '../../equipment/components/EquipDropDownAPI';
import { HandleModeChange } from '../../../utils/OrientationChange';

import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import StatusIcon from '../../../assets/Images/Status.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import Search from '../../workorder/search/Search';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { modal_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { moderateScale, scale } from '../../../utils/Responsive';
import { shallow, useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import DynamicButton from '../../../components/DynamicButton';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EmptyListView from '../../../components/molecules/EmptyListView';
import StatusUpdateFailedModal from './StatusUpdateFailedModal';
import ModalHeader from '../../../components/molecules/ModalHeader';

const WoStatusUpdateModal2 = ({
  modalVisible,
  handleModal,
  navigation,
  sono,
  assignmentId,
  status
}) => {

  let orientation = HandleModeChange();
  
  const jobStatus = useWorkOrderListStore(
      (state) => state.workOrdersById[assignmentId]?.status,
      shallow
    );
  const { fontSize } = useFontSize();
  const insets = useSafeAreaInsets();
  const [prvStatus, setPrvStatus] = useState('');
  const [internetConnection, setinternetConnection] = useState(true);
  const [statusChangeAlertVisible, setStatusChangeAlertVisible] = useState(false);
  const [prvS, setPrvS] = useState(null);
  const [allStatus, setallStatus] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  const [headerH, setHeaderH] = useState(0);
  const [buttonsH, setButtonsH] = useState(0);
  const [searchBarH, setSearchBarH] = useState(0);
  const [search, setSearch] = useState('');
  const [filteredStatus, setFilteredStatus] = useState([]);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [statusRejection, setStatusRejection] = useState(null);
  const {width: screenWidth, height: screenHeight} = useWindowDimensions();
  const isPortrait = orientation !== Varaitions.LANDSCAPE;
  const shortSide = Math.min(screenWidth, screenHeight);
  const longSide = Math.max(screenWidth, screenHeight);
  // Use longSide/shortSide for responsive width — they update immediately on rotation,
  // unlike screenWidth which lags behind HandleModeChange() causing layout issues.
  const responsiveWidth = isPortrait ? shortSide : longSide;
  const modalContentWidth = responsiveWidth * 0.95;
  const flatListMarginLeft = modalContentWidth * 0.025;
  // FlatList wrapper has marginLeft and marginRight, so actual available width is reduced.
  const actualFlatListWidth = modalContentWidth - 2 * flatListMarginLeft;
  // numColumns based on device type and orientation
  // Phone: 2 cols (portrait) / 3 cols (landscape)
  // Tablet: 3 cols (portrait) / 5 cols (landscape)
  const isPhone = shortSide < 600;
  const numColumns = isPhone
    ? (isPortrait ? 2 : 3)
    : (isPortrait ? 3 : 5);
  // Percentage width (not a pixel value derived from our own orientation/width
  // estimate) so each row's items always sum to exactly 100% of whatever the
  // FlatList actually renders at, regardless of any drift between our JS guess
  // at screen width and the real layout.
  const itemColumnWidth = `${100 / numColumns}%`;
  const flatListKey = `flatlist-${numColumns}`;

  const iconSizeValue = 24;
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
  useEffect(() => {
    Keyboard.dismiss();
    setKeyboardHeight(0);
  }, [orientation]);

  useEffect(() => {
    setSelectedStatus(status);
    setPrvStatus(prvS);
  }, [prvS, status]);

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, action) => {
    const updateWorkOrderFields = useWorkOrderListStore.getState().updateWorkOrderField;
    try {
      const updatedStatus = allStatus.find(it => it.status === newstatus);
      if (updatedStatus) {
        setSelectedStatus(updatedStatus.status);
        setPrvStatus(updatedStatus.status);
      }
      let res = null;
      if (action) {
        setLoading(true);

        if (updatedStatus?.complete_status == 1) {
          handleModal(!modalVisible);
          setLoading(false);
          handleCloseModal();
          EventRegister.emit(
            'EventListener for work order status change',
            newstatus,
          );
        } else {
          const gate = await ensureSignatureForStatus({ sono, targetStatus: newstatus, closeCurrentModal: handleModal });
          if (!gate.proceed) return;
          const onlineResp = await wostatusasync(sono, newstatus);
          if (onlineResp?.rejected) {
            reportStatusRejection(sono, onlineResp, gate, setStatusRejection);
            return;
          }
          const offlineResp = await updateOfflineStatus(sono, newstatus);
          res = internetConnection ? offlineResp : onlineResp;

          if (res?.success) {
            EventRegister.emit(
              'Wo status change',
              newstatus,
            );
            updateWorkOrderFields(assignmentId, 'status', newstatus);
            setPrvS(res?.data?.status);
            // handleWoStatusFun(res);
            saveUserInLocalStorageAsync(true, 'GOBACKHOME');
            saveUserInLocalStorageAsync(newstatus, 'PrevS');
            handleModal();
          }
        }
      }
    } catch (error) {
      console.error('WO status change failed:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const flag = await getUserFromStorageAsync('GOBACKHOME');
        const status = await getUserFromStorageAsync('PrevS');
        setPrvS(status ? status : jobStatus);
        if (status === 'COMPL' || status === 'Completed') {
          setStatusChangeAlertVisible(flag ? flag : statusChangeAlertVisible);
        }
      } catch (error) { }
    })();
  }, [jobStatus, prvS, statusChangeAlertVisible]);

  useEffect(() => {
    const fetchAllStatus = async () => {
      try {
        const data = await loadAllDropdownData();
        const sortedData = data?.allStatus?.sort((a, b) =>
          a?.status?.localeCompare(b?.status),
        );
        setallStatus(sortedData);
        setFilteredStatus(sortedData);
      } catch (err) { }
      finally {
        setIsDataLoaded(true);
      }
    };
    fetchAllStatus();
  }, []);

  const searchFilterFunction = text => {
    setSearch(text);
    const trimmedText = text.trim().toLowerCase();
    if (trimmedText.length === 0) {
      setFilteredStatus(allStatus);
      return;
    }
    const newData = allStatus.filter(item =>
      item.status?.toLowerCase().includes(trimmedText)
    );
    if (newData.length > 0) {
      setFilteredStatus(newData);
    } else {
      setFilteredStatus([]);
    }
  };

  const handleCloseModal = () => {
    handleStatusChange(prvS);
    handleModal();
  };

  
  if (!isDataLoaded) {
    return null;
  }

  const isValidSelectedStatus =
    !!prvStatus && filteredStatus.some(item => item?.status === prvStatus);
  const isChangeStatusDisabled = filteredStatus.length === 0 || loading || !isValidSelectedStatus;

  const renderStatusItem = ({ item }) => (
    <Pressable
      testID={workflow_modal_test_ids.workflow_status_update2_item(item?.status)}
      accessible={true}
      accessibilityLabel={workflow_modal_test_ids.workflow_status_update2_item(item?.status)}
      style={[styles.stauschangebtn, {width: itemColumnWidth}]}
      onPress={() => handleStatusChange(item?.status, false)}
      disabled={loading}
    >
      <View style={{flexDirection: 'row', width: '100%'}}>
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

  const renderEmptyList = () => {
    return <EmptyListView message={Strings.NO_DATA_FOUND} />;
  };

  const WoStatusModalHeader = ({ fontSize, iconSizeValue, onClose }) => {
    return (
      <>
      {/* <View style={styles.settingstxtView}> */}
        {/* <View style={styles.filterIconView}> */}
          {/* Title */}
          {/* <View style={styles.headerTextView}> */}
            {/* <CustomText */}
              {/* txtStyle={styles.headertext(fontSize)} */}
              {/* text={Strings.WORKORDERSTATUS} */}
            {/* /> */}
          {/* </View> */}

          {/* Close Button */}
          {/* <View> */}
            {/* <Pressable testID={modal_test_ids.update_work_order_2_status_modal_close} */}
              {/* accessible={true} */}
              {/* accessibilityLabel={modal_test_ids.update_work_order_2_status_modal_close} */}
              {/* hitSlop={{ top: 0, bottom: 10, left: 10, right: 10 }} */}
             {/* onPress={onClose}> */}
              {/* <CloseIcon width={iconSizeValue} height={iconSizeValue} /> */}
            {/* </Pressable> */}
          {/* </View> */}
        {/* </View> */}
      {/* </View> */}
      {/* The caller's onLayout wrapper measures this header's height. */}
      <ModalHeader
        title={Strings.WORKORDERSTATUS}
        numberOfLines={2}
        onClose={onClose}
        closeTestID={modal_test_ids.update_work_order_2_status_modal_close}
        closeIcon={<CloseIcon width={iconSizeValue} height={iconSizeValue} />}
        inset={{top: 5, horizontal: 0}}
        radius={5}
        style={styles.modalHeaderBar}
      />
      </>
    );
  };

  const WoStatusBottomButtons = ({ fontSize, loading, onCancel, onChangeStatus, disabled }) => {
    return (
      <Animated.View style={styles.fixedBottomButtons}>
     <DynamicButton
          testID={modal_test_ids.update_work_order_2_status_modal_cancel}
          accessible={true}
          accessibilityLabel={modal_test_ids.update_work_order_2_status_modal_cancel}
          title={'Cancel'}
          Icon={CloseRoundIcon}
          btnSizeValue={iconSizeValue}
          onPress={onCancel}
          disabled={loading}
        />

         <DynamicButton
          testID={modal_test_ids.update_work_order_2_status_modal_save}
          accessible={true}
          accessibilityLabel={modal_test_ids.update_work_order_2_status_modal_save}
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

  // Portrait keeps the original behavior unchanged: stay centered, shrink the available
  // space via marginBottom so the modal re-centers higher up.
  // Landscape (any platform) un-centers instead, so the modal top-aligns and moves up —
  // previously this only happened on iOS, leaving Android landscape stuck behind the keyboard.
  const isLandscapeKeyboardVisible = !isPortrait && keyboardHeight > 50;
  const modalBottomOffset = isPortrait ? keyboardHeight : 0;

  // Reduce max height when keyboard is visible to keep search bar in view.
  const keyboardAdjustment = keyboardHeight > 50 ? keyboardHeight : 0;
  const modalMaxHeight = isPortrait
    ? Math.max(100, Math.min(longSide * 0.80 - keyboardAdjustment, 750))
    : Math.max(100, Math.min(shortSide * 0.85 - keyboardAdjustment, 700));

  const fixedOverhead = headerH > 0 && buttonsH > 0
    ? headerH + buttonsH + searchBarH + 10
    : 190;
  const ESTIMATED_ROW_HEIGHT = 30; // logical pts; matches actual item height, prevents crop and blank space
  const numRows = Math.ceil(Math.max(filteredStatus.length, 1) / numColumns);
  const estimatedListH = numRows * ESTIMATED_ROW_HEIGHT + 16;
  const modalHeight = Math.min(estimatedListH + fixedOverhead, modalMaxHeight);

  return (
    <>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_status_update2_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_status_update2_backdrop}
          onPress={handleCloseModal} style={[styles.modalfirst,{paddingTop: insets.top}]}>
          <View style={[styles.centeredView(isLandscapeKeyboardVisible), {marginBottom: modalBottomOffset}]}>
            <TouchableWithoutFeedback>
              <View style={[styles.statusupdatemodalView(orientation), {height: modalHeight}]}>
                <View onLayout={e => setHeaderH(e.nativeEvent.layout.height)}>
                  <WoStatusModalHeader
                    fontSize={fontSize}
                    iconSizeValue={iconSizeValue}
                    onClose={handleCloseModal}
                  />
                </View>
                <View style={{flex: 1, minHeight: 0}}>
                  {allStatus?.length > 10 &&
                    <View onLayout={e => setSearchBarH(e.nativeEvent.layout.height)}>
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
                      contentContainerStyle={{paddingVertical: 8, flexGrow: 1}}
                      ListEmptyComponent={renderEmptyList}
                    />
                  </View>
                </View>
                <View onLayout={e => setButtonsH(e.nativeEvent.layout.height)}>
                  <WoStatusBottomButtons
                    fontSize={fontSize}
                    loading={loading}
                    onCancel={handleCloseModal}
                    onChangeStatus={() => handleStatusChange(prvStatus, true)}
                    disabled={isChangeStatusDisabled}
                  />
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
        <StatusChangeAlert
          props={async () => {
            setStatusChangeAlertVisible(false);
            await saveUserInLocalStorageAsync(false, 'GOBACKHOME');
            await removeUserFromStorageAsync('PrevS');
          }}
          props3={statusChangeAlertVisible}
          navigation={navigation}
          jobStatus={jobStatus}
          prvS={prvS}
        />
        <StatusUpdateFailedModal
          rejection={statusRejection}
          onClose={() => setStatusRejection(null)}
        />
      </Modal>
    </>
  );
};

export default WoStatusUpdateModal2;

const styles = StyleSheet.create({
  iconStyle: { paddingRight: 5, marginLeft: 10 },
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
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
    paddingHorizontal: 5,
  }),
  settingstxtView: {
    padding: 8,
    // backgroundColor: Colors.modalHeaderBg,
    // Cancel the card's paddingVertical so the red bar sits flush at the top.
    marginTop: -5,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  // The status list's height is computed from the measured header, so no
  // extra gap under the bar.
  modalHeaderBar: {
    marginBottom: 0,
  },
  statusupdatemodalView: orientation => ({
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
  headerTextView: {justifyContent: JustifyContentProps.SPACEEVENLY, flexShrink: 1},
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  fixedBottomButtons: {
    flexDirection: FlexProps.DIRECTIONROW,
    flexWrap: 'wrap',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    gap: scale(10),
    paddingVertical: 8,
  },
  actionButton: {
    width: 145,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginHorizontal: 8,
    backgroundColor:Colors.white
  },
  actionButtonContent: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
       justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  iconWrapper: {
    height: 28,
    width: 28,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop:2,
  },
  stauschangebtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 10,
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
  statusView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER
  }
});
