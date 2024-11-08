import React, {useState} from 'react';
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
  AttachmentDimensions,
  increaseIconSize,
  increaseFontSize,
  FontsValues,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
import {wostatusasync} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import {updateOfflineStatus} from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import StatusChangeAlert from './StatusChangeAlert';
import {
  getUserFromStorageAsync,
  removeUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import {
  Status,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import {getAllStatusFromdb} from '../../../sqlDatabase/LocalDbComponents/DbAllStatus';
import {selectAllStatus} from '../../equipment/components/EquipDropDownAPI';
import {HandleModeChange} from '../../../utils/OrientationChange';
const FilterMain = '../../../assets/Images/Overlay_Close.png';

const WoStatusUpdateModal2 = ({
  modalVisible,
  handleModal,
  navigation,
  params,
  handleWoStatusFun,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [openStatus, setOpenStatus] = useState(false);
  const [inProgressStatus, setInProgressStatus] = useState(false);
  const [holdStatus, setHoldStatus] = useState(false);
  const [completedStatus, setCompletedStatus] = useState(false);
  const [prvStatus, setPrvStatus] = useState('');
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [statusChangeAlertVisible, setStatusChangeAlertVisible] =
    React.useState(false);
  const [prvS, setPrvS] = useState(null);
  const [allStatus, setallStatus] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  let orientation = HandleModeChange();
  React.useEffect(() => {
    setSelectedStatus(prvS);
    // setPrvStatus(prvS);

    // let open = false;
    // let inProgress = false;
    // let hold = false;
    // let completed = false;

    // switch (prvS) {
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
  }, [prvS]);

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, action) => {
    const updatedStatus = allStatus.find(it => it.status === newstatus);

    if (updatedStatus) {
      // Set the new status based on the selection
      setSelectedStatus(updatedStatus.status);
      setPrvStatus(updatedStatus.status);
      // setStatusUpdagte(updatedStatus.status);
      // setStatusUpdate(updatedStatus.status);
    } else {
      console.error('Status not found!');
    }
    let res = null;
    // let open = false;
    // let inProgress = false;
    // let hold = false;
    // let completed = false;

    // switch (newstatus) {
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

    if (action) {
      setLoading(true);
      if (newstatus === 'COMPL') {
        handleModal(!modalVisible);
        handleCloseModal();
        EventRegister.emit(
          'EventListener for work order status change',
          newstatus,
        );
      }

      if (newstatus !== 'COMPL') {
        if (internetConnection) {
          await updateOfflineStatus(params?.sono, newstatus);
          res = {
            success: true,
            data: {wrk_ord_nbr: params?.sono, status: newstatus},
            reason: '',
          };
        } else {
          res = await wostatusasync(params?.sono, newstatus);
          updateOfflineStatus(params?.sono, newstatus);
        }

        if (res?.success) {
          setPrvS(res?.data?.status);
          handleModal(!modalVisible);
          handleWoStatusFun(res);
          saveUserInLocalStorageAsync(true, 'GOBACKHOME');
          saveUserInLocalStorageAsync(newstatus, 'PrevS');
          setLoading(false);
        }
      }
    }
  };

  React.useEffect(() => {
    (async () => {
      try {
        const flag = await getUserFromStorageAsync('GOBACKHOME');
        const status = await getUserFromStorageAsync('PrevS');
        setPrvS(status ? status : params?.jobStatus);
        if (status === 'COMPL') {
          setStatusChangeAlertVisible(flag ? flag : statusChangeAlertVisible);
        }
      } catch (error) {}
    })();
  }, [params?.jobStatus, prvS, statusChangeAlertVisible]);

  React.useEffect(() => {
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
    handleStatusChange(prvS);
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
            <TouchableWithoutFeedback
              style={styles.statusupdatemodalView(orientation)}>
              <View style={styles.statusupdatemodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View>
                      <CustomText
                        txtStyle={styles.headertext(fontSize)}
                        text={Strings.WORKORDERSTATUS}
                      />
                    </View>
                    <View>
                      <TouchableOpacity style={{}} onPress={handleCloseModal}>
                        <Image
                          style={{
                            height: increaseIconSize(IconSizes.SMALL, iconSize),
                            width: increaseIconSize(IconSizes.SMALL, iconSize),
                          }}
                          source={require(FilterMain)}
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
                    onPress={() => handleStatusChange('In Progress')}
                    style={{marginTop: 5}}>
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

                  <TouchableOpacity
                    onPress={() => handleStatusChange('Hold')}
                    style={{marginTop: 5}}>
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
                    style={{marginTop: 5}}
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
                  pointerEvents={loading ? 'none' : 'auto'}
                  style={{
                    flexDirection: 'row', // Align items horizontally
                    flexWrap: 'wrap',
                  }}>
                  {allStatus?.map(item => (
                    <View>
                      <TouchableOpacity
                        style={{
                          flexDirection: 'row', // Ensure icons and text are in a row
                          alignItems: 'center', // Vertically align icons and text
                          marginHorizontal: 10, // Add spacing between items
                          marginVertical: 5,
                        }}
                        onPress={() => handleStatusChange(item?.status)}>
                        <Icon
                          // name={!openStatus ? 'ellipse-outline' : 'ellipse'}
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
                  {/* {allStatus?.map(item => (
                    <View style={styles.rowStyle}>
                      <Icon
                        name={!openStatus ? 'ellipse-outline' : 'ellipse'}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black}
                        style={styles.iconStyle}
                      />
                      <Text>{item.status}</Text>
                    </View>
                  ))} */}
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
                      onPress={() => handleStatusChange(prvStatus, true)}>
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
                  <View style={{marginBottom: 10}}></View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
        <StatusChangeAlert
        props={async () => {
          setStatusChangeAlertVisible(false);
          await saveUserInLocalStorageAsync(false, 'GOBACKHOME');
          await removeUserFromStorageAsync('PrevS');
        }}
        props3={statusChangeAlertVisible}
        navigation={navigation}
        params={params}
        prvS={prvS}
      />
      </Modal>
      
    </View>
  );
};

export default WoStatusUpdateModal2;

const styles = StyleSheet.create({
  statusView: {
    marginLeft: 40,
    // marginTop: 5,
    // alignItems: 'center',
    // justifyContent: 'center',
    // marginRight: 60,
  },
  filterMainimg: {
    marginTop: 2,
    marginRight: 20,
    // resizeMode: AttachmentDimensions.AttachmentDimensions,
    width: 30,
    height: 30,
  },
  iconStyle: {paddingRight: 5, marginLeft: 10},
  closeIcon: {borderRadius: 5},
  rowStyle: {flexDirection: FlexProps.DIRECTIONROW},
  handleModalstyle: {
    backgroundColor: '#d2d6d3',
    borderRadius: 250,
    width: 18,
    height: 18,
    marginTop: 2,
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
    paddingHorizontal: 5,
    // paddingEnd: 80,
  }),
  cancelView: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 80,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: 'black',
  },

  settingstxtView: {
    // padding: 8,
    // flex: 1,
    marginTop: 5,
    paddingHorizontal: 10,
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
  headerTextView: {justifyContent: JustifyContentProps.SPACEEVENLY},
  filterIcon: {
    marginTop: 3,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterIconView: {
    // flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
  },
  changeStautsTopView: {
    marginTop: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeStatusmidView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    marginTop: 5,
  },
  changestatussubview: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 145,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 18,
    borderColor: Colors.black,
  },
});
