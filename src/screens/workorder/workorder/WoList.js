import {
  Text,
  TouchableOpacity,
  Linking,
  View,
  Image,
  TouchableHighlight,
} from 'react-native';
import React from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import Workorderstyles from './WorkorderStyles';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {
  getWorkorderAttachments,
  shareFun,
} from '../../../services/WorkOrderService';
import {
  Status,
  TOP_TABS_NAVIGATION,
  TOP_CUST_TABS_NAVIGATION,
  INFO_CUSTOMER,
  EQUIPMENT,
  LIBRARY,
  WORK_FLOW,
  PDFVIEW,
} from '../../../utils/constants';
import CustomText from '../../../components/atoms/CustomText';
import Colors from '../../../utils/Colors';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import CustomerModal from '../../workorder/modals/customermodal/CustomerModal';
import Strings from '../../../utils/Strings';
import {
  FontsValues,
  IconSizes,
  YEARMONTHDATE,
  increaseIconSize,
} from '../../../utils/Values';
import DeleteTagModal from '../../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../modals/tagdeletemodal/TagNameModal';
import TagItems from './tags/TagItems';
import FileViewer from 'react-native-file-viewer';
import WoListAttachments from './WoListAttachments';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useFontSize, useFonts} from '../../../components/FontSizeContext';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';

