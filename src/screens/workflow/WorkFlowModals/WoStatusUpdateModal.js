import React, {useEffect, useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Text,
  ActivityIndicator,
  Animated,
  FlatList,
  useWindowDimensions,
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
import {Varaitions} from '../../../utils/constants';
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
import {KeyboardAvoidingView} from 'react-native-keyboard-controller';
import { ModalTestIds } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';

const WoStatusUpdateModal = ({
  modalVisible,
  handleModal,
  navigation,
  status,
  sono,
  handleNewStatusPush,
  handleWorkFlowHeaderModal,
  route,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const {woDetails,setWoDetails} = useTabData();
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


  const WFStatus = WorkOrderUseContext();
  let orientation = HandleModeChange();
  useEffect(() => {
    setSelectedStatus(status);
    setStatusUpdagte(status);
  }, [status]);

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

  const getWorkflowComplete = workflows => {
    return workflows.every(wkflw => wkflw.workflow_complete === 1);
  };

  const handleChangeStatusFun = async (newstatus, action) => {
    let res;

    if (action) {
      setLoading(true);

      if (newstatus === 'COMPL' || newstatus === 'Completed') {
        const count = await workFlowCount(sono);
        if (count === 0) {
          let res = null;
          if (internetConnection) {
            await updateOfflineStatus(sono, newstatus);
            res = {
              success: true,
              data: {wrk_ord_nbr: sono, status: newstatus},
              reason: '',
            };
          } else {
            res = await wostatusasync(sono, newstatus);
            await updateOfflineStatus(sono, newstatus);
          }

          if (res?.success) {
            handleNewStatusPush(res);
            handleModal(!modalVisible);
            handleWorkFlowHeaderModal();
          }
          setLoading(false);
        } else {
          handleCloseModal();
          handleWorkFlowHeaderModal();
          handleModal(!modalVisible);
          EventRegister.emit(
            'EventListener for work order status change',
            newstatus,
          );

          if (
            newstatus === 'COMPL' ||
            (newstatus === 'Completed' && WFStatus?.workFlowStatus === false)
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
        if (internetConnection) {
          await updateOfflineStatus(sono, newstatus);
          res = {
            success: true,
            data: {wrk_ord_nbr: MathTruncHandler(sono), status: newstatus},
            reason: '',
          };
        } else {
          res = await wostatusasync(sono, newstatus);
          await updateOfflineStatus(sono, newstatus);
        }

        if (res?.success) {
          EventRegister.emit(
            'Wo status change',
            newstatus,
          );
          setWoDetails({...woDetails, status: newstatus});
          handleNewStatusPush(res);
          handleModal(!modalVisible);
          handleWorkFlowHeaderModal();
        }
        setLoading(false);
      }
    }
  };


  useEffect(() => {
    if (modalVisible) {
      setSearch('');
      setFilteredStatus(allStatus);
      setSelectedStatus(status);
      setStatusUpdagte(status);
    }
  }, [modalVisible]);


  useEffect(() => {
    const getStatus = async () => {
      let res;
      if (WFStatus?.workFlowStatus === true) {
        res = await wostatusasync(sono, 'Completed');
        updateOfflineStatus(sono, 'Completed');
        if (res.success) {
          handleNewStatusPush(res);
          handleModal(!modalVisible);
          // handleWorkFlowHeaderModal();
        }
      }
    };
    getStatus();
  }, [WFStatus?.workFlowStatus]);

  useEffect(() => {
    const fetchAllStatus = async () => {
      try {
        const data = await loadAllDropdownData();
        const sortedData = data?.allStatus?.sort((a, b) =>
          a?.status?.localeCompare(b?.status),
        );
        setallStatus(sortedData || []);
        setFilteredStatus(sortedData || []);
      } catch (err) {
        console.log('Error fetching statuses:', err);
      } finally {
        setIsDataLoaded(true); // ✅ ensure always updated
      }
    };
    fetchAllStatus();
  }, []);

  const handleCloseModal = () => {
    handleStatusChange(status);
    handleModal();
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
            <TouchableOpacity testID={ModalTestIds.updateWoStatusModalClose} onPress={onClose}>
              <CloseIcon width={iconSizeValue} height={iconSizeValue} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };


  const renderStatusItem = ({ item }) => {
    return (
      <TouchableOpacity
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
            color: item?.color,
            fontFamily: FontsFamily.SOFIAPROMEDIUM,
            fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
            flexWrap: 'wrap'
            // flexShrink: 1,
          }}
        >
          {item?.status}
        </Text>
        </View>
      </TouchableOpacity>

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
        {/* Cancel Button */}
        <TouchableOpacity
          testID={ModalTestIds.updateWoStatusModalCancel}
          onPress={onCancel}
          disabled={loading}
          style={styles.actionButton}
        >
          <View style={styles.actionButtonContent}>
            <Text style={styles.changeStatusText(fontSize)}>Cancel</Text>
            <View style={styles.iconWrapper}>
              <CloseRoundIcon width={18} height={18} />
            </View>
          </View>
        </TouchableOpacity>

        {/* Change Status Button */}
        <TouchableOpacity
          testID={ModalTestIds.updateWoStatusModalSave}
          onPress={onChangeStatus}
          disabled={disabled}
          style={styles.actionButton}
        >
          <View style={styles.actionButtonContent}>
            {loading ? (
              <ActivityIndicator
                size="small"
                color={Colors.blue7}
                style={styles.iconWrapper}
              />
            ) : (
              <>
                <Text style={styles.changeStatusText(fontSize)}>Change Status</Text>
                <View style={styles.iconWrapper}>
                  <StatusIcon width={22} height={22} />
                </View>
              </>
            )}
          </View>
        </TouchableOpacity>

      </Animated.View>
    );
  };

  const isChangeStatusDisabled = filteredStatus.length === 0 || loading;

  return (
    <>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <KeyboardAvoidingView style={{flex:1}} behavior='height'>
        <TouchableOpacity onPress={handleCloseModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback>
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
                  <FlatList
                    key={flatListKey}
                    data={filteredStatus}
                    numColumns={numColumns}
                    keyExtractor={(item, index) => index.toString()}
                    contentContainerStyle={{
                      paddingBottom: 80,
                      flexGrow: 1,
                    }}
                    ListEmptyComponent={renderEmptyList}
                    renderItem={renderStatusItem}
                  />
                </View>
                <WoStatusBottomButtons
                  fontSize={fontSize}
                  loading={loading}
                  onCancel={handleCloseModal}
                  onChangeStatus={() => handleChangeStatusFun(statusUpdagte, true)}
                  disabled={isChangeStatusDisabled}
                />
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
        </KeyboardAvoidingView>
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
  statusupdatemodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    maxHeight: '90%',
    paddingVertical: 5,
    width:'95%',
    borderRadius: 5,
  }),
  changeStatusText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
  },
  headerTextView: {justifyContent: JustifyContentProps.SPACEEVENLY},
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  fixedBottomButtons: {
    position: 'absolute',
    bottom: 15,
    left: 0,
    right: 0,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
   alignItems:alignProps.ITEMSCENTER,
    borderColor: Colors.gray4,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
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
    backgroundColor: Colors.white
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
    justifyContent: JustifyContentProps.CONTENTCENTER,
   alignItems:alignProps.ITEMSCENTER,
    marginTop: 20
  },
  noDataText: {
    color: '#666',
    fontSize: 14
  },
  statusView: {
    flex: 1,
    justifyContent:JustifyContentProps.CONTENTCENTER,
    alignItems:alignProps.ITEMSCENTER,
  }
});
