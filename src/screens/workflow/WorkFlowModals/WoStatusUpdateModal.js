import React, {useEffect, useState} from 'react';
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
  Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  LettersSpacing,
  IconSizes,
  FlexProps,
  ModalPositions,
  JustifyContentProps,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
  SearchDimensions,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {wostatusasync} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import {updateOfflineStatus} from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import {useFontSize} from '../../../components/FontSizeContext';
import {tempDepartStatus, Varaitions} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {loadAllDropdownData} from '../../equipment/components/EquipDropDownAPI';
import {HandleModeChange} from '../../../utils/OrientationChange';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import StatusIcon from '../../../assets/Images/Status.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import {workFlowCount} from '../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import Search from '../../workorder/search/Search';
import { modal_test_ids } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { moderateScale, scale } from '../../../utils/Responsive';
import DynamicButton from '../../../components/DynamicButton';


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
  const {fontSize, iconSize} = useFontSize();
  const [allStatus, setallStatus] = useState([]);
  const [statusUpdagte, setStatusUpdagte] = useState('');
  const [internetConnection, setinternetConnection] = React.useState(true);
  const {handleWorkFlowModalOpen} = WorkOrderUseContext();
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const [containerHeight, setContainerHeight] = useState(0);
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

  const {width: screenWidth} = useWindowDimensions();
  const ITEM_WIDTH = 120;
  const ITEM_MARGIN = 10;
  const numColumns = Math.floor(screenWidth / (ITEM_WIDTH + ITEM_MARGIN * 5));
  const flatListKey = `flatlist-${numColumns}`;

  const iconSizeValue = increaseIconSize(24, iconSize);

  const handleLayout = e => {
    const {height} = e.nativeEvent.layout;
    if (height !== containerHeight) {
      setContainerHeight(height);
    }
  };


  let orientation = HandleModeChange();

  useEffect(() => {
    Keyboard.dismiss();
    setKeyboardHeight(0);
    setSelectedStatus(status);
    setStatusUpdagte(status);
  }, [orientation, status]);



  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, statusColor) => {
    const updatedStatus = allStatus.find(it => it.status === newstatus);
    if (updatedStatus) {
      setSelectedStatus(updatedStatus.status);
      setStatusUpdagte(updatedStatus.status);
    } else {
    }
  };

  const handleChangeStatusFun = async (newstatus, action) => {
    if(status == 'Departed'){
      handleNewStatusPush(newstatus, assignmentId)
      return
    }
    let res;
    const matchedStatus = allStatus?.find(i => i?.status === newstatus)?.complete_status
    if (action) {
      setLoading(true);

      if (matchedStatus == 1) {
        const count = await workFlowCount(sono);
        if (count === 0) {
          let res = null;
            const onlineResp = await wostatusasync(sono, newstatus);
            const offlineResp = await updateOfflineStatus(sono, newstatus);
            res = internetConnection ? offlineResp : onlineResp;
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
          res = internetConnection ? offlineResp : onlineResp;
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
const ALLOWED_STATUSES = [
  'PSEARCH',
  'COMPL',
  'QUOTEC',
  'MANAGER',
  'CONT',
  'ACCTG',
  'INST',
  'REVIEW',
];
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
        style={styles.stauschangebtn}
        onPress={() => handleStatusChange(item?.status, item?.color)}
        disabled={loading}
      >
        <View style={{flexDirection:'row'}}>
        <Icon
          name={selectedStatus === item.status ? 'ellipse' : 'ellipse-outline'}
          size={increaseIconSize(IconSizes.SMALL, iconSize)}
          color={Colors.black}
          style={styles.iconStyle}
        />
        <Text
          style={{
             width: 100,
            color: item?.color?.length > 0 ? item?.color : Colors.STATUS_DEFAULT_COLOR,
            fontFamily: FontsFamily.SOFIAPROMEDIUM,
            fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
            flexWrap: 'wrap'
            // flexShrink: 1,
          }}
        >
          {item?.status}
        </Text>
        </View>
      </Pressable>

    );
  };


  const renderEmptyList = () => {
    return (
      <View style={styles.noDataFoundView}>
        <Text style={styles.noDataText}>No data found</Text>
      </View>
    );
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

  const isChangeStatusDisabled = filteredStatus.length === 0 || loading;


  const isPortrait = orientation !== Varaitions.LANDSCAPE;
  // Only un-center (let the modal move up) on iOS landscape while the keyboard is visible
  const isIosLandscape = Platform.OS === 'ios' && !isPortrait && keyboardHeight > 0;
  const modalBottomOffset = isPortrait ? keyboardHeight : 0;
  return (
    <>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <Pressable onPress={handleCloseModal} style={styles.modalfirst}>
          <View style={[styles.centeredView(isIosLandscape), {marginBottom: modalBottomOffset}]}>
            <TouchableWithoutFeedback>
              <View style={{marginTop: scale(10)}}>
              <View style={styles.statusupdatemodalView(orientation)}>
                <WoStatusModalHeader
                  fontSize={fontSize}
                  iconSizeValue={iconSizeValue}
                  onClose={handleCloseModal}
                />
                <View
                  onLayout={handleLayout}
                  style={{
                    maxHeight:
                      orientation === Varaitions.LANDSCAPE ? '70%' : '85%',
                    height: 'auto',
                  }}>
                  {allStatus?.length > 10 &&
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
                  }
                  <View style={{ flexShrink: 1 }}>
                    <FlatList
                      key={flatListKey}
                      data={filteredStatus}
                      numColumns={numColumns}
                      keyExtractor={(item, index) => index.toString()}
                      renderItem={renderStatusItem}
                      contentContainerStyle={{
                        paddingBottom: 16,
                        flexGrow: 1,
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                      ListEmptyComponent={renderEmptyList}
                    />
                  <WoStatusBottomButtons
                  fontSize={fontSize}
                  loading={loading}
                  onCancel={handleCloseModal}
                  onChangeStatus={() => handleChangeStatusFun(statusUpdagte, true)}
                  disabled={isChangeStatusDisabled}
                />
                    </View>

                  </View>

              </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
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
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 5,
  }),
  settingstxtView: {
    padding: 8,
  },
  statusupdatemodalView: () => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    maxHeight: '90%',
    paddingVertical: 5,
    width: '95%',
    borderRadius: 5,
  }),
  changeStatusText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  centeredView: isIosLandscape => ({
    flex: 1,
    // Centering is disabled on iOS landscape so the keyboard offset can push the modal up
    justifyContent: isIosLandscape ? undefined : JustifyContentProps.CONTENTCENTER,
    alignItems: isIosLandscape ? undefined : JustifyContentProps.CONTENTCENTER,
  }),
  headerTextView: {justifyContent: JustifyContentProps.SPACEEVENLY},
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  fixedBottomButtons: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
    gap:scale(10)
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 15,
    height: 42,
    marginTop: 2,
  },
noDataFoundView: {
  flex: 1,
  justifyContent: 'center',
  alignItems: 'center',
  width: '100%',
},
  noDataText: {
    textAlign:'center',
    fontFamily:FontsFamily.SOFIAPROREGULAR
  },
});
