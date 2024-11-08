import React, {useEffect, useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FontsFamily,
  LettersSpacing,
  IconSizes,
  FlexProps,
  alignProps,
  ModalPositions,
  JustifyContentProps,
  IconNames,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import {wostatusasync} from '../../../services/WorkOrderService';
const FilterMain = '../../../assets/Images/FilterAltFill.png';
import {EventRegister} from 'react-native-event-listeners';
import {updateOfflineStatus} from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import {useFontSize} from '../../../components/FontSizeContext';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import {getAllStatusFromdb} from '../../../sqlDatabase/LocalDbComponents/DbAllStatus';
import {selectAllStatus} from '../../equipment/components/EquipDropDownAPI';
import {HandleModeChange} from '../../../utils/OrientationChange';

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
  const [openStatus, setOpenStatus] = useState(false);
  const [inProgressStatus, setInProgressStatus] = useState(false);
  const [holdStatus, setHoldStatus] = useState(false);
  const [completedStatus, setCompletedStatus] = useState(false);
  const [prvStatus, setPrvStatus] = useState(status);
  const [allStatus, setallStatus] = useState([]);
  const [statusUpdagte, setStatusUpdagte] = useState('');
  const [internetConnection, setinternetConnection] = React.useState(true);
  const {handleWorkFlowModalOpen, dispatch} = WorkOrderUseContext();
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [loading, setLoading] = useState(false);

  const WFStatus = WorkOrderUseContext();
  let orientation = HandleModeChange();
  useEffect(() => {
    // setPrvStatus(status);
    // let open = false;
    // let inProgress = false;
    // let hold = false;
    // let completed = false;

    // switch (status) {
    //   case 'To Do':
    //     setPrvStatus('To Do');
    //     open = !open;
    //     break;
    //   case 'In Progress':
    //     setPrvStatus('In Progress');
    //     inProgress = !inProgress;
    //     break;
    //   case 'Hold':
    //     setPrvStatus('Hold');
    //     hold = !hold;
    //     break;
    //   case 'Completed':
    //     setPrvStatus('Completed');
    //     completed = !completed;
    //     break;
    //   default:
    //     break;
    // }

    // setOpenStatus(open);
    // setInProgressStatus(inProgress);
    // setHoldStatus(hold);
    // setCompletedStatus(completed);

    // const updatedStatus = allStatus?.find(it => it.status === status);

    // if (updatedStatus) {
    // Set the new status based on the selection
    setSelectedStatus(status);

    // setStatusUpdagte(updatedStatus.status);
    // setStatusUpdate(updatedStatus.status);
    // } else {
    //   console.error('Status not found!');
    // }
  }, [status]);

  NetInfo.fetch().then(state => {
    // setConnectionStatus(state.type);
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, action) => {
    const updatedStatus = allStatus.find(it => it.status === newstatus);

    if (updatedStatus) {
      // Set the new status based on the selection
      setSelectedStatus(updatedStatus.status);

      setStatusUpdagte(updatedStatus.status);
      // setStatusUpdate(updatedStatus.status);
    } else {
      console.error('Status not found!');
    }
    // setSelectedStatus(newstatus);
    // let res = null;
    // let open = false;
    // let inProgress = false;
    // let hold = false;
    // let completed = false;
    // let statusUpdate = '';
    // switch (newstatus) {
    //   case 'To Do':
    //     statusUpdate = 'To Do';
    //     // setPrvStatus('To Do');
    //     open = !open;
    //     break;
    //   case 'In Progress':
    //     statusUpdate = 'In Progress';
    //     // setPrvStatus('In Progress');
    //     inProgress = !inProgress;
    //     break;
    //   case 'Hold':
    //     statusUpdate = 'Hold';
    //     // setPrvStatus('Hold');
    //     hold = !hold;
    //     break;
    //   case 'Completed':
    //     statusUpdate = 'Completed';
    //     // setPrvStatus('Completed');
    //     completed = !completed;
    //     break;
    //   default:
    //     break;
    // }

    // setOpenStatus(open);
    // setInProgressStatus(inProgress);
    // setHoldStatus(hold);
    // setCompletedStatus(completed);
    // setStatusUpdagte(newstatus);
  };

  const handleChangeStatusFun = async (newstatus, action) => {
    if (action) {
      setLoading(true);
      if (newstatus === 'COMPL') {
        handleCloseModal();
        handleWorkFlowHeaderModal();
        handleModal(!modalVisible);
        EventRegister.emit(
          'EventListener for work order status change',
          newstatus,
        );

        if (newstatus === 'COMPL' && WFStatus?.workFlowStatus === false) {
          SubNavigation({
            to: Strings.WORKFLOW,
            navigation: navigation,
          });
          handleWorkFlowModalOpen();
        }
      }
      let res;
      if (newstatus !== 'COMPL') {
        if (internetConnection) {
          await updateOfflineStatus(sono, newstatus);
          res = {
            success: true,
            data: {wrk_ord_nbr: sono, status: newstatus},
            reason: '',
          };
        } else {
          res = await wostatusasync(sono, newstatus);
          updateOfflineStatus(sono, newstatus);
        }

        if (res?.success) {
          handleNewStatusPush(res);
          handleModal(!modalVisible);
          handleWorkFlowHeaderModal();
          setLoading(false);
        }
      }
    }
  };

  useEffect(() => {
    const getStatus = async () => {
      let res;
      if (WFStatus?.workFlowStatus === true) {
        res = await wostatusasync(sono, 'Completed');
        updateOfflineStatus(sono, 'Completed');
        if (res.success) {
          handleNewStatusPush(res);
          handleModal(!modalVisible);
          handleWorkFlowHeaderModal();
        }
      }
    };
    getStatus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [WFStatus?.workFlowStatus]);

  useEffect(() => {
    const fetchAllStatus = async () => {
      try {
        const data = await selectAllStatus();

        setallStatus(data);
      } catch (err) {
        console.error('Failed to fetch statuses:', err);
        // setError(err);
      }
    };

    fetchAllStatus();
  }, []);

  const handleCloseModal = () => {
    handleStatusChange(status);
    handleModal();
  };
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <TouchableOpacity onPress={handleCloseModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.statusupdatemodalView}>
              <View style={styles.statusupdatemodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    {/* <View>
                      <Image
                        style={styles.filterIcon(iconSize)}
                        source={require(FilterMain)}
                        color={Colors.shadow}
                      />
                    </View> */}
                    <View style={styles.headerTextView}>
                      <CustomText
                        txtStyle={styles.headertext(fontSize)}
                        text={Strings.WORKORDERSTATUS}
                      />
                    </View>
                    <View style={styles.handleModalstyle}>
                      <TouchableOpacity style={{}} onPress={handleCloseModal} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={increaseIconSize(
                            IconSizes.LITTLESMALL,
                            iconSize,
                          )}
                          style={styles.closeIcon}
                          color={Colors.shadow}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  {/* <View
                    style={[
                      styles.bottomLine,
                      {borderBottomColor: Colors.searchbgColor},
                    ]}
                  /> */}
                </View>

                {/* <View style={styles.statusView}>
                  <TouchableOpacity onPress={() => handleStatusChange('To Do')}>
                    <View style={styles.rowStyle}>
                      <Icon
                        name={!openStatus ? 'ellipse-outline' : 'ellipse'}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black}
                        style={styles.iconStyle}
                      />
                      <Text>To Do</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStatusChange('In Progress')}>
                    <View style={styles.rowStyle}>
                      <Icon
                        name={!inProgressStatus ? 'ellipse-outline' : 'ellipse'}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black}
                        style={styles.iconStyle}
                      />
                      <Text>In Progress</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => handleStatusChange('Hold')}>
                    <View style={styles.rowStyle}>
                      <Icon
                        name={!holdStatus ? 'ellipse-outline' : 'ellipse'}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black}
                        style={styles.iconStyle}
                      />
                      <Text>Hold</Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStatusChange('Completed')}>
                    <View style={styles.rowStyle}>
                      <Icon
                        name={!completedStatus ? 'ellipse-outline' : 'ellipse'}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black}
                        style={styles.iconStyle}
                      />
                      <Text>Completed</Text>
                    </View>
                  </TouchableOpacity>
                </View> */}

                <View
                  style={{
                    flexDirection: 'row', // Align items horizontally
                    flexWrap: 'wrap',
                  }}>
                  {allStatus?.map(item => (
                    // <View>
                    //   <TouchableOpacity
                    //     style={{
                    //       flexDirection: 'row', // Ensure icons and text are in a row
                    //       alignItems: 'center', // Vertically align icons and text
                    //       marginHorizontal: 10, // Add spacing between items
                    //       marginVertical: 5,
                    //     }}
                    //     onPress={() => handleStatusChange(item?.status)}>
                    //     <Icon
                    //       // name={!openStatus ? 'ellipse-outline' : 'ellipse'}
                    //       name={
                    //         selectedStatus === item.status
                    //           ? 'ellipse'
                    //           : 'ellipse-outline'
                    //       }
                    //       size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    //       color={Colors.black}
                    //       style={styles.iconStyle}
                    //     />
                    //     <Text style={{width: 90}}>{item.status}</Text>
                    //   </TouchableOpacity>
                    // </View>
                    <View pointerEvents={loading ? 'none' : 'auto'}>
                      <TouchableOpacity
                        style={{
                          flexDirection: 'row', // Ensure icons and text are in a row
                          alignItems: 'center', // Vertically align icons and text
                          marginHorizontal: 10, // Add spacing between items
                          marginVertical: 5,
                        }}
                        onPress={() => handleStatusChange(item?.status)}>
                        <Icon
                          name={
                            selectedStatus === item.status
                              ? 'ellipse'
                              : 'ellipse-outline'
                          }
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          color={Colors.black}
                          style={styles.iconStyle}
                        />
                        <Text style={{width: 90}}>{item.status}</Text>
                      </TouchableOpacity>
                    </View>
                  ))}
                </View>

                <View style={styles.changeStautsTopView}>
                  <View style={styles.changeStatusmidView}>
                    <TouchableOpacity onPress={handleCloseModal}>
                      <View>
                        <View style={styles.cancelView}>
                          <View style={styles.rowStyle}>
                            <Text style={styles.cancelTxt}>Cancel</Text>
                            <Icon
                              name={IconNames.CLOSE}
                              size={increaseIconSize(
                                IconSizes.LITTLESMALL,
                                iconSize,
                              )}
                              style={styles.closebtn}
                              // color={Colors.gray4}
                            />
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() =>
                        handleChangeStatusFun(statusUpdagte, true)
                      }>
                      <View style={styles.changestatussubview}>
                        <View style={styles.rowStyle}>
                          {loading ? (
                            <ActivityIndicator
                              size="small"
                              color={Colors.blue7}
                            />
                          ) : (
                            <View style={{flexDirection: 'row'}}>
                              <Text style={styles.changeStatusText}>
                                Change Status
                              </Text>
                              <Image
                                source={require('../../../assets/Images/update.png')}
                                style={{
                                  height: 15,
                                  width: 15,
                                  marginTop: 3,
                                  marginLeft: 4,
                                }}
                              />
                            </View>
                          )}
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default WoStatusUpdateModal;

const styles = StyleSheet.create({
  statusView: {
    // alignItems: 'flex-end',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginLeft: (WINDOWWIDTH * 10) / 100,
    // alignItems: alignProps.ITEMSCENTER,
    // marginRight: 60,
  },
  iconStyle: {paddingRight: 5, marginLeft: 10},
  closeIcon: {borderRadius: 5},
  rowStyle: {flexDirection: FlexProps.DIRECTIONROW},
  handleModalstyle: {
    // marginRight: 40,
    backgroundColor: '#d2d6d3',
    borderRadius: 250,
    width: 22,
    height: 22,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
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
    // paddingHorizontal: 18,
    alignSelf: JustifyContentProps.CONTENTCENTER,
  }),
  cancelView: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 90,
    borderRadius: 8,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: 'black',
  },

  settingstxtView: {
    padding: 8,
  },
  cancelTxt: {fontWeight: 'bold', fontSize: 14, color: Colors.grey35},
  statusupdatemodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    paddingBottom: 10,
    // width: (WINDOWWIDTH * 90) / 100,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 90) / 100
        : (WINDOWWIDTH * 90) / 100,
    // margin: 25,
    borderRadius: 5,
  }),
  closebtn: {
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 2,
  },

  changeStatusText: {fontWeight: 'bold', fontSize: 14, color: Colors.grey35},
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
  },
  bottomLine: {
    borderBottomWidth: 3,
    marginLeft: 3,
    marginBottom: 3,
    width: 246,
    marginTop: 4,
  },

  text: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 37,
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
  },
  headerTextView: {justifyContent: JustifyContentProps.SPACEBETWEEN},
  filterIcon: iconSize => ({
    marginTop: 3,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // alignItems: alignProps.ITEMSCENTER,
  },
  changeStautsTopView: {
    marginTop: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeStatusmidView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  changestatussubview: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 138,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    marginLeft: 18,
    borderWidth: 1,
    borderColor: Colors.black,
  },
});
