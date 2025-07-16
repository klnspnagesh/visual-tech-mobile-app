import React, {useEffect, useState, useRef} from 'react';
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
  Alert,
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
import {wostatusasync} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import {updateOfflineStatus} from '../../../sqlDatabase/LocalDbComponents/WorkOrderRepository';
import NetInfo from '@react-native-community/netinfo';
import {useFontSize} from '../../../components/FontSizeContext';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WorkOrderUseContext} from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';

import {selectAllStatus} from '../../equipment/components/EquipDropDownAPI';
import {HandleModeChange} from '../../../utils/OrientationChange';

import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import StatusIcon from '../../../assets/Images/Status.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import db from '../../../sqlDatabase/SqliteMainDb';

import {MathTruncHandler} from '../../../components/MathTruncHandler';
import StatusChangeAlert from './StatusChangeAlert';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {workFlowCount} from '../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
const FADE_DURATION = 100; // in ms
const FADE_OUT_DELAY = 1000; // in ms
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
  const {workflows} = useTabData();

  const [allStatus, setallStatus] = useState([]);
  const [statusUpdagte, setStatusUpdagte] = useState('');
  const [internetConnection, setinternetConnection] = React.useState(true);
  const {handleWorkFlowModalOpen, dispatch} = WorkOrderUseContext();
  const [selectedStatus, setSelectedStatus] = useState(null);
  const [selectedStatusColor, setselectedStatusColor] = useState('');
  const [loading, setLoading] = useState(false);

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
      setselectedStatusColor(statusColor);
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
          // Alert.alert('enteread');
        } else {
          // Alert.alert('eakdsa');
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
            
            SubNavigation({
              to: Strings.WORKFLOW,
              navigation: navigation,
            });
            // Alert.alert('akjsdhasj');
            handleWorkFlowModalOpen();
          }

          setLoading(false);
        }
      } else {
        // ✅ For other statuses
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
          handleNewStatusPush(res);
          handleModal(!modalVisible);
          handleWorkFlowHeaderModal();
        }
        setLoading(false);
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
        const sortedData = data?.sort((a, b) =>
          a?.status?.localeCompare(b?.status),
        );
        setallStatus(sortedData);
      } catch (err) {}
    };

    fetchAllStatus();
  }, []);

  const handleCloseModal = () => {
    handleStatusChange(status);
    handleModal();
  };

  const iconSizeValue = increaseIconSize(24, iconSize);
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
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
                    <View style={styles.headerTextView}>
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
                  }}>
                  <ScrollView
                    ref={scrollViewRef}
                    showsVerticalScrollIndicator={false}
                    onScroll={handleScroll}
                    onContentSizeChange={handleContentSizeChange}
                    scrollEventThrottle={16}>
                    <View
                      style={{
                        flexDirection: 'row', // Align items horizontally
                        flexWrap: 'wrap',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}>
                      {allStatus?.map((item, index) => (
                        <View
                          pointerEvents={loading ? 'none' : 'auto'}
                          key={index}>
                          <TouchableOpacity
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              marginHorizontal: 10,
                              marginVertical: 5,
                            }}
                            onPress={() =>
                              handleStatusChange(item?.status, item?.color)
                            }>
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
                            <Text
                              style={{
                                width: 90,
                                color: item?.color,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                              }}>
                              {item?.status}
                            </Text>
                          </TouchableOpacity>
                        </View>
                      ))}
                    </View>
                  </ScrollView>
                  {isScrollable && (
                    <View style={styles.scrollBar}>
                      <Animated.View
                        style={[
                          styles.indicator,
                          {
                            height: indicatorHeight,
                            transform: [{translateY}],
                            opacity: fadeAnim, // Fade in/out
                          },
                        ]}
                      />
                    </View>
                  )}
                </View>

                <View style={styles.changeStautsTopView}>
                  <View style={styles.changeStatusmidView}>
                    <TouchableOpacity
                      onPress={handleCloseModal}
                      disabled={loading}
                      style={[styles.cancelView, loading && {opacity: 0.5}]}>
                      <View>
                        <View>
                          <View style={styles.rowStyle}>
                            <Text style={styles.cancelTxt(fontSize)}>
                              Cancel
                            </Text>
                            <CloseRoundIcon width={20} height={20} />
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => {
                        handleChangeStatusFun(statusUpdagte, true);
                      }}>
                      <View style={styles.changestatussubview}>
                        <View style={styles.rowStyle}>
                          {loading ? (
                            <ActivityIndicator
                              size="small"
                              color={Colors.blue7}
                            />
                          ) : (
                            <View style={{flexDirection: 'row'}}>
                              <Text style={styles.changeStatusText(fontSize)}>
                                Change Status
                              </Text>

                              <StatusIcon width={22} height={22} />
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
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginLeft: (WINDOWWIDTH * 10) / 100,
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
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    alignSelf: JustifyContentProps.CONTENTCENTER,
  }),
  cancelView: {
    height: 40,
    width: 'auto',
    padding: 10,
    borderRadius: 8,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
  },

  settingstxtView: {
    paddingHorizontal: 5,
  },
  cancelTxt: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  statusupdatemodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    // paddingVertical: 5,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 90) / 100
        : (WINDOWWIDTH * 90) / 100,
    borderRadius: 5,
    maxHeight: '80%',
    justifyContent: 'center',
    padding: 5,
  }),
  closebtn: {
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 3,
  },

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
    // backgroundColor: Colors.bgColor,
    height: 40,
    width: 138,
    padding: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    marginLeft: 18,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderBottomWidth: 3,
  },
  scrollBar: {
    position: 'absolute',
    top: 0,
    right: 2,
    bottom: 0,
    width: 5,
    marginRight: 1,
    backgroundColor: 'transparent',
  },
  indicator: {
    width: 5,
    backgroundColor: Colors.blue7, // Customize the color here
    borderRadius: 4,
  },
});
