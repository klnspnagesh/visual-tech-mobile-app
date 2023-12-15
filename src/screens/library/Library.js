import React from 'react';
import {View, Text, ScrollView, TouchableOpacity, Image} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LibraryStyles from './LibraryStyles';
import {useIsFocused} from '@react-navigation/native';
import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import FileViewer from 'react-native-file-viewer';
import {
  SearchDimensions,
  FontsFamily,
  JustifyContentProps,
  FlexProps,
  IconSizes,
  IconNames,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import WorkorderList from '../workorder/workorder/WorkorderList';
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
import MyPDFViewer from '../../components/Pdfview';

const Library = ({route, navigation}) => {
  const isFocused = useIsFocused();

  const [pExpanded, setpExpanded] = React.useState(true);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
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
  const [previousWorkorders, setPreviousWorkorders] = React.useState('');
  const [search, setSearch] = React.useState('');
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState('');
  const [docAttachments, setDocAttachments] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);

  const funExpand = item => {
    switch (item) {
      case LibraryCategories.PHOTOS:
        setpExpanded(!pExpanded);
        break;
      case LibraryCategories.GALLERY:
        setGalleryExpanded(!GalleryExpanded);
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
  const searchFilterFunction = text => {
    setSearch(text);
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
    console.log(res, 'line120');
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
          .catch(error => {
            console.log(error, 'line138');
          });
      }
    }
  };

  // const showPdfFun = async data => {
  //   const res = await getWorkorderAttachments(
  //     data.id,
  //     data.workorder_step_id,
  //     data.workorder_workflow_id,
  //     data.customer_id,
  //     data.workorder_id,
  //     data.equipment_id,
  //     data.created_by,
  //   );
  //   if (res.success) {
  //     console.log(res, 'line120');
  //     SubNavigation({
  //       to: MyPDFViewer,
  //       params: {
  //         uri: res.data.attachment,
  //       },
  //       navigation: navigation,
  //     });
  //   }
  // };

  const getPreviousWorkorders = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    // const res = await getPreviousWoList(
    //   user,
    //   moment().format(FilterDate),
    //   moment().format(FilterDate),
    // );
    // console.log(res, 'line106');
    const response = await workorderListAsync(
      user,
      moment().format(FilterDate),
      moment().format(FilterDate),
    );
    console.log(response, 'line116');
    let attachments = response?.WorkOrderList?.find(
      order => order?.id === route?.params?.sono,
    )?.attachments;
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

    console.log(galleryAttach, docAttach, 'line122');
    setGalleryAttachments(galleryAttach);
    setDocAttachments(docAttach);
    // setPreviousWorkorders(
    //   res?.PreviousWorkorders?.filter(
    //     workorder => workorder?.id !== route?.params?.sono,
    //   ),
    // );
    setLoading(false);
  }, [route?.params?.sono]);

  React.useEffect(() => {
    setSearch('');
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
    console.log(it, 'test');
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
    <View style={LibraryStyles.mainView}>
      <View style={LibraryStyles.subView} />
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={Strings.SEARCH}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT39}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
      />
      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={!pExpanded}
            onToggle={isExpanded => setpExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.PHOTOS)}
                style={LibraryStyles.innerView}>
                <View style={[LibraryStyles.mainIconTxt]}>
                  <View style={[LibraryStyles.iconTxt]}>
                    <Icon
                      name={
                        pExpanded === true
                          ? IconNames.CHEVRONDOWN
                          : IconNames.CHEVRONFORWARD
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Icon
                      name={IconNames.IMAGES}
                      size={IconSizes.SEMISMALL}
                      color={Colors.black}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Text style={LibraryStyles.typeText}>
                      {Strings.RECENTLYVIEWD}
                    </Text>
                  </View>
                </View>
                <View style={LibraryStyles.borderLine} />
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
                <View style={LibraryStyles.mainIconTxt}>
                  <View style={LibraryStyles.iconTxt}>
                    <Icon
                      name={
                        GalleryExpanded === true
                          ? IconNames.CHEVRONDOWN
                          : IconNames.CHEVRONFORWARD
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Icon
                      name={IconNames.IMAGES}
                      size={IconSizes.SEMISMALL}
                      color={Colors.black}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Text style={LibraryStyles.typeText}>
                      {Strings.GALLERY} ({galleryAttachments?.length})
                    </Text>
                  </View>
                </View>
                <View style={LibraryStyles.borderLine} />
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {galleryAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {galleryAttachments?.slice(0, 5).map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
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
                          {galleryAttachments?.length > 5 &&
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
                {imageViewExpanded && galleryAttachments?.length > 5 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(galleryAttachments?.slice(5), 5).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.newSubView}
                              key={it.ID}>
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
                <View style={LibraryStyles.mainIconTxt}>
                  <View style={LibraryStyles.iconTxt}>
                    <Icon
                      name={
                        dExpanded === true
                          ? IconNames.CHEVRONDOWN
                          : IconNames.CHEVRONFORWARD
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Icon
                      name={IconNames.IMAGES}
                      size={IconSizes.SEMISMALL}
                      color={Colors.black}
                      style={LibraryStyles.forwardIcon}
                    />
                    <Text style={LibraryStyles.typeText}>
                      {Strings.DOCUMENTS} ({docAttachments?.length})
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
              <View style={LibraryStyles.borderLine} />
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {docAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {docAttachments.slice(0, 5).map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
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
                          {docAttachments?.length > 5 && !imageViewExpanded && (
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
                {imageViewExpanded && docAttachments.length > 5 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(docAttachments?.slice(3), 3).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.newSubView}
                              key={it.ID}>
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
                    {imageViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setimageViewExpanded(false)}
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
          isExpanded={!NotesExpanded}
          onToggle={isExpanded => setNotesExpanded(isExpanded)}>
          <CollapseHeader>
            <View style={{justifyContent: JustifyContentProps.CONTENTCENTER}}>
              <TouchableOpacity
                onPress={() => funExpand(Strings.WODETAILSNOTES)}
                style={{}}>
                <View
                  style={{
                    flexDirection: FlexProps.DIRECTIONROW,
                    justifyContent: JustifyContentProps.SPACEBETWEEN,
                  }}>
                  <View
                    style={{
                      flexDirection: FlexProps.DIRECTIONROW,
                    }}>
                    <Icon
                      name={
                        !NotesExpanded
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONFORWARDOUTLINE
                      }
                      size={IconSizes.LARGE}
                      color={Colors.shadow}
                      style={LibraryStyles.icon}
                    />
                    <Text style={LibraryStyles.subText}>
                      {Strings.LIBRARYHIST} ({previousWorkorders?.length ?? 0})
                    </Text>
                  </View>

                  <View style={LibraryStyles.onLine} />
                </View>
              </TouchableOpacity>
            </View>
          </CollapseHeader>
          <CollapseBody>
            {loading === false ? (
              <WorkorderList
                workorderList={previousWorkorders}
                params={{...route?.params, cookies: true}}
                navigation={navigation}
              />
            ) : (
              <Loader />
            )}
          </CollapseBody>
        </Collapse> */}
          <View style={LibraryStyles.bottomLineTop} />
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
      <View style={LibraryStyles.bottomLine} />
    </View>
  );
};

export default Library;