const WoList = ({item, params, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const CustNo = item?.Customer?.id;
  const [woViewExpanded, setwoViewExpanded] = React.useState(true);
  const [tagViewExpanded, settagViewExpanded] = React.useState(false);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [CustomerModalVisible, setCustomerModalVisible] = React.useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [custName, setCustName] = React.useState('');
  const [CustDesc, setCustDesc] = React.useState('');
  const [WoImage, SetWoImage] = React.useState('');
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [TagFullName, SetTagFullName] = React.useState({});
  const [tagsArr, setTagsArr] = React.useState(item.tags);
  const [imageindex, setImageindex] = React.useState(0);
  const [Wonum, SetWonum] = React.useState('');
  const [custPhone, setcustPhone] = React.useState('');
  const [latitude, setLatitude] = React.useState('');
  const [longitude, setLongitude] = React.useState('');
  const [internetconnection, setinternetconnection] = React.useState('');
  let orientation = HandleModeChange();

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

  const networkConnection = async () => {
    const network = await InternetConnectionCheck();
    setinternetconnection(network);
  };
  React.useEffect(() => {
    networkConnection();
  }, []);
  const showPdfFun = async data => {
    const res = await getWorkorderAttachments(
      data.id,
      data.workorder_step_id,
      data.workorder_workflow_id,
      data.customer_id,
      data.workorder_id,
      data.equipment_id,
      data.created_by,
    );
    if (res.success) {
      if (res.data.file_type.includes('pdf')) {
        SubNavigation({
          to: PDFVIEW,
          params: {
            uri: res.data?.attachment,
            // file_path: res.data?.file_path,
            // attachment_name: res.data?.attachment_name,
            file_type: res.data?.file_type,
          },
          navigation: navigation,
        });
      } else {
        FileViewer.open(res.data.attachment)
          .then(() => {})
          .catch(error => {});
      }
    }
  };

  const NavigateToImage = (it, index) => {
    if (it.file_type?.startsWith('application/')) {
      showPdfFun(it);
    } else {
      setImageModalVisible(true);
      setImageindex(index);
      SetWoImage(it);
      setWorkOrderAttachments(item?.attachments);
    }
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(workOrderAttachments[activeIndex]);
    setWorkOrderAttachments(item?.attachments);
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

  return (
    <View style={Workorderstyles.listPageMainView}>
      <TouchableHighlight
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        onPress={() =>
          navigation.navigate(TOP_TABS_NAVIGATION, {
            screen: Strings.DETAILS,
            params: {
              sono: item?.id,
              custNo: item?.Customer?.id,
              customerName: item?.Customer?.name,
              customerDesc: item?.Customer?.description,
              jobStatus: item?.status,
              cookies: params?.cookies,
              attachment: item?.attachments,
            },
            navigation: navigation,
          })
        }>
        <View key={item.id}>
          <View style={Workorderstyles.woView}>
            <TouchableOpacity
              style={Workorderstyles.woCustNameMainView}
              onPress={() => setwoViewExpanded(!woViewExpanded)}>
              <View style={Workorderstyles.iconandWoNameView}>
                <View>
                  <CustomText
                    txtStyle={Workorderstyles.woNameText(fontSize)}
                    text={Strings.WORKORDERNAME + item?.id}
                  />
                </View>
              </View>
              <View style={Workorderstyles.mBordView}>
                {/* <Image
                  source={require('../../../assets/Images/Memory-Board_outlined_Main.png')}
                  style={Workorderstyles.mBordImg}
                /> */}
                <TouchableOpacity
                  style={Workorderstyles.statusTouchableOpacity}
                  onPress={() => setwoViewExpanded(!woViewExpanded)}>
                  {/* <Icon
                    name={
                      woViewExpanded === true
                        ? Strings.ARROWUP
                        : Strings.CHEVRONDOWNOUTLINE
                    }
                    size={IconSizes.MEDIUM}
                    color={Colors.black2}
                    style={Workorderstyles.unCollapseIconFigma}
                  /> */}
                  <Image
                    source={
                      woViewExpanded === true
                        ? require('../../../assets/Images/chevron_rounded_main.png')
                        : require('../../../assets/Images/chevron_rounded_main2.png')
                    }
                    style={Workorderstyles.unCollapseIconFigma(iconSize)}
                  />
                </TouchableOpacity>
              </View>
            </TouchableOpacity>

            <View style={Workorderstyles.woCustNameandstatusView}>
              <View style={Workorderstyles.custNameView}>
                <TouchableOpacity
                  onPress={() => {
                    navigation.navigate(TOP_CUST_TABS_NAVIGATION, {
                      screen: INFO_CUSTOMER,
                      params: {
                        customerName: item?.Customer?.name,
                        customerdesc: item?.Customer?.description,
                        custNo: item?.Customer?.id,
                        sono: item?.id,
                      },
                    });
                  }}>
                  <CustomText
                    txtStyle={Workorderstyles.customerText(fontSize)}
                    text={item?.Customer?.name}
                    numberOfLines={1}
                  />
                  {/* <Text numberOfLines={1} style={Workorderstyles.customerText}>
                    {item?.Customer?.name}
                  </Text> */}
                </TouchableOpacity>
              </View>

              <View>
                <View style={statusStyles()}>
                  <CustomText txtStyle={statusTxtStyle()} text={item?.status} />
                </View>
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
              {/* <Text style={Workorderstyles.reqDate}>
                {' '}
                {item?.Customer?.address?.street_1
                  ? `${item.Customer.address.street_1}, `
                  : ''}
                {item?.Customer?.address?.city
                  ? `${item.Customer.address.city}, `
                  : ''}
                {item?.Customer?.address?.state
                  ? `${item.Customer.address.state}, `
                  : ''}
                {item?.Customer?.address?.zip
                  ? `${item.Customer.address.zip}`
                  : ''}
              </Text> */}
            </View>

            <View style={Workorderstyles.statusMainView}>
              <View style={Workorderstyles.reqDate}>
                <CustomText
                  txtStyle={Workorderstyles.reqDate(fontSize)}
                  text={moment(item.request_date).format(
                    'h:mm A [on] MM/DD/YY',
                  )}
                />
              </View>
              <View style={Workorderstyles.threeIconsRow}>
                {item?.Customer?.id === undefined ||
                item?.Customer?.id === 0 ? (
                  <TouchableOpacity>
                    <Image
                      source={require('../../../assets/Images/User_main_fill.png')}
                      style={Workorderstyles.personIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    onPress={() => {
                      setCustomerModalVisible(true, item);
                      setCustName(item?.Customer?.name);
                      setCustDesc(item?.Customer?.description);
                      setcustPhone(item?.Customer?.phone);
                      // Set latitude and longitude item value or default
                      setLatitude(item?.Customer?.latitude || '38.8951');
                      setLongitude(item?.Customer?.longitude || '-77.0364');
                    }}>
                    {/* <Icon
                      name="person"
                      size={IconSizes.SMALL}
                      color={Colors.black2}
                      style={Workorderstyles.iconsStyle}
                    /> */}
                    <Image
                      source={require('../../../assets/Images/User_main_fill.png')}
                      style={Workorderstyles.personIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                )}
                {item?.Customer?.latitude && item?.Customer?.longitude ? (
                  <TouchableOpacity
                    onPress={() =>
                      Linking.openURL(
                        `google.navigation:q=${item.Customer.latitude}+${item.Customer.longitude}`,
                      )
                    }>
                    <Image
                      source={require('../../../assets/Images/location_main.png')}
                      style={Workorderstyles.locationIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity>
                    {/* <Icon
                      name="location"
                      size={IconSizes.SMALL}
                      color={Colors.black4}
                      style={Workorderstyles.iconsStyle}
                    /> */}

                    <Image
                      source={require('../../../assets/Images/Navigation-Button.png')}
                      style={Workorderstyles.locationIconFigma(iconSize)}
                    />
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => shareFun(item)}>
                  {/* <Icon
                    name="share-social"
                    size={IconSizes.SMALL}
                    color={Colors.black2}
                    style={Workorderstyles.iconsStyle}
                  /> */}
                  <Image
                    source={require('../../../assets/Images/share.png')}
                    style={Workorderstyles.shareIconFigma(iconSize)}
                  />
                </TouchableOpacity>
              </View>
            </View>

            {woViewExpanded === true && (
              <View>
                <View style={Workorderstyles.tagView}>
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
                        source={require('../../../assets/Images/elipsehorizontal.png')}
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
                              name="chevron-up-outline"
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
                )}

                <View style={Workorderstyles.woEquipLibMainView}>
                  <TouchableOpacity
                    onPress={async () => {
                      SubNavigation({
                        to: TOP_TABS_NAVIGATION,
                        // screen: WORK_FLOW,
                        params: {
                          sono: item?.id,
                          custNo: item?.Customer?.id,
                          customerName: item?.Customer?.name,
                          customerDesc: item?.Customer?.description,
                          jobStatus: item?.status,
                          screen: WORK_FLOW,
                          // attachments: item?.attachments,
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={require('../../../assets/Images/wrench.png')}
                        style={Workorderstyles.wrenchIconstyle(iconSize)}
                      />
                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                        text={`${Strings.WORKFLOW}${
                          item?.workflow_count > 1 || item?.workflow_count < 1
                            ? ''
                            : ''
                        } (${item?.workflow_count})`}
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
                          custNo: item?.Customer?.id,
                          customerName: item?.Customer?.name,
                          customerDesc: item?.Customer?.description,
                          jobStatus: item?.status,
                          params: {
                            equipmentName: 'Ac Unit',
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
                        source={require('../../../assets/Images/Vector.png')}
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
                        // screen: LIBRARY,
                        params: {
                          sono: item.id,
                          custNo: item.Customer.id,
                          customerName: item.Customer.name,
                          customerDesc: item.Customer.description,
                          jobStatus: item.status,
                          screen: LIBRARY,
                          attachment: item?.attachments,
                        },
                        navigation: navigation,
                      });
                    }}>
                    <View style={Workorderstyles.woEqipLibInsideView}>
                      <Image
                        source={require('../../../assets/Images/Library.png')}
                        style={Workorderstyles.libraryIcon(iconSize)}
                      />

                      <CustomText
                        txtStyle={Workorderstyles.WoEquipLibText(fontSize)}
                        text={`${Strings.LIBRARY} (${item.library_count})`}
                      />
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={Workorderstyles.descriptionView}>
                  <CustomText
                    txtStyle={Workorderstyles.reqDate(fontSize)}
                    text={item.description}
                  />
                </View>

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
                            source={require('../../../assets/Images/elipsehorizontal.png')}
                            style={Workorderstyles.imgthreedots(iconSize)}
                          />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                </View>

                {imageViewExpanded && item?.attachments?.length > 1 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(item?.attachments?.slice(6), 6).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.specificImg}
                              key={it?.ID}>
                              <TouchableOpacity
                                onPress={() => NavigateToImage(it, index)}>
                                <Image
                                  source={
                                    it?.thumbnail.includes('base64')
                                      ? {uri: it?.thumbnail}
                                      : {
                                          uri: `data:${it.file_type};base64,${it.thumbnail}`,
                                        }
                                  }
                                  style={Workorderstyles.imageStyle(iconSize)}
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}>
                        <Icon
                          name="chevron-up-outline"
                          size={IconSizes.MEDIUM}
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
      <CustomerModal
        props={() => setCustomerModalVisible(false)}
        props3={CustomerModalVisible}
        customerName={custName}
        customerdesc={CustDesc}
        custNo={CustNo}
        Phone={custPhone}
        latitude={latitude}
        longitude={longitude}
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
    </View>
  );
};

export default WoList;
