import React, {useState, useRef} from 'react';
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
  Animated,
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

import {loadAllDropdownData, selectAllStatus} from '../../equipment/components/EquipDropDownAPI';
import {HandleModeChange} from '../../../utils/OrientationChange';

import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import StatusIcon from '../../../assets/Images/Status.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';

const FADE_DURATION = 100; // in ms
const FADE_OUT_DELAY = 1000; // in ms

const WoStatusUpdateModal2 = ({
  modalVisible,
  handleModal,
  navigation,
  params,
  handleWoStatusFun,
}) => {
  const {fontSize, iconSize} = useFontSize();

  const [prvStatus, setPrvStatus] = useState('');
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [statusChangeAlertVisible, setStatusChangeAlertVisible] =
    React.useState(false);
  const [prvS, setPrvS] = useState(null);
  const [allStatus, setallStatus] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [loading, setLoading] = useState(false);
  let orientation = HandleModeChange();

  const scrollY = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scrollViewRef = useRef(null);
  const timeoutRef = useRef(null);

  const [contentHeight, setContentHeight] = useState(0);
  const [containerHeight, setContainerHeight] = useState(0);

  const isScrollable = contentHeight > containerHeight;

  const indicatorHeight = isScrollable
    ? (containerHeight * containerHeight) / contentHeight
    : 0;

  const scrollableHeight = contentHeight - containerHeight;

  const translateY = scrollY.interpolate({
    inputRange: [0, scrollableHeight > 0 ? scrollableHeight : 1],
    outputRange: [0, containerHeight - indicatorHeight],
    extrapolate: 'clamp',
  });

  const handleLayout = e => {
    const {height} = e.nativeEvent.layout;
    if (height !== containerHeight) {
      setContainerHeight(height);
    }
  };

  const handleContentSizeChange = (_width, height) => {
    if (height !== contentHeight) {
      setContentHeight(height);
    }
  };

  const fadeIn = () => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 0,
      useNativeDriver: true,
    }).start();
  };

  const fadeOut = () => {
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: FADE_DURATION,
      useNativeDriver: true,
    }).start();
  };

  const handleScroll = e => {
    const y = e.nativeEvent.contentOffset.y;

    if (isScrollable) {
      // Immediately set scroll position
      scrollY.setValue(y);

      // Instantly trigger fade in
      fadeIn();

      // Reset fade-out timer
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      timeoutRef.current = setTimeout(() => {
        fadeOut();
      }, FADE_OUT_DELAY);
    }
  };

  React.useEffect(() => {
    setSelectedStatus(prvS);
    setPrvStatus(prvS);
  }, [prvS]);

  NetInfo.fetch().then(state => {
    setinternetConnection(!state.isConnected);
  });

  const handleStatusChange = async (newstatus, action) => {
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
            await updateOfflineStatus(params?.sono, newstatus);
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
        const data = await  loadAllDropdownData();
        const sortedData = data?.allStatus?.sort((a, b) =>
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
  const iconSizeValue = increaseIconSize(24, iconSize);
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
                      <TouchableOpacity onPress={handleCloseModal}>
                        <CloseIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
                <View
                  onLayout={handleLayout}
                  style={{
                    maxHeight:
                      orientation === Varaitions.LANDSCAPE ? '70%' : '85%',
                    height: 'auto',
                  }}>
                <View>
                  <ScrollView
                    ref={scrollViewRef}
                    showsVerticalScrollIndicator={false}
                    onScroll={handleScroll}
                    contentContainerStyle={{
                      paddingBottom: 20,
                      flexGrow: 1, // Ensure content stretches to fill available space
                    }}
                    bounces={false}
                    onContentSizeChange={handleContentSizeChange}
                    scrollEventThrottle={16}>
                    <View
                      pointerEvents={loading ? 'none' : 'auto'}
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      {allStatus?.map((item, index) => (
                        <View key={index}>
                          <TouchableOpacity
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              marginHorizontal: 10,
                              marginVertical: 5,
                            }}
                            onPress={() => handleStatusChange(item?.status)}>
                            <Icon
                              name={
                                selectedStatus === item.status
                                  ? 'ellipse'
                                  : 'ellipse-outline'
                              }
                              size={increaseIconSize(
                                IconSizes.SMALL,
                                iconSize,
                              )}
                              color={Colors.black}
                              style={styles.iconStyle}
                            />
                            <Text
                              style={{
                                color: item?.color,
                                width: 90,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              }}>
                              {item?.status}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                  </View>


                  <View
                    style={{
                      justifyContent: 'center',
                      alignItems: 'center',
                      flexDirection: 'row',
                     
                    }}>
                    <View >
                      <TouchableOpacity
                        onPress={handleCloseModal}
                        disabled={loading}
                        style={styles.changestatusCancelview}>
                        <View style={styles.changeStatusText(fontSize)}>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}>
                            <Text style={styles.changeStatusText(fontSize)}>
                              Cancel
                            </Text>

                            <View
                              style={{
                                height: 28,
                                width: 28,
                                justifyContent: 'center',
                                alignItems: 'center',
                                marginTop:1
                              }}>
                              <CloseRoundIcon width={18} height={18} />
                            </View>
                          </View>
                        </View>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        handleStatusChange(prvStatus, true);
                      }}
                      style={styles.changestatusCancelview}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'center',
                          alignItems: 'center',
                        }}>
                        {loading ? (
                          <ActivityIndicator
                            size="small"
                            color={Colors.blue7}
                             style={{
                                height: 28,
                                width: 28,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}
                          />
                        ) : (
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'center',
                              alignItems: 'center',
                            }}>
                            <Text style={styles.changeStatusText(fontSize)}>
                              Change Status
                            </Text>
                            <View
                              style={{
                                height: 28,
                                width: 28,
                                justifyContent: 'center',
                                alignItems: 'center',
                              }}>
                              <StatusIcon width={22} height={22} />
                            </View>
                          </View>
                        )}
                      </View>
                    </TouchableOpacity>
                  </View>

                  {isScrollable && (
                    <View style={styles.scrollBar}>
                      <Animated.View
                        style={[
                          styles.indicator,
                          {
                            height: indicatorHeight,
                            transform: [{translateY}],
                            opacity: fadeAnim,
                          },
                        ]}
                      />
                    </View>
                  )}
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
    // height: 40,
    width: 'auto',
    padding: 10,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderBottomWidth: 3,
    borderColor: Colors.gray4,
  },

  scrollBar: {
    position: 'absolute',
    top: 0,
    right: 2,
    bottom: 0,
    width: 5,
    backgroundColor: 'transparent',
  },
  indicator: {
    width: 5,
    backgroundColor: Colors.blue7, // Customize the color here
    borderRadius: 4,
  },

  settingstxtView: {
    padding: 8,
    // backgroundColor:'orange'
  },
  cancelTxt: fontSize => ({
    // fontSize: 14,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  statusupdatemodalView: orientation => ({
     backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
     height: 'auto',
      maxHeight: '90%',
    paddingVertical: 5,
    width:'90%',
    borderRadius: 5,
    // padding:10
  }),
  closebtn: {
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 3,
  },

  changeStatusText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    // padding: 5,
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
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'space-between',
  },
  changeStautsTopView: {
    marginTop: 5,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor:'orange'
    // height:'30%'
  },
  changeStatusmidView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  changestatussubview: {
    // height: 40,
    width: 138,
    //  paddingHorizontal: 5,
    marginHorizontal:10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    // marginLeft: 18,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 10,
    marginHorizontal: 10,

  },
   changestatusCancelview: {
    // height: 40,
    width: 143,
    //  paddingHorizontal: 5,
    marginHorizontal:10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderWidth: 1,
    // marginLeft: 18,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
    marginBottom: 10,
    marginHorizontal: 10,
  },
  
});
