import {
  Linking,
  View,
  Image,
  TouchableHighlight,
  Text,
  ScrollView,
  Pressable,
  Dimensions,
} from 'react-native';
import React, { useCallback, useState } from 'react';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import {replaceNavigation, SubNavigation} from '../../../navigation/SubNavigation';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  TOP_TABS_NAVIGATION,
  EQUIPMENT,
  LIBRARY,
  MEDIA,
  WORK_FLOW,
  notesTagsTypes,
  ViewType,
  WINDOWWIDTH,
  ORIGINALWOMASTERFIELDS,
} from '../../../utils/constants';
import CustomText from '../../../components/atoms/CustomText';
import Colors, {getContrastTextColor} from '../../../utils/Colors';
import {WoListImageScreen} from '../../workorder/modals/wolistimagemodal/WoListImageScreen';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import Strings from '../../../utils/Strings';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  FontWeight,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
  LettersSpacing,
} from '../../../utils/Values';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import FileViewer from 'react-native-file-viewer';
import WoListAttachments from './WoListAttachments';
import {useFontSize} from '../../../components/FontSizeContext';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import Vektor from '../../../assets/Images/Eqptimg.png';
import {EventRegister} from 'react-native-event-listeners';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import SharingOptionsModal from './modals/SharingOptionsModal';
import {
  getUserFromStorageAsync,
  saveUserInLocalStorageAsync,
} from '../../../services/LocalStorage';
import 'react-native-get-random-values';
import CryptoJS from 'crypto-js';
import db from '../../../sqlDatabase/SqliteMainDb';
import Environment, { mapsNavigation, secretKeys } from '../../../config/Environment';

import LocationIcon from '../../../assets/Images/location.svg';
import WrenchIcon from '../../../assets/Images/WrenchOutline.svg';
import MediaIcon from '../../../assets/Images/bookOutline.svg';
import UserIcon from '../../../assets/Images/user.svg';
import ShareIcon from '../../../assets/Images/share.svg';
import MemoryBoardIcon from '../../../assets/Images/MemoryBoard.svg';
import BlueMemoryBoardIcon from '../../../assets/Images/BlueMemoryBoard.svg';
import { isTablet } from 'react-native-device-info';
import { HandleModeChange } from '../../../utils/OrientationChange';
import { WorkOrderTestIds } from '../../../utils/AutomationTestId';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import DynamicTagRow from '../../../components/DynamicTagRow';
import useLabourStore from '../../../components/TopDetailLabour/LabourStore';
import { getPreviousStartedAssignment } from '../../../services/StatusChangeService';
import { fetchDetails } from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import LunchUpdateModal from '../../workflow/WorkFlowModals/LunchUpdateModal';

