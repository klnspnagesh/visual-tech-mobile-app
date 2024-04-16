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

const WoStatusUpdateModal2 = ({
  modalVisible,
  handleModal,
  navigation,
  params,
  handleWoStatusFun,
}) => {
  const [openStatus, setOpenStatus] = useState(false);
  const [inProgressStatus, setInProgressStatus] = useState(false);
  const [holdStatus, setHoldStatus] = useState(false);
  const [completedStatus, setCompletedStatus] = useState(false);
  const [prvStatus, setPrvStatus] = useState(params?.jobStatus);
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [statusChangeAlertVisible, setStatusChangeAlertVisible] =
    React.useState(false);
  const [prvS, setPrvS] = useState(null);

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
        setPrvS(status ? status : prvS);
        setStatusChangeAlertVisible(flag ? flag : statusChangeAlertVisible);
      } catch (error) {}
    })();
  }, [prvS, statusChangeAlertVisible]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <TouchableOpacity onPress={handleModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.statusupdatemodalView}>
              <View style={styles.statusupdatemodalView}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View>
                      <CustomText
                        txtStyle={styles.headertext}
                        text={Strings.WORKORDERSTATUS}
                      />
                    </View>
                    <View style={styles.handleModalstyle}>
                      <TouchableOpacity style={{}} onPress={handleModal}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={15}
                          style={styles.closeIcon}
                          color={Colors.shadow}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.bottomLine,
                      {borderBottomColor: Colors.searchbgColor},
                    ]}
                  />
                </View>

                <View style={styles.statusView}>
                  <TouchableOpacity onPress={() => handleStatusChange('To Do')}>
                    <View style={styles.rowStyle}>
                      <Text>To Do</Text>
                      <Icon
                        name={!openStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={styles.iconStyle}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStatusChange('In Progress')}>
                    <View style={styles.rowStyle}>
                      <Text>In Progress</Text>
                      <Icon
                        name={!inProgressStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={styles.iconStyle}
                      />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => handleStatusChange('Hold')}>
                    <View style={styles.rowStyle}>
                      <Text>Hold</Text>
                      <Icon
                        name={!holdStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={styles.iconStyle}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStatusChange('Completed')}>
                    <View style={styles.rowStyle}>
                      <Text>Completed</Text>
                      <Icon
                        name={!completedStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={styles.iconStyle}
                      />
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={styles.changeStautsTopView}>
                  <View style={styles.changeStatusmidView}>
                    <TouchableOpacity
                      onPress={() => handleStatusChange(prvStatus, true)}>
                      <View style={styles.changestatussubview}>
                        <View style={styles.rowStyle}>
                          <Text style={styles.changeStatusText}>
                            Change Status
                          </Text>
                          <Image
                            source={require('../../../assets/Images/update.png')}
                            style={ToggleSwitchStyles.statusChange}
                          />
                        </View>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleModal}>
                      <View>
                        <View style={styles.cancelView}>
                          <View style={styles.rowStyle}>
                            <Text style={styles.cancelTxt}>Cancel</Text>
                            <Icon
                              name={IconNames.CLOSE}
                              size={15}
                              style={styles.closebtn}
                              // color={Colors.gray4}
                            />
                          </View>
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
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    marginRight: 60,
  },
  iconStyle: {paddingRight: 5, marginLeft: 10},
  closeIcon: {borderRadius: 5},
  rowStyle: {flexDirection: FlexProps.DIRECTIONROW},
  handleModalstyle: {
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
  headertext: {
    fontSize: 17,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 5,
    paddingEnd: 80,
  },
  cancelView: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 95,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: 'black',
  },

  settingstxtView: {
    padding: 8,
  },
  cancelTxt: {fontWeight: 'bold', fontSize: 14},
  statusupdatemodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 200,
    width: 280,
    borderRadius: 5,
  },
  closebtn: {
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 2,
  },

  changeStatusText: {fontWeight: 'bold', fontSize: 14},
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
    flexDirection: FlexProps.DIRECTIONROW,
  },
  changeStautsTopView: {marginTop: 10},
  changeStatusmidView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 5,
  },
  changestatussubview: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 155,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.black,
  },
});
