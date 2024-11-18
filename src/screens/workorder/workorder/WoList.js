import {
  TouchableOpacity,
  Linking,
  View,
  Image,
  TouchableHighlight,
  Text,
  Alert,
  FlatList,
  ScrollView,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {shareFun} from '../../../services/WorkOrderService';
import {
  Status,
  TOP_TABS_NAVIGATION,
  EQUIPMENT,
  LIBRARY,
  MEDIA,
  WORK_FLOW,
  APPLICATIONSLASH,
  DEV_NINEPACK_URL_SHARE,
  AZURE_SHAREURL,
} from '../../../utils/constants';
import CustomText from '../../../components/atoms/CustomText';
import Colors from '../../../utils/Colors';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import Strings from '../../../utils/Strings';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  FontWeight,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
  LettersSpacing,
} from '../../../utils/Values';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../modals/tagdeletemodal/TagNameModal';
import TagItems from './tags/TagItems';
import FileViewer from 'react-native-file-viewer';
import WoListAttachments from './WoListAttachments';
import {useFontSize} from '../../../components/FontSizeContext';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import AddMemoryBoardNote from '../../memoryBoard/AddMemoryBoardNote';
import EllipseHorizontal from '../../../assets/Images/elipsehorizontal.png';
import Librry from '../../../assets/Images/filledbook.png';
import Vektor from '../../../assets/Images/Eqptimg.png';
import Wrench from '../../../assets/Images/Wrench2img.png';
import ShareImage from '../../../assets/Images/Shareimg.png';
import NavButton from '../../../assets/Images/Navigation-Button.png';
import LocationImage from '../../../assets/Images/location_main.png';
import UserMainFill from '../../../assets/Images/Userimg.png';
import {EventRegister} from 'react-native-event-listeners';
import {
  fetchSingeResultSet,
  findByRecordeRcentViewExists,
} from '../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import MemoryBoardModalPreview from '../../memoryBoard/MemoryBoardModalPreview';
import SharingOptionsModal from './modals/SharingOptionsModal';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import CryptoJS from 'crypto-js';
import db from '../../../sqlDatabase/SqliteMainDb';

