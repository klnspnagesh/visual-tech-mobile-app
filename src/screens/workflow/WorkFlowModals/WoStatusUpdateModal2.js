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
  ScrollView,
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
  increaseIconSize,
  increaseFontSize,
  FontsValues,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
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
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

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
    setPrvStatus(prvS);
  }, [prvS]);

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, action) => {
    console.log(newstatus, 'handleStatusChange');
    try {
      const updatedStatus = allStatus.find(it => it.status === newstatus);

      if (updatedStatus) {
        setSelectedStatus(updatedStatus.status);
        setPrvStatus(updatedStatus.status);
      }

      let res = null;

      if (action) {
        setLoading(true);

        if (newstatus === 'COMPL' || newstatus === 'Completed') {
          handleModal(!modalVisible);
          setLoading(false);
          handleCloseModal();
          EventRegister.emit(
            'EventListener for work order status change',
            newstatus,
          );
        } else {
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
            handleWoStatusFun(res);
            saveUserInLocalStorageAsync(true, 'GOBACKHOME');
            saveUserInLocalStorageAsync(newstatus, 'PrevS');
            handleModal();
          }
        }
      }
    } catch (error) {
      console.error('Error in handleStatusChange:', error);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    (async () => {
      try {
        const flag = await getUserFromStorageAsync('GOBACKHOME');
        const status = await getUserFromStorageAsync('PrevS');
        setPrvS(status ? status : params?.jobStatus);
        if (status === 'COMPL' || status === 'Completed') {
          setStatusChangeAlertVisible(flag ? flag : statusChangeAlertVisible);
        }
      } catch (error) {}
    })();
  }, [params?.jobStatus, prvS, statusChangeAlertVisible]);

  React.useEffect(() => {
    const fetchAllStatus = async () => {
      try {
        const data = await selectAllStatus();
        const sortedData = data?.sort((a, b) =>
          a?.status?.localeCompare(b?.status),
        );

        setallStatus(sortedData);
      } catch (err) {}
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
                </View>
                <ScrollView>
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
                </ScrollView>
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
  },
  filterMainimg: {
    marginTop: 2,
    marginRight: 20,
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
  }),
  cancelView: {
    // backgroundColor: Colors.bgColor,
    height: 38,
    width: 80,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
  },

  settingstxtView: {
    marginTop: 5,
    paddingHorizontal: 10,
  },
  cancelTxt: {
    fontSize: 14,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  statusupdatemodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    maxHeight: '80%',
    paddingBottom: 10,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 90) / 100
        : (WINDOWWIDTH * 90) / 100,
    borderRadius: 5,
  }),
  closebtn: {
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 2,
  },

  changeStatusText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 14,
    color: Colors.black,
  },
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
    height: 40,
    width: 145,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    marginLeft: 18,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
  },
});