const WoList = ({item, params, navigation, isFocused}) => {
  const {fontSize, iconSize} = useFontSize();
  const {showHideFields} = useTabData();
  const statusData = useLabourStore(state => state.statusData);
  const orientation = HandleModeChange();
  const CustNo = item?.Customer?.id;
  const assignId = item?.assignment_id ?? item?.assignmentId ?? "";
  const contactPreference =
        showHideFields?.find(item => item?.master_field == ORIGINALWOMASTERFIELDS.CONTACT);
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    React.useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState(item.tags);
  const [imageindex, setImageindex] = React.useState(0);
  const [setinternetconnection] = React.useState('');
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [sharingModal, setSharingModal] = React.useState(false);
  const [shareURL, setShareURL] = React.useState('');
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [lunchUpdate, setLunchUpdate] = useState(false);
  const [prevAssaignment, setPrevAssignment] = useState({});
  const [attachCount, setAttachCount] = React.useState(
    item.attachments_count ?? (item?.attachments ? item.attachments.length : 0),
  );
    const [tagsStartY, setTagsStartY] = React.useState(0);
    const tagsViewRef = React.useRef(null);
const [expanded, setExpanded] = React.useState(false);
const [showDots, setShowDots] = React.useState(false);

 const scrollWidth =
    tagsStartY <= 100 - 1
      ? orientation !== 'LANDSCAPE'
        ? WINDOWWIDTH * 0.68
        : isTablet()
        ? WINDOWWIDTH * 1.4
        : WINDOWWIDTH * 1.6
      : orientation !== 'LANDSCAPE'
      ? WINDOWWIDTH
      : isTablet()
      ? WINDOWWIDTH * 1.6
      : WINDOWWIDTH * 1.9;

  

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
  };

  const networkConnection = React.useCallback(async () => {
    const network = await InternetConnectionCheck();
    setinternetconnection(network);
  }, [setinternetconnection]);
  React.useEffect(() => {
    networkConnection();
  }, [networkConnection]);
  const showPdfFun = async data => {
    FileViewer.open(data?.file_path)
      .then(() => {})
      .catch(_error => {});
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            const memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            const filteredData = memoryNoteData;

            const res = await fetchSingeResultSet(filteredData);

            setmemoryBoardNote(res);
          } else {
            /* empty */
          }
        },
        (_, _error) => {},
      );
    });
  }, []);

  // const getStatusData = React.useCallback(newStatus => {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM status WHERE status = ?',
  //       [newStatus],
  //       async (_, results) => {
  //         if (results.rows.length > 0) {
  //           const statusData = [];
  //           for (let i = 0; i < results.rows.length; i++) {
  //             statusData.push(results.rows.item(i));
  //           }
  //           setStatusData(statusData[0]);
  //         } else {
  //           setStatusData({});
  //         }
  //       },
  //       (_, error) => {
  //         return true;
  //       },
  //     );
  //   });
  // }, []);

  React.useEffect(() => {
    getMemoryInfo();
    // getStatusData(item?.status);
  }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };

  const handleImageIndex = activeIndex => {
    if (workOrderAttachments[activeIndex]?.file_type?.includes('application')) {
      navigation.navigate("WoListImageScreen", {
          activeObject: AttachObj || WoImage || attachApi,
          workOrderAttachments: galleryAttachments,
          Index: idx,                         // calculated index
          handleImageIndex: handleImageIndex,
          HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
          AttachmentCloseModal: AttachmentCloseModal,
          deleteModal:'',
          attachmentItem: attachmentItem,
          deleteAttachment: removeAttachment,
          TotalAttachmentsFilter: name =>
            removeAttachment(name, { updateIndex: false }),
          screenName: "WorkOrderList",
        });
      showPdfFun(workOrderAttachments[activeIndex]);
    } else {
      setImageindex(activeIndex);

      SetWoImage(workOrderAttachments[activeIndex]);
      setWorkOrderAttachments(item?.attachments);
    }
  };

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };


  const showWorkOrdersHandle = React.useCallback(async val => {
    setwoViewExpanded(val);
  }, []);

  React.useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'SHOW_OPEN_WORKORDERS',
      newStatus => {
        showWorkOrdersHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrdersHandle]);

  React.useEffect(() => {
    const checkMemoryBoard = async () => {
      const flag = await findByRecordeRcentViewExists(
        ViewType.MEMORY_BOARD, //viewType
        item?.id,
        notesTagsTypes.work_order,
        item.id,
      );
      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();

    setTagsArr(item?.tags);
  }, [item?.id, item?.tags]);

  const shareOptionModalFun = async item => {
    try {
      const User = await getUserFromStorageAsync('EmpID');
      const Password = await getUserFromStorageAsync('pswd');
      const company = await getUserFromStorageAsync('companyId')
      const enableTrainingValue = await getUserFromStorageAsync('enabled_training');

      const secretKeyforPin = secretKeys.secretPin;

      const encryptedPin = CryptoJS.AES.encrypt(
        Password,
        secretKeyforPin,
      ).toString();

      const encryptedUserName = CryptoJS.AES.encrypt(
        User,
        secretKeyforPin,
      ).toString();

    const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
    const encodedUserNameSafe = encryptedUserName.replace(/\//g, '_').replace(/\+/g, '-');


      const enabledTraining =
     enableTrainingValue === true || enableTrainingValue === 'true' ? 1 : 0;


    const woidAndAssign = encodeURIComponent(`woid=${item?.id}&assign_id=${assignId}`);

    const Url = `${Environment.shareUrl}#/WoDetails/${woidAndAssign}/${item?.Customer.id}/${encodedUserNameSafe}/${encodedPass}/${company}/1/${enabledTraining}`;

    setShareURL(Url);
    setSharingModal(!sharingModal);

  } catch (error) {
  }
};
  const HandleAttachCount = count => {
    setAttachCount(count);
  };
  React.useEffect(() => {
    setAttachCount(
      item?.attachments_count ??
        (item?.attachments ? item?.attachments?.length : 0),
    );
  }, [item?.attachments]);

  const scheduledTime = Array.isArray(item?.Technician)
    ? item?.Technician[0]?.scheduled_time
    : item?.Technician?.scheduled_time || '';

  const scheduledDate = Array.isArray(item?.Technician)
    ? item?.Technician[0]?.scheduled
    : item?.Technician?.scheduled || '';

  const bgColor =
    item?.status_data?.color ?? Colors.STATUS_DEFAULT_COLOR;
  const textColor = getContrastTextColor(bgColor);

  const formatViewDate = dateStr => {
    if (!dateStr) return 'Select Date';
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].padStart(2, '0');
      return `${month}/${day}/${year}`;
    }
    return dateStr;
  };

  const closeLunchUpdateModal = () => {
    setLunchUpdate(false)
  }
  const handleLunchStatusPush = useCallback(async (prevAssaign) => {
    try {
      const navWoData = await fetchDetails(
        item?.Technician?.technician_code,
        prevAssaign?.work_order_id,
        CustNo,
        [],
        '',
        prevAssaign?.assignment_id,
        ''
      );
      SubNavigation({
        to: TOP_TABS_NAVIGATION,
        params: {
          sono: navWoData?.id,
          interfacenumber: navWoData?.interfacenumber,
          custNo: navWoData?.Customer?.id,
          customerName: navWoData?.Customer?.name,
          customerDesc: navWoData?.Customer?.description
            ? navWoData?.Customer?.description
            : '',
          jobStatus: navWoData?.status,
          cookies: '',
          attachment: navWoData?.attachments,
          woObject: navWoData,
          woName: navWoData?.name || '',
          screen: Strings.DETAILS,
          assignmentId: navWoData?.assignmentId,
        },
        navigation: navigation,
      });
    } catch (error) {
      console.error('Error navigating to previous assignment:', error);
    } finally {
      setLunchUpdate(false);
      setPrevAssignment({});
    }
  }, [prevAssaignment]);


  const woInfo =  item?.woAdress ? item?.woAdress : item
  const fullAddress = [
    woInfo?.street_1 ? woInfo?.street_1 : woInfo?.address,
    woInfo?.city,
    woInfo?.state,
    woInfo?.zip ? woInfo?.zip :  woInfo?.zip_code,
    woInfo?.country,
  ]
    .filter(Boolean)
    .join(", ");

  const mapUrl = fullAddress ? `${mapsNavigation?.locationUrl}${encodeURIComponent(fullAddress)}` : 'null';

  const iconColor = mapUrl ? Colors.black : '#f0eeed';

  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        testID={WorkOrderTestIds.woCardClick}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={async () => {
          const previousStartedAssignment = await getPreviousStartedAssignment(item?.id, assignId, CustNo);
          if (previousStartedAssignment?.data?.is_started) {
            setLunchUpdate(true);
            setPrevAssignment({...previousStartedAssignment?.data?.assignments, currentWoId : item?.id} || {});
            return;
          }
          SubNavigation({
            to: TOP_TABS_NAVIGATION,
            params: {
              sono: item?.id,
              interfacenumber: item?.interfacenumber,
              custNo: item?.Customer?.id,
              customerName: item?.Customer?.name,
              customerDesc: item?.Customer?.description
                ? item?.Customer?.description
                : '',
              jobStatus: item?.status,
              cookies: params?.cookies,
              attachment: item?.attachments,
              woObject: item,
              woName: item?.name || '',
              screen: Strings.DETAILS,
              assignmentId: assignId,
            },
            navigation: navigation,
          });
        }}>
        <View key={item.id}>
          <View style={Workorderstyles.woView}>
            <Pressable
              style={Workorderstyles.woCustNameMainView}
              onPress={() => setwoViewExpanded(!woViewExpanded)}>
              <View style={Workorderstyles.namenumView}>
                <Text
                  numberOfLines={1}
                  style={Workorderstyles.woNameText2(fontSize)}>
                  {item?.name}
                </Text>
                <Text
                  style={Workorderstyles.woNameTextname(fontSize)}
                  numberOfLines={1}>
                  #{item?.interfacenumber  ? item?.interfacenumber : item?.id}
                </Text>
              </View>

              <View
                style={Workorderstyles.mBordView}
                pointerEvents={statusData?.complete_status == 1 ? 'none' : 'auto'}>
                {isInMemoryBoard ? (
                  <Pressable
                    hitSlop={Workorderstyles.hitSlopAvatar}
                    testID='woMBoard'
                    onPress={async () => {
                      const previousStartedAssignment = await getPreviousStartedAssignment(item?.id, assignId, CustNo);
                      if (previousStartedAssignment?.data?.is_started) {
                        setLunchUpdate(true);
                        setPrevAssignment({...previousStartedAssignment?.data?.assignments, currentWoId : item?.id} || {});
                        return;
                      }
                      setMemoryBoardPreview(!MemoryBoardPreview);
                      setSelectedItem({...item, type: 'WORKORDER'});
                    }}
                    style={Workorderstyles.unCollapseIconFigma(iconSize)}>
                    <BlueMemoryBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </Pressable>
                ) : (
                  <Pressable
                  hitSlop={Workorderstyles.hitSlopAvatar}
                  testID='woBlueMBoard'
                    style={Workorderstyles.statusTouchableOpacity}
                    onPress={() => setAddMemoryBoardModalVisible(true)}
                       >
                    <MemoryBoardIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                  </Pressable>
                )}
              </View>
            </Pressable>

            <View style={Workorderstyles.woCustNameandstatusView}>
              {item?.Customer?.name && (
                <View style={Workorderstyles.custNameView}>
                  <CustomText
                    txtStyle={Workorderstyles.customerText(fontSize)}
                    text={item?.Customer?.name}
                    numberOfLines={2}
                  />
                </View>
              )}

              <View>

                <View
                  style={{
                    backgroundColor: bgColor?.length > 0  ? bgColor : Colors.STATUS_DEFAULT_COLOR,
                    marginLeft: 3,
                    height: 20,
                    paddingHorizontal: 10,
                    justifyContent: JustifyContentProps.CONTENTCENTER,
                    alignItems: alignProps.ITEMSCENTER,
                    borderRadius: 5,
                    flexWrap: 'wrap',
                  }}>
                  <CustomText
                    txtStyle={{
                      color: textColor,
                      fontSize: increaseFontSize(
                        FontsValues.VERYSMALL,
                        fontSize,
                      ),
                      numberOfLines: 1,
                      fontFamily: FontsFamily.SOFIAPROREGULAR,
                      letterSpacing: LettersSpacing.EMTIGHT,
                      fontWeight: FontWeight.BOLD,
                    }}
                    text={item?.status}
                  />
                </View>
              </View>
            </View>

            {(
              item?.address?.trim()?.length > 0 ||
              item?.city?.trim()?.length > 0 ||
              item?.state?.trim()?.length > 0 ||
              item?.country?.trim()?.length > 0 ||
              item?.zip_code?.trim()?.length > 0 ||
              item?.woAdress?.street_1?.trim()?.length > 0 ||
              item?.woAdress?.city?.trim()?.length > 0 ||
              item?.woAdress?.state?.trim()?.length > 0 ||
              item?.woAdress?.country?.trim()?.length > 0 ||
              item?.woAdress?.zip?.trim()?.length > 0
            ) && (
                <View style={Workorderstyles.addressView(orientation)}>
                  <CustomText
                    txtStyle={Workorderstyles.reqDate(fontSize)}
                    text={[
                      item?.woAdress?.street_1 || item?.address,
                      item?.woAdress?.city || item?.city,
                      item?.woAdress?.state || item?.state,
                      item?.woAdress?.country || item?.country,
                      item?.woAdress?.zip || item?.zip_code,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  />
                </View>
              )}


            <View style={Workorderstyles.statusMainView}>
              {(scheduledTime?.trim().length > 0 ||
                scheduledDate?.trim().length > 0) && (
                <View style={Workorderstyles.reqDate}>
                  <View style={{flexDirection: 'row'}}>
                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={moment(scheduledTime, 'HH:mm:ss')
                        .local()
                        .format('h:mm A')
                        .replace(':00', '')}
                    />
                    <View>
                      <Text style={Workorderstyles.reqONDate(fontSize)}>
                        on
                      </Text>
                    </View>

                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={formatViewDate(scheduledDate)}
                    />
                  </View>
                </View>
              )}

              <View style={Workorderstyles.threeIconsRow}>
                {contactPreference?.view &&
                ((Object.keys(item?.contact || {})?.length || item?.primaryContact?.length) ? (
                  <Pressable
                    hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                    onPress={async () => {
                      const previousStartedAssignment = await getPreviousStartedAssignment(item?.id, assignId, CustNo);
                      if (previousStartedAssignment?.data?.is_started) {
                        setLunchUpdate(true);
                        setPrevAssignment({...previousStartedAssignment?.data?.assignments, currentWoId : item?.id} || {});
                        return;
                      }
                      setCustomerModalVisible(true, item);
                    }}>
                    <View style={Workorderstyles.personIconFigma(iconSize)}>
                      <UserIcon
                        width={iconSizeValue}
                        height={iconSizeValue}
                        style={{color: Colors.black}}
                      />
                    </View>
                  </Pressable>
                ) : (
                  <View style={Workorderstyles.personIconFigmablur(iconSize)}>
                    <UserIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{color: '#F0F0F0'}}
                    />
                  </View>
                ))
                }

                <Pressable
                 hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                  onPress={() => Linking.openURL(mapUrl)}
                  disabled={!mapUrl}       
                >
                  <View style={Workorderstyles.locationIconFigma(iconSize)}>
                    <LocationIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                      style={{ color: iconColor }}
                    />
                  </View>
                </Pressable>


                <Pressable 
                hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}
                onPress={() => shareOptionModalFun(item)}
                >
                <ShareIcon width={iconSizeValue} height={iconSizeValue} />
                </Pressable>
              </View>
            </View>

            {woViewExpanded === true && (
              <View>
<DynamicTagRow
  tags={tagsArr}
  expanded={expanded}
  setExpanded={setExpanded}
  showDots={showDots}
  setShowDots={setShowDots}
  scrollWidth={scrollWidth}
  iconStyle={Workorderstyles.iconHorizontal}
  onLongPressTag={handlerLongClick}
/>

                <View style={Workorderstyles.woEquipLibMainView}>
                  <Pressable
                   hitSlop={{top: 0, bottom: 10, left: 10, right: 0}}
                    onPress={async () => {
                      const previousStartedAssignment = await getPreviousStartedAssignment(item?.id, assignId, CustNo);
                      if (previousStartedAssignment?.data?.is_started) {
                        setLunchUpdate(true);
                        setPrevAssignment({...previousStartedAssignment?.data?.assignments, currentWoId : item?.id}  || {});
                        return;
                      }
                      SubNavigation({
                        to: TOP_TABS_NAVIGATION,
                        params: {
                          sono: item?.id,
                          interfacenumber: item?.interfacenumber,
                          custNo: item?.Customer?.id,
                          customerName: item?.Customer?.name,
                          customerDesc: item?.Customer?.description
                            ? item?.Customer?.description
                            : '',
                          jobStatus: item?.status,
                          cookies: params?.cookies,
                          attachment: item?.attachments,
                          woObject: item,
                          woName: item?.name || '',
                          screen: WORK_FLOW,
                          assignmentId: assignId,
                        },
                        navigation: navigation,
                      });
                      let navigationObject = JSON.stringify({
                        to: TOP_TABS_NAVIGATION,
                        params: {
                          sono: item?.id,
                          interfacenumber: item?.interfacenumber,
                          custNo: item?.Customer?.id,
                          customerName: item?.Customer?.name,
                          customerDesc: item?.Customer?.description
                            ? item?.Customer?.description
                            : '',
                          jobStatus: item?.status,
                          cookies: params?.cookies,
                          attachment: item?.attachments,
                          woObject: item,
                          woName: item?.name || '',
                          screen: WORK_FLOW,
                          assignmentId: assignId,
                        },
                        navigation: navigation,
                      });
                      await saveUserInLocalStorageAsync(
                        navigationObject,
                        'dynamicNavigation',
                      );
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <View style={Workorderstyles.wrenchIconstyle(iconSize)}>
                        <WrenchIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>

                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                        text={`${Strings.WORKFLOW}${
                          item?.workflow_count > 1 || item?.workflow_count < 1
                            ? ''
                            : ''
                        }  (${item?.workflow_count})`}
                      />
                    </View>
                  </Pressable>
                  <Pressable
                    hitSlop={{top: 0, bottom: 10, left: 0, right: 0}}
                    onPress={async () => {
                      const previousStartedAssignment = await getPreviousStartedAssignment(item?.id, assignId, CustNo);
                      if (previousStartedAssignment?.data?.is_started) {
                        setLunchUpdate(true);
                        setPrevAssignment({...previousStartedAssignment?.data?.assignments, currentWoId : item?.id} || {});
                        return;
                      }
                      SubNavigation({
                        to: EQUIPMENT,
                        params: {
                          woId: item?.id,
                          custId: item?.Customer.id,
                          orderAttachments: item?.attachments,
                          sono: item?.id,
                          interfacenumber: item?.interfacenumber,
                          custNo: item?.Customer?.id,
                          customerName: item?.Customer?.name,
                          equipmentId: '',
                          customerDesc: item?.Customer?.description,
                          jobStatus: item?.status,
                          pageName: 'equipment',
                          params: {
                            route: {
                              sono: item?.id,
                              customerName: item?.Customer?.name,
                            },
                          },
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={Vektor}
                        style={Workorderstyles.eqptIconStyle(iconSize)}
                      />

                      <View>
                        <CustomText
                          txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                          text={`Equipment (${item?.equipment_count})`}
                        />
                      </View>
                    </View>
                  </Pressable>

                  <Pressable
                    hitSlop={{top: 0, bottom: 10, left: 0, right: 0}}
                    onPress={async () => {
                      const previousStartedAssignment = await getPreviousStartedAssignment(item?.id, assignId, CustNo);
                      if (previousStartedAssignment?.data?.is_started) {
                        setLunchUpdate(true);
                        setPrevAssignment({...previousStartedAssignment?.data?.assignments, currentWoId : item?.id} || {});
                        return;
                      }
                      SubNavigation({
                        to: TOP_TABS_NAVIGATION,
                        params: {
                          sono: item?.id,
                          interfacenumber: item?.interfacenumber
                            ? item?.interfacenumber
                            : item?.interface_id,
                          custNo: item?.Customer?.id,
                          customerName: item?.Customer?.name,
                          customerDesc: item?.Customer?.description
                            ? item?.Customer?.description
                            : '',
                          jobStatus: item?.status,
                          cookies: params?.cookies,
                          attachment: item?.attachments,
                          woObject: item,
                          woName: item?.name || '',
                          screen: MEDIA,
                          assignmentId: assignId,
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <View style={Workorderstyles.libraryIcon(iconSize)}>
                        <MediaIcon
                          width={iconSizeValue}
                          height={iconSizeValue}
                        />
                      </View>

                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                        text={`${Strings.MEDIA} (${attachCount})`}
                      />
                    </View>
                  </Pressable>
                </View>
                {item?.description ? (
                  <View style={Workorderstyles.descriptionView}>
                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={item?.description}
                    />
                  </View>
                ) : (
                  ''
                )}
                <View style={{marginTop: 4}}>
                  <WoListAttachments
                    attachmentList={item?.attachments}
                    data={item}
                    imageViewExpanded={imageViewExpanded}
                    setimageViewExpanded={setimageViewExpanded}
                    navigation={navigation}
                    HandleAttachCount={HandleAttachCount}

                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </TouchableHighlight>

      {ImageModalVisible && <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        customerNum={CustNo}
        workOrderAttachments={workOrderAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
        libProps={{
          sono: item.id,
          custNo: item?.Customer?.id,
          customerName: item?.Customer?.name,
          customerDesc: item?.Customer?.description,
          jobStatus: item?.status,
          screen: LIBRARY,
        }}
        navigation={navigation}
      />}

      {CustomerModalVisible && (
        <CustomerModal
          closeCustomerModal={() => setCustomerModalVisible(false)}
          custModalVisible={CustomerModalVisible}
          customerItem={item}
        />
      )}
      {DeleteTagModalVisible && (
        <DeleteTagModal
          handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
          handleDeleteTagCloseModal={DeleteTagModalVisible}
          navigation={navigation}
          tagname={DeleteTag}
          tagupdate={value => tagUpdated(value)}
        />
      )}
      {sharingModal && (
        <SharingOptionsModal
          visible={sharingModal}
          close={() => setSharingModal(false)}
          url={shareURL}
          item={item}
        />
      )}
      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          preview={selectedItem}
          removeItem={removeItem}
          mBoardProps={{
            sono: item.id,
            custNo: item?.Customer?.id,
            customerName: item?.Customer?.name,
          }}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
        />
      )}
      {AddMemoryBoardModalVisible && (
        <AddMemoryBoardNote
          ModalVisible={() => setAddMemoryBoardModalVisible(false)}
          handleModal={AddMemoryBoardModalVisible}
          navigation={navigation}
          WORKORDER={true}
          mBoardProps={{
            sono: item.id,
            custNo: item?.Customer?.id,
            customerName: item?.Customer?.name,
          }}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(true)}
        />
      )}

              {lunchUpdate && (
                <LunchUpdateModal
                  modalVisible={lunchUpdate}
                  handleModal={closeLunchUpdateModal}
                  title="Work Order in Progress"
                  actions={[
                    { key: 'NAVIGATE', label: 'Navigate to the WO' }]}
                  onSelectStatus={handleLunchStatusPush}
                  isPrevAssignment={prevAssaignment}
                />
              )}
    </View>
  );
};

export default WoList;
