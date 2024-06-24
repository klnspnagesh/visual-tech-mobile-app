import React, {useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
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
import {Status} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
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
  // console.log('Logger99 prvS', prvS);
  // console.log('Logger99 prvStatus', prvStatus);
  // console.log('Logger99 params', params.jobStatus);

  React.useEffect(() => {
    setPrvStatus(prvS);

    let open = false;
    let inProgress = false;
    let hold = false;
    let completed = false;

    switch (prvS) {
      case 'To Do':
        setPrvStatus('To Do');
        open = !open;
        break;
      case 'In Progress':
        setPrvStatus('In Progress');
        inProgress = !inProgress;
        break;
      case 'Hold':
        setPrvStatus('Hold');
        hold = !hold;
        break;
      case 'Completed':
        setPrvStatus('Completed');
        completed = !completed;
        break;
      default:
        break;
    }

    setOpenStatus(open);
    setInProgressStatus(inProgress);
    setHoldStatus(hold);
    setCompletedStatus(completed);
  }, [prvS]);

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, action) => {
    let res = null;
    let open = false;
    let inProgress = false;
    let hold = false;
    let completed = false;

    switch (newstatus) {
      case 'To Do':
        setPrvStatus('To Do');
        open = !open;
        break;
      case 'In Progress':
        setPrvStatus('In Progress');
        inProgress = !inProgress;
        break;
      case 'Hold':
        setPrvStatus('Hold');
        hold = !hold;
        break;
      case 'Completed':
        setPrvStatus('Completed');
        completed = !completed;
        break;
      default:
        break;
    }

    setOpenStatus(open);
    setInProgressStatus(inProgress);
    setHoldStatus(hold);
    setCompletedStatus(completed);
    if (action) {
      if (newstatus === 'Completed') {
        handleModal(!modalVisible);
        handleCloseModal();
        EventRegister.emit(
          'EventListener for work order status change',
          newstatus,
        );
      }

      if (newstatus !== 'Completed') {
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
        if (status === 'Completed') {
          setStatusChangeAlertVisible(flag ? flag : statusChangeAlertVisible);
        }
      } catch (error) {}
    })();
  }, [params?.jobStatus, prvS, statusChangeAlertVisible]);

  const handleCloseModal = () => {
    handleStatusChange(prvS);
    handleModal();
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <TouchableOpacity onPress={handleCloseModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.statusupdatemodalView}>
              <View style={styles.statusupdatemodalView}>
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

                <View style={styles.statusView}>
                  <TouchableOpacity onPress={() => handleStatusChange('To Do')}>
                    <View style={styles.rowStyle}>
                      <Icon
                        name={!openStatus ? 'ellipse-outline' : 'ellipse'}
                        size={increaseIconSize(IconSizes.SMALL, iconSize)}
                        color={Colors.black}
                        style={styles.iconStyle}
                      />
                      <Text style={styles.textStyle(fontSize)}>To Do</Text>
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
                      <Text style={styles.textStyle(fontSize)}>
                        In Progress
                      </Text>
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
                      <Text style={styles.textStyle(fontSize)}>Hold</Text>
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
                      <Text style={styles.textStyle(fontSize)}>Completed</Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={styles.changeStautsTopView}>
                  <View style={styles.changeStatusmidView}>
                    <TouchableOpacity onPress={handleCloseModal}>
                      <View>
                        <View style={styles.cancelView}>
                          <View style={styles.rowStyle}>
                            <Text style={styles.cancelTxt(fontSize)}>
                              Cancel
                            </Text>
                            <View
                              style={{
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}>
                              <Icon
                                name={IconNames.CLOSE}
                                size={increaseIconSize(
                                  IconSizes.SEMISMALL,
                                  iconSize,
                                )}
                                style={styles.closebtn}
                                // color={Colors.gray4}
                              />
                            </View>
                            {/* <Icon
                              name={IconNames.CLOSE}
                              size={increaseIconSize(
                                IconSizes.LITTLESMALL,
                                iconSize,
                              )}
                              style={styles.closebtn}
                              // color={Colors.gray4}
                            /> */}
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => handleStatusChange(prvStatus, true)}>
                      <View style={styles.changestatussubview}>
                        <View style={styles.rowStyle}>
                          <Text style={styles.changeStatusText(fontSize)}>
                            Change Status
                          </Text>
                          <Image
                            source={require('../../../assets/Images/update.png')}
                            style={{
                              height: increaseIconSize(
                                IconSizes.SMALL,
                                iconSize,
                              ),
                              width: increaseIconSize(
                                IconSizes.SMALL,
                                iconSize,
                              ),
                              marginTop: 2,
                              marginLeft: 4,
                            }}
                          />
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
      </Modal>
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
    </View>
  );
};

export default WoStatusUpdateModal2;

const styles = StyleSheet.create({
  statusView: {
    marginLeft: 40,
    marginTop: 5,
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
    width: 90,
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
  cancelTxt: fontSize => ({
    fontWeight: 'bold',
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.grey35,
  }),
  statusupdatemodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    width: 280,
    borderRadius: 3,
  },
  closebtn: {
    borderRadius: 5,
    paddingHorizontal: 3,
    // marginLeft: 8,
    marginTop: 3,
  },

  changeStatusText: fontSize => ({
    fontWeight: 'bold',
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    color: Colors.grey35,
  }),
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
  changeStautsTopView: {marginTop: 5},
  changeStatusmidView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
    marginTop: 5,
  },
  changestatussubview: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 153,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.black,
  },
  textStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
  }),
});
