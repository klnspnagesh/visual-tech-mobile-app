import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MediacenterStyles from './MediacenterStyles';
import {useIsFocused} from '@react-navigation/native';
import Strings from '../../utils/Strings';
import FileViewer from 'react-native-file-viewer';
import {IconSizes, IconNames, FontsValues} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import {
  getPreviousWoList,
  getWorkorderAttachments,
} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {LibraryCategories} from '../../utils/Values';
import {workorderListAsync} from '../../services/AuthService';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import moment from 'moment';
import {FilterDate, PDFVIEW} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Header from '../../components/molecules/Header';
import {CommunicationsStyles} from '../communication/CommunicationStyles';
import WorkorderList from '../workorder/workorder/WorkorderList';
import WoListAttachments from '../workorder/workorder/WoListAttachments';

const Mediacenter = ({route, navigation}) => {
  const isFocused = useIsFocused();
  const [pExpanded, setpExpanded] = React.useState(true);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [wExpanded, setwExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [partsExpanded, setpartsExpanded] = React.useState(true);
  const [mExpanded, setmExpanded] = React.useState(true);
  const [uExpanded, setuExpanded] = React.useState(true);
  const [IExpanded, setIExpanded] = React.useState(true);
  const [SExpanded, setSExpanded] = React.useState(true);
  const [interExpanded, setinterExpanded] = React.useState(true);
  const [vExpanded, setvExpanded] = React.useState(true);
  const [yExpanded, setyExpanded] = React.useState(true);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState('');
  const [docAttachments, setDocAttachments] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [docViewExpanded, setdocViewExpanded] = React.useState(false);
  const [previousWorkorders, setPreviousWorkorders] = React.useState('');

  const funExpand = item => {
    switch (item) {
      case LibraryCategories.PHOTOS:
        setpExpanded(!pExpanded);
        break;
      case LibraryCategories.GALLERY:
        setGalleryExpanded(!GalleryExpanded);
        break;
      case 'WORKORDERHIST':
        setwExpanded(!wExpanded);
        break;
      case LibraryCategories.DOCS:
        setdExpanded(!dExpanded);
        break;
      case LibraryCategories.PARTS:
        setpartsExpanded(!partsExpanded);
        break;
      case LibraryCategories.MAINTENANCE:
        setmExpanded(!mExpanded);
        break;
      case LibraryCategories.USER:
        setuExpanded(!uExpanded);
        break;
      case LibraryCategories.INSTALLATION:
        setIExpanded(!IExpanded);
        break;
      case LibraryCategories.SERVICE:
        setSExpanded(!SExpanded);
        break;
      case LibraryCategories.INTERACTIVE:
        setinterExpanded(!interExpanded);
        break;
      case LibraryCategories.VIDEO:
        setvExpanded(!vExpanded);
        break;
      case LibraryCategories.YOUTUBE:
        setyExpanded(!yExpanded);
        break;
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      default:
        break;
    }
  };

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

  const getPreviousWorkorders = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const EWDateL = await getUserFromStorageAsync('EWDate');
    const LSDateL = await getUserFromStorageAsync('LSDate');

    // const res = await getPreviousWoList(user);

    // setPreviousWorkorders(res?.PreviousWorkorders);

    const response = await workorderListAsync(
      user,
      LSDateL ? LSDateL : moment().format(FilterDate),
      EWDateL ? EWDateL : moment().format(FilterDate),
    );
    let attachments = response?.WorkOrderList.reduce(
      (acc, wo) => [...acc, ...wo?.attachments],
      [],
    );
    let galleryAttach = attachments?.filter(
      attachment =>
        attachment.file_type?.includes('image') ||
        attachment.file_type?.includes('video'),
    );

    let docAttach = attachments?.filter(
      attachment =>
        attachment.file_type?.includes('application/') ||
        attachment.file_type === 'text/plain',
    );
    setGalleryAttachments(galleryAttach);
    setDocAttachments(docAttach);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    getPreviousWorkorders();
  }, [getPreviousWorkorders, isFocused]);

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

  const NavigateToImage = (it, index) => {
    if (it.file_type?.startsWith('application/')) {
      showPdfFun(it);
    } else {
      setImageModalVisible(true);
      setImageindex(index);
      SetWoImage(it);
      setGalleryAttachments(galleryAttachments);
    }
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(galleryAttachments[activeIndex]);
    setGalleryAttachments(galleryAttachments);
  };

  return (
    <View style={MediacenterStyles.mainView}>
      <Header
        IconWidth={IconSizes.SMALL}
        IconHeight={IconSizes.SMALL}
        headerText={Strings.MEDIACENTER}
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={FontsValues.SEMILARGE}
        navigation={navigation}
      />
      <View style={MediacenterStyles.subView} />
      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={!pExpanded}
            onToggle={isExpanded => setpExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.PHOTOS)}
                style={MediacenterStyles.innerView}>
                <View style={MediacenterStyles.MainIconsContainer}>
                  <View style={MediacenterStyles.iconTxt}>
                    <Image
                      source={require('../../assets/Images/recent.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {Strings.RECENTLYVIEWD}
                    </Text>
                  </View>

                  <View>
                    <Icon
                      name={
                        pExpanded === true
                          ? IconNames.CHEVRONUPOUTLINE
                          : IconNames.CHEVRONDOWN
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={MediacenterStyles.forwardIcon}
                    />
                  </View>
                </View>

                <View style={MediacenterStyles.borderLine} />
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody />
          </Collapse>

          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View style={MediacenterStyles.MainIconsContainer}>
                  <View style={MediacenterStyles.iconTxt}>
                    <Image
                      source={require('../../assets/Images/GalleryLib.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {Strings.GALLERY} ({galleryAttachments?.length})
                    </Text>
                  </View>

                  <View>
                    <Icon
                      name={
                        GalleryExpanded === true
                          ? IconNames.CHEVRONUPOUTLINE
                          : IconNames.CHEVRONDOWN
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={MediacenterStyles.forwardIcon}
                    />
                  </View>
                </View>

                <View style={MediacenterStyles.borderLine} />
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {galleryAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {galleryAttachments?.slice(0, 6).map((items, index) => (
                          <View style={{paddingHorizontal: 4}} key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(data, index)}>
                              <Image
                                key={data.id}
                                source={
                                  data?.thumbnail.includes('base64')
                                    ? {uri: data?.thumbnail}
                                    : {
                                        uri: `data:${data.file_type};base64,${data.thumbnail}`,
                                      }
                                }
                                // source={{uri: data.thumbnail}}
                                style={Workorderstyles.mediaImageStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                        <View>
                          {galleryAttachments?.length > 6 &&
                            !imageViewExpanded && (
                              <TouchableOpacity
                                onPress={() => setimageViewExpanded(true)}
                                style={Workorderstyles.newView}>
                                <Image
                                  source={require('../../assets/Images/elipsehorizontal.png')}
                                  style={Workorderstyles.mediaimgthreedots}
                                />
                              </TouchableOpacity>
                            )}
                        </View>
                      </View>
                    )}
                  </View>
                )}
                {imageViewExpanded && galleryAttachments?.length > 6 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(galleryAttachments?.slice(6), 6).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((items, index) => (
                            <View style={{paddingHorizontal: 4}} key={index}>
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
                                  style={Workorderstyles.mediaImageStyle}
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}
                        style={Workorderstyles.newView}>
                        <Icon
                          name={IconNames.CHEVRONUPOUTLINE}
                          size={IconSizes.MEDIUM}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>

          <Collapse
            isExpanded={dExpanded}
            onToggle={isExpanded => setdExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={MediacenterStyles.MainIconsContainer}>
                  <View style={MediacenterStyles.iconTxt}>
                    <Image
                      source={require('../../assets/Images/DocumentLib.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {Strings.DOCUMENTS} ({docAttachments?.length})
                    </Text>
                  </View>

                  <View>
                    <Icon
                      name={
                        dExpanded === true
                          ? IconNames.CHEVRONUPOUTLINE
                          : IconNames.CHEVRONDOWN
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={MediacenterStyles.forwardIcon}
                    />
                  </View>
                </View>
              </TouchableOpacity>
              <View style={MediacenterStyles.borderLine} />
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {docAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {docAttachments.slice(0, 6).map((docitem, index) => (
                          <View style={{paddingHorizontal: 3}} key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(data, index)}>
                              <Image
                                key={data.id}
                                source={{uri: data.thumbnail}}
                                style={Workorderstyles.mediaImageStyle}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                        <View>
                          {docAttachments?.length > 6 && !docViewExpanded && (
                            <TouchableOpacity
                              onPress={() => setdocViewExpanded(true)}
                              style={Workorderstyles.newView}>
                              <Image
                                source={require('../../assets/Images/elipsehorizontal.png')}
                                style={Workorderstyles.mediaimgthreedots}
                              />
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                    )}
                  </View>
                )}
                {docViewExpanded && docAttachments.length > 6 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(docAttachments?.slice(6), 6).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((docitem, index) => (
                            <View style={{paddingHorizontal: 3}} key={index}>
                              <TouchableOpacity
                                onPress={() => NavigateToImage(it, index)}>
                                <Image
                                  source={{uri: it.thumbnail}}
                                  style={Workorderstyles.mediaImageStyle}
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {docViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setdocViewExpanded(false)}
                        style={Workorderstyles.newView}>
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
            </CollapseBody>
          </Collapse>

          {/* <Collapse
            isExpanded={wExpanded}
            onToggle={isExpanded => setwExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity onPress={() => funExpand('WORKORDERHIST')}>
                <View style={MediacenterStyles.MainIconsContainer}>


                  <View style={MediacenterStyles.iconTxt}>
                    <Icon
                      name={
                        wExpanded === true
                          ? IconNames.CHEVRONDOWN
                          : IconNames.CHEVRONFORWARD
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={MediacenterStyles.forwardIcon}
                    />
                 <Image
                      source={require('../../assets/Images/DocumentLib.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {'Work Order History'} ({previousWorkorders?.length ?? 0})
                    </Text>
                  </View>

                  <View>
                    <Icon
                      name={
                        wExpanded === true
                          ? IconNames.CHEVRONUPOUTLINE
                          :  IconNames.CHEVRONDOWN 
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={MediacenterStyles.forwardIcon}
                    />
                  </View>

                </View>
              </TouchableOpacity>
              <View style={MediacenterStyles.borderLine} />
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop2}>
                {loading === false ? (
                  <WorkorderList
                    workorderList={previousWorkorders}
                    params={{ ...route?.params, cookies: true }}
                    navigation={navigation}
                  />
                ) : (
                  <Loader />
                )}
              </View>
            </CollapseBody>
          </Collapse> */}

          <View style={MediacenterStyles.bottomLineTop} />
        </ScrollView>
      ) : (
        <Loader />
      )}
      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        workOrderAttachments={galleryAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />
      <View style={MediacenterStyles.bottomLine} />
    </View>
  );
};

export default Mediacenter;