const WoList = ({item, params, navigation}) => {
  console.log(item, 'lineee');
  const {fontSize, iconSize} = useFontSize();
  const CustNo = item?.Customer?.id;
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [MemoryBoardPreview, setMemoryBoardPreview] = React.useState(false);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [AddMemoryBoardModalVisible, setAddMemoryBoardModalVisible] =
    React.useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState(item.tags);
  const [imageindex, setImageindex] = React.useState(0);
  const [Wonum, SetWonum] = React.useState('');
  const [setinternetconnection] = React.useState('');
  const [isInMemoryBoard, setIsInMemoryBoard] = React.useState(false);
  const [selectedItem, setSelectedItem] = React.useState(null);
  const [sharingModal, setSharingModal] = React.useState(false);
  const [shareURL, setShareURL] = React.useState('');
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [woScheduledDate, setwoScheduledDate] = React.useState([]);
  const [isNavigating, setIsNavigating] = React.useState(false);

  // const isInMemoryBoardExist = async wId => {
  //   let flag = await findByRecordeRcentViewExists(10, wId, 20);
  //   return flag;
  // };

  const statusStyles = () => {
    if (item.status === Status.COMPLETED) {
      return Workorderstyles.statusCompleted;
    } else if (item.status === Status.IN_PROGRESS) {
      return Workorderstyles.statusInProgress;
    } else if (item.status === Status.TO_DO) {
      return Workorderstyles.statusToDo;
    } else {
      return Workorderstyles.statusHold;
    }
  };
  const statusTxtStyle = () => {
    if (item.status === Status.COMPLETED) {
      return Workorderstyles.statusCompletedtxt(fontSize);
    } else if (item.status === Status.IN_PROGRESS) {
      return Workorderstyles.statusInProgresstxt(fontSize);
    } else if (item.status === Status.TO_DO) {
      return Workorderstyles.statusToDotxt(fontSize);
    } else {
      return Workorderstyles.statusHoldtxt(fontSize);
    }
  };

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
    // const res = await getWorkorderAttachments(
    //   data.id,
    //   data.workorder_step_id,
    //   data.workorder_workflow_id,
    //   data.customer_id,
    //   data.workorder_id,
    //   data.equipment_id,
    //   data.created_by,
    // );
    // if (res.success) {
    //   if (res.data.file_type.includes(Strings.PDF)) {
    //     SubNavigation({
    //       to: PDFVIEW,
    //       params: {
    //         uri: res.data?.attachment,
    //         file_type: res.data?.file_type,
    //       },
    //       navigation: navigation,
    //     });
    //   } else {
    FileViewer.open(data?.file_path)
      .then(() => {})
      .catch(error => {});
    //   }
    // }
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            // Filter memoryNoteData to remove items with reference_type equal to 100
            // const filteredData = memoryNoteData.filter(
            //   item => item.reference_type !== 100,
            // );
            const filteredData = memoryNoteData;

            let res = await fetchSingeResultSet(filteredData);

            // setSingeEntity(res);
            setmemoryBoardNote(res);
          } else {
            // Handle case when there are no results
          }
        },
        (_, error) => {
          // Handle SQL error
        },
      );
    });
  }, []);

  React.useEffect(() => {
    Alert.alert;
    selectassignment();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectassignment]);

  const selectassignment = () => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM assignment where work_order_id=?',
          [item.id],
          (_, {rows}) => {
            const data = rows.raw();

            setwoScheduledDate(data[0]);
            // resolve(data);
          },
          (_, error) => {
            reject(error);
          },
        );
      });
    });
  };

  React.useEffect(() => {
    getMemoryInfo();
  }, [getMemoryInfo]);

  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          // note.view_type !== viewType ||
          // note.reference_id !== referenceId ||
          // note.reference_type !== referenceType ||
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
    setIsInMemoryBoard(false);
  };

  const NavigateToImage = (it, index) => {
    if (it.file_type?.startsWith(APPLICATIONSLASH)) {
      showPdfFun(it);
    } else {
      setImageModalVisible(true);
      setImageindex(index);
      SetWoImage(it);
      setWorkOrderAttachments(item?.attachments);
    }
  };

  const handleImageIndex = activeIndex => {
    if (workOrderAttachments[activeIndex]?.file_type?.includes('application')) {
      setImageModalVisible(false);
      showPdfFun(workOrderAttachments[activeIndex]);
    } else {
      setImageindex(activeIndex);

      SetWoImage(workOrderAttachments[activeIndex]);
      setWorkOrderAttachments(item?.attachments);
    }
  };
  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
    SetWonum(item);
  };

  const showWorkOrdersHandle = React.useCallback(async val => {
    // await saveUserInLocalStorageAsync(!woViewExpanded, 'SHOW_OPEN_WORKORDERS');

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
        10, //viewType
        item?.id,
        100,
        item.id,
      );

      setIsInMemoryBoard(flag);
    };
    checkMemoryBoard();
  }, [item?.id]);

  const shareOptionModalFun = async item => {
    try {
      const User = await getUserFromStorageAsync('EmpID');
      const Password = await getUserFromStorageAsync('pswd');
      const Company = await getUserFromStorageAsync('companyId');
      const secretKeyforPin = '1234';
      const encryptedPin = CryptoJS.AES.encrypt(
        Password,
        secretKeyforPin,
      ).toString();
    
      const encodedPass = encryptedPin.replace(/\//g, '_').replace(/\+/g, '-');
      const Url =
        AZURE_SHAREURL +
        `#/WoDetails/${item.interfacenumber}/${item.Customer.id}/${User}/${encodedPass}/${Company}`;
        console.log(Url,'ajfjsdklfjslkdfjklsdf')

      setShareURL(Url);
      setSharingModal(!sharingModal);
    } catch (error) {
      console.log(error,'ajfjsdklfjslkdfjklsdf')
    }
   
  };
  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={() => {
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
              screen: Strings.DETAILS,
            },
            navigation: navigation,
          });
        }}>
        <View key={item.id}>
          <View style={Workorderstyles.woView}>
            <TouchableOpacity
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
                  #{item?.id}
                  {/* #{item?.interfacenumber} */}
                </Text>
              </View>

              <View style={Workorderstyles.mBordView}>
                {isInMemoryBoard ? (
                  <TouchableOpacity
                    onPress={() => {
                      setMemoryBoardPreview(!MemoryBoardPreview);
                      setSelectedItem({...item, type: 'WORKORDER'});
                    }}>
                    <Image
                      source={require('../../../assets/Images/MBoardBlue.png')}
                      style={Workorderstyles.unCollapseIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    style={Workorderstyles.statusTouchableOpacity}
                    onPress={() => setAddMemoryBoardModalVisible(true, item)}>
                    <Image
                      source={require('../../../assets/Images/MBoardimg.png')}
                      style={Workorderstyles.unCollapseIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </TouchableOpacity>

            <View style={Workorderstyles.woCustNameandstatusView}>
              {item?.Customer?.name && (
                <View style={Workorderstyles.custNameView}>
                  <CustomText
                    txtStyle={Workorderstyles.customerText(fontSize)}
                    text={item?.Customer?.name}
                    numberOfLines={1}
                  />
                </View>
              )}

              <View>
                {/* <View style={statusStyles()}> */}
                {/* <CustomText txtStyle={statusTxtStyle()} text={item?.status} /> */}
                <View
                  style={{
                    backgroundColor: Colors.todostatusbgColor,
                    marginLeft: 3,
                    height: 20,
                    paddingHorizontal: 10,
                    justifyContent: JustifyContentProps.CONTENTCENTER,
                    alignItems: alignProps.ITEMSCENTER,
                    borderRadius: 5,
                    // width: 80,
                  }}>
                  <CustomText
                    txtStyle={{
                      color: Colors.blue7,
                      fontSize: increaseFontSize(
                        FontsValues.VERYSMALL,
                        fontSize,
                      ),
                      fontFamily: FontsFamily.SOFIAPROREGULAR,
                      letterSpacing: LettersSpacing.EMTIGHT,
                      fontWeight: FontWeight.BOLD,
                    }}
                    text={item?.status}
                  />
                </View>
                {/* color: Colors.blue7,
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: LettersSpacing.EMTIGHT,
    fontWeight: FontWeight.BOLD, */}
                {/* backgroundColor: Colors.todostatusbgColor,
    marginLeft: 3,
    height: 20,
    paddingHorizontal: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 5,
    width: 80, */}
              </View>
            </View>

            <View style={Workorderstyles.addressView}>
              <CustomText
                txtStyle={Workorderstyles.reqDate(fontSize)}
                text={`${
                  item?.Customer?.address?.street_1
                    ? `${item.Customer.address.street_1}, `
                    : ''
                }${
                  item?.Customer?.address?.city
                    ? `${item.Customer.address.city}, `
                    : ''
                }${
                  item?.Customer?.address?.state
                    ? `${item.Customer.address.state}, `
                    : ''
                }${
                  item?.Customer?.address?.zip
                    ? `${item.Customer.address.zip}`
                    : ''
                }`}
              />
            </View>

            <View style={Workorderstyles.statusMainView}>
              <View style={Workorderstyles.reqDate}>
                <View style={{flexDirection: 'row'}}>
                  <CustomText
                    txtStyle={Workorderstyles.reqDate(fontSize)}
                    text={woScheduledDate?.scheduled}
                    // text={moment(item.request_date).format(
                    //   'h:mm A [on] MM/DD/YY',
                    // )}
                  />
                  <CustomText
                    txtStyle={Workorderstyles.reqDate(fontSize)}
                    text={moment(woScheduledDate?.scheduled_time, 'HH:mm:ss')
                      .format('h:mm A')
                      .replace(':00', '')}
                    // text={
                    //   woScheduledDate?.scheduled_time
                    //     ?.split('+')[0]
                    //     ?.slice(0, -3) // Removes seconds part
                    //     ?.replace(/:00$/, '') // Removes ":00" if minutes are 00
                    // }
                    // text={woScheduledDate?.scheduled_time?.split('+')[0]}
                    // text={woScheduledDate?.scheduled_time
                    //   ?.split('+')[0]
                    //   ?.slice(0, -3)}
                    // text={moment(woScheduledDate.scheduled_time).format(
                    //   'h:mm A [on] MM/DD/YY',
                    // )}
                  />
                </View>
              </View>
              <View style={Workorderstyles.threeIconsRow}>
                {item?.Customer?.id === undefined ||
                item?.Customer?.id === 0 ||
                item?.Customer?.id === '' ? (
                  <TouchableOpacity>
                    <Image
                      source={UserMainFill}
                      style={Workorderstyles.personIconFigmablur(iconSize)}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => {
                      setCustomerModalVisible(true, item);
                      // setCustName(item?.Customer?.name);
                      // setCustDesc(item?.Customer?.description);
                      // setcustPhone(item?.Customer?.phone);
                      // setLatitude(item?.Customer?.latitude || '38.8951');
                      // setLongitude(item?.Customer?.longitude || '-77.0364');
                    }}>
                    <Image
                      source={UserMainFill}
                      style={Workorderstyles.personIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                )}
                {item?.Customer?.latitude && item?.Customer?.longitude ? (
                  <TouchableOpacity
                    onPress={() =>
                      // Linking.openURL(
                      //   `google.navigation:q=${item.Customer.latitude}+${item.Customer.longitude}`,
                      // )
                      Linking.openURL(
                        `https://www.google.com/maps?q=${item.Customer.latitude},${item.Customer.longitude}`,
                      )
                    }>
                    <Image
                      source={LocationImage}
                      style={Workorderstyles.locationIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity>
                    <Image
                      source={NavButton}
                      style={Workorderstyles.locationIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => shareOptionModalFun(item)}>
                  <Image
                    source={ShareImage}
                    style={Workorderstyles.shareIconFigma(iconSize)}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {woViewExpanded === true && (
              <View>
                <ScrollView
                  contentContainerStyle={{flexGrow: 1}}
                  horizontal={false} // Allows vertical scrolling
                  showsVerticalScrollIndicator={false} // Hide the scroll indicator
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      flexWrap: 'wrap',
                      padding: 3,
                    }}>
                    {tagsArr.map(it => (
                      <TagItems
                        key={it.id}
                        it={it}
                        item={item}
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                      />
                    ))}
                  </View>
                </ScrollView>
                {/* <View style={Workorderstyles.tagView}>
                  {tagsArr?.slice(0, 5).map((it, index) => (
                    <TagItems
                      key={it.id}
                      it={it}
                      item={item}
                      handlerClick={handlerClick}
                      handlerLongClick={handlerLongClick}
                    />
                  ))}
                  {tagsArr?.length > 5 && !tagViewExpanded && (
                    <TouchableOpacity onPress={() => settagViewExpanded(true)}>
                      <Image
                        source={EllipseHorizontal}
                        style={Workorderstyles.threedots(iconSize)}
                      />
                    </TouchableOpacity>
                  )}
                </View>

                {tagViewExpanded && tagsArr?.length > 1 && (
                  <View style={Workorderstyles.tagFirstView}>
                    {chunkArray(tagsArr?.slice(5), 5).map((chunk, rowIndex) => (
                      <View
                        key={rowIndex}
                        style={Workorderstyles.threeIconsRow}>
                        {chunk.map(it => (
                          <TagItems
                            key={it.id}
                            it={it}
                            item={item}
                            handlerClick={handlerClick}
                            handlerLongClick={handlerLongClick}
                          />
                        ))}
                        {rowIndex ===
                          chunkArray(tagsArr?.slice(4), 4).length - 1 && (
                          <TouchableOpacity
                            onPress={() => settagViewExpanded(false)}>
                            <Icon
                              name={Strings.UPARROW}
                              size={increaseIconSize(
                                IconSizes.MEDIUM,
                                iconSize,
                              )}
                              color={Colors.black2}
                              style={Workorderstyles.ChevronupIcon}
                            />
                          </TouchableOpacity>
                        )}
                      </View>
                    ))}
                  </View>
                )} */}

                <View style={Workorderstyles.woEquipLibMainView}>
                  <TouchableOpacity
                    onPress={async () => {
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
                          screen: WORK_FLOW,
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={Wrench}
                        style={Workorderstyles.wrenchIconstyle(iconSize)}
                      />
                      <CustomText
                        // numberOfLines={2}
                        txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                        text={`${Strings.WORKFLOW}${
                          item?.workflow_count > 1 || item?.workflow_count < 1
                            ? ''
                            : ''
                        }  (${item?.workflow_count})`}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => {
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
                          customerDesc: item?.Customer?.description,
                          jobStatus: item?.status,
                          pageName: 'equipment',
                          params: {
                            // equipmentName: Strings.ACUNIT,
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
                  </TouchableOpacity>

                  <TouchableOpacity
                    onPress={() => {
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
                          screen: MEDIA,
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={Librry}
                        style={Workorderstyles.libraryIcon(iconSize)}
                      />

                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                        text={`${Strings.MEDIA} (${item.library_count})`}
                      />
                    </View>
                  </TouchableOpacity>
                </View>
                {item?.description ? (
                  <View style={Workorderstyles.descriptionView}>
                    <CustomText
                      txtStyle={Workorderstyles.reqDate(fontSize)}
                      text={item.description}
                    />
                  </View>
                ) : (
                  ''
                )}

                <View style={Workorderstyles.imagesView}>
                  <View style={Workorderstyles.apiImage}>
                    {item?.attachments?.slice(0, 6).map((it, index) => (
                      <View style={Workorderstyles.imageLeft} key={index}>
                        <TouchableOpacity
                          onPress={() => NavigateToImage(it, index)}>
                          <WoListAttachments
                            key={it}
                            data={it}
                            navigation={navigation}
                          />
                        </TouchableOpacity>
                      </View>
                    ))}
                    <View>
                      {item?.attachments?.length > 6 && !imageViewExpanded && (
                        <TouchableOpacity
                          onPress={() => setimageViewExpanded(true)}>
                          <Image
                            source={EllipseHorizontal}
                            style={Workorderstyles.imgthreedots(iconSize)}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>

                {imageViewExpanded && item?.attachments?.length > 6 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(item?.attachments?.slice(6), 6).map(
                      (chunk, rowIndex) => {
                        // Calculate the starting index for the current row
                        const startIndex = 6 + rowIndex * 6;

                        return (
                          <View
                            key={rowIndex}
                            style={Workorderstyles.secondimgExpanded}>
                            {chunk.map((it, index) => (
                              <View
                                style={Workorderstyles.specificImg}
                                key={it?.ID}>
                                <TouchableOpacity
                                  onPress={() =>
                                    NavigateToImage(it, startIndex + index)
                                  }>
                                  <WoListAttachments
                                    key={it}
                                    data={it}
                                    navigation={navigation}
                                  />
                                  {/* {it.file_type.startsWith('image/') ? (
                                    <Image
                                      source={{
                                        uri: it?.file_path.includes('storage')
                                          ? `file://${it?.file_path}`
                                          : it?.file_path,
                                      }}
                                      style={Workorderstyles.imageStyle(
                                        iconSize,
                                      )}
                                    />
                                  ) : (
                                    <Image
                                      source={require('../../../assets/Images/videoimage.png')}
                                      style={Workorderstyles.imageStyle(
                                        iconSize,
                                      )}
                                    />
                                  )} */}
                                </TouchableOpacity>
                              </View>
                            ))}
                          </View>
                        );
                      },
                    )}

                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}
                        style={Workorderstyles.newView} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name={Strings.UPARROW}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </TouchableHighlight>

      <WoListImageModal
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
      />
      {/* <CustomerModal
        props={() => setCustomerModalVisible(false)}
        props3={CustomerModalVisible}
        custItem={item}
        customerName={custName}
        customerdesc={CustDesc}
        custNo={CustNo}
        Phone={custPhone}
        latitude={latitude}
        longitude={longitude}
      /> */}
      <CustomerModal
        closeCustomerModal={() => setCustomerModalVisible(false)}
        custModalVisible={CustomerModalVisible}
        // customerName={custName}
        // customerdesc={CustDesc}
        // custNo={CustNo}
        // Phone={custPhone}
        // latitude={latitude}
        // longitude={longitude}
        customerItem={item}
        // params={DYNAMICHEADER}
      />
      <DeleteTagModal
        handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
        handleDeleteTagCloseModal={DeleteTagModalVisible}
        navigation={navigation}
        tagname={DeleteTag}
        tagupdate={value => tagUpdated(value)}
      />
      <TagNameModal
        handleTagNameModal={() => setTagNameModalVisible(false)}
        handleTagNameCloseModal={TagNameModalVisible}
        navigation={navigation}
        tagfullname={TagFullName}
        workordernum={Wonum}
      />
      <SharingOptionsModal
        visible={sharingModal}
        close={() => setSharingModal(false)}
        url={shareURL}
        item={item}
      />
      {MemoryBoardPreview && (
        <MemoryBoardModalPreview
          ModalVisible={() => setMemoryBoardPreview(false)}
          handleModal={MemoryBoardPreview}
          navigation={navigation}
          preview={selectedItem}
          // wolisttype={true}
          removeItem={removeItem}
          mBoardProps={{
            sono: item.id,
            custNo: item?.Customer?.id,
            customerName: item?.Customer?.name,
          }}
          setIsInMemoryBoardState={() => setIsInMemoryBoard(false)}
        />
      )}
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
    </View>
  );
};

export default WoList;
