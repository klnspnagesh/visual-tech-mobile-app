import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  // Alert,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import EquipmentLibraryStyles from './EquipmentLibraryStyles';
import {useIsFocused} from '@react-navigation/native';
import Strings from '../../../utils/Strings';
import FileViewer from 'react-native-file-viewer';
import {IconSizes, IconNames, increaseIconSize} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import Loader from '../../../utils/Loader';
import {getWorkorderAttachments} from '../../../services/WorkOrderService';
import {LibraryCategories} from '../../../utils/Values';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {notesTagsTypes, PDFVIEW} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {getEquipmentLibrary} from '../../../services/WorkFlowService';
import db from '../../../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import {useFontSize} from '../../../components/FontSizeContext';
import {EventRegister} from 'react-native-event-listeners';

const EquipmentLibrary = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();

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
  const [search, setSearch] = React.useState('');
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [docAttachments, setDocAttachments] = React.useState([]);
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [eqptWoAttachments, seteqptWoAttachments] = React.useState([]);
  const [base64Images, setBase64Images] = React.useState([]);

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
    //   if (res.data.file_type.includes('pdf')) {
    //     SubNavigation({
    //       to: PDFVIEW,
    //       params: {
    //         uri: res.data?.attachment,
    //         file_type: res.data?.file_type,
    //       },
    //       navigation: navigation,
    //     });
    //   } else {
    FileViewer.open(data?.path_url)
      .then(() => {})
      .catch(error => {});
    //   }
    // }
  };

  React.useEffect(() => {
    const getImageBase64 = async () => {
      const images = [];
      for (const attachment of eqptWoAttachments) {
        const imagePath = attachment.original_path_url;
        try {
          const response = await RNFetchBlob.fs.readFile(imagePath, 'base64');
          attachment.thumbnail = response;
          images.push(response);
        } catch (error) {
          images.push(null);
        }
      }
      setBase64Images(images);
      setLoading(false);
    };

    getImageBase64();
  }, [eqptWoAttachments]);

  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      'EventListener for Equipment Library add',
      inpObj => {
        !inpObj?.file_type?.includes('application')
          ? seteqptWoAttachments(prevState => [...prevState, inpObj])
          : setDocAttachments(prevState => [...prevState, inpObj]);
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [eqptWoAttachments]);

  // const getWoEquipmentAttachments = React.useCallback(async () => {
  //   setLoading(true);
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM attachment attach inner join work_order_equipment woeq on attach.workorder_id=woeq.work_order_id  WHERE woeq.equipment_id=?',
  //       [route.params.equipmentId],
  //       (_, results) => {
  //         if (results.rows.length > 0) {
  //           let woEqptAttachments = [];
  //           for (let i = 0; i < results.rows.length; i++) {
  //             woEqptAttachments.push(results.rows.item(i));
  //           }
  //           console.log(woEqptAttachments, 'lineakjgsdjha16555');
  //           seteqptWoAttachments(woEqptAttachments);
  //           setLoading(false);
  //         } else {
  //           setLoading(false);
  //         }
  //       },
  //       (_, error) => {
  //         setLoading(false);
  //       },
  //     );
  //   });
  // }, [route.params.equipmentId]);

  const getWoEquipmentAttachments = React.useCallback(async () => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM attachment WHERE reference_id=? AND reference_type=?',
        [route.params.equipmentId, notesTagsTypes.equipment],
        (_, results) => {
          if (results.rows.length > 0) {
            let woEqptAttachments = [];
            for (let i = 0; i < results.rows.length; i++) {
              woEqptAttachments.push(results.rows.item(i));
            }

            seteqptWoAttachments(woEqptAttachments);
            setLoading(false);
          } else {
            setLoading(false);
          }
        },
        (_, error) => {
          setLoading(false);
        },
      );
    });
  }, [route.params.equipmentId]);

  React.useEffect(() => {
    // Alert.alert('eqptlibrary');
    getWoEquipmentAttachments();
  }, [getWoEquipmentAttachments]);

  // const getPreviousWorkorders = React.useCallback(async () => {
  //   setLoading(true);
  //   const response = await getEquipmentLibrary(route?.params?.equipmentId);
  //   let galleryAttach = response?.data?.gallery;
  //   let docAttach = response?.data?.documents;
  //   setGalleryAttachments(galleryAttach);
  //   setDocAttachments(docAttach);
  //   setLoading(false);
  // }, [route?.params?.equipmentId]);

  // React.useEffect(() => {
  //   setSearch('');
  //   getPreviousWorkorders();
  // }, [getPreviousWorkorders, isFocused]);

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
    SetWoImage(eqptWoAttachments[activeIndex]);
    setGalleryAttachments(galleryAttachments);
  };

  return (
    <View style={EquipmentLibraryStyles.mainView}>
      <View style={EquipmentLibraryStyles.subView} />
      {/* <Search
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
      /> */}
      {!loading ? (
        <ScrollView>
          {/* <Collapse
            isExpanded={!pExpanded}
            onToggle={isExpanded => setpExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.PHOTOS)}
                style={EquipmentLibraryStyles.innerView}>
                <View style={[EquipmentLibraryStyles.mainIconTxt]}>
                  <View style={[EquipmentLibraryStyles.iconTxt]}>
                    <Image
                      source={require('../../../assets/Images/recent.png')}
                      style={EquipmentLibraryStyles.forwardIcon}
                    />
                    <Text style={EquipmentLibraryStyles.typeText}>
                      {Strings.RECENTLYVIEWD}
                    </Text>
                  </View>
                </View>
                <View style={EquipmentLibraryStyles.borderLine} />
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody />
          </Collapse> */}

          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View style={EquipmentLibraryStyles.mainIconTxt}>
                  <View style={EquipmentLibraryStyles.iconTxt}>
                    <Image
                      source={require('../../../assets/Images/GalleryLib.png')}
                      style={EquipmentLibraryStyles.forwardIcon(iconSize)}
                    />
                    <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
                      {Strings.GALLERY}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {eqptWoAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {/* {eqptWoAttachments.map((attachment, index) => (
                          <View>
                            {!attachment?.file_type.startsWith(
                              'application/',
                            ) && (
                              <TouchableOpacity
                                key={index}
                                onPress={() =>
                                  NavigateToImage(attachment, index)
                                }>
                                <View style={{flex: 1, paddingHorizontal: 3}}>
                                  <Image
                                    source={{
                                      uri: attachment?.thumbnail?.includes(
                                        'base64',
                                      )
                                        ? attachment?.thumbnail
                                        : `data:${attachment?.file_type};base64,${attachment?.thumbnail}`,
                                    }}
                                    style={Workorderstyles.mediaImageStyle(
                                      iconSize,
                                    )}
                                  />
                                </View>
                              </TouchableOpacity>
                            )}
                          </View>
                        ))} */}

                        {eqptWoAttachments?.map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(data, index)}>
                              {data.file_type.startsWith('image/') ? (
                                <Image
                                  key={data.id}
                                  source={{
                                    uri: data?.thumbnail?.includes('base64')
                                      ? data?.thumbnail
                                      : `data:${data?.file_type};base64,${data?.thumbnail}`,
                                  }}
                                  style={[
                                    Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                                    {
                                      transform: [
                                        {
                                          rotate:
                                            data?.attachment_name?.includes(
                                              'undefined',
                                            ) ||
                                            data?.attachment_name?.includes(
                                              'Screenshot',
                                            )
                                              ? '0deg'
                                              : '0deg',
                                        },
                                      ],
                                    },
                                  ]}
                                />
                              ) : data.file_type.startsWith('audio/') ? (
                                <Image
                                  key={data.id}
                                  source={require('../../../assets/Images/audio.png')}
                                  style={[
                                    Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                                    {
                                      transform: [
                                        {
                                          rotate:
                                            data?.attachment_name?.includes(
                                              'undefined',
                                            ) ||
                                            data?.attachment_name?.includes(
                                              'Screenshot',
                                            )
                                              ? '0deg'
                                              : '0deg',
                                        },
                                      ],
                                    },
                                  ]}
                                />
                              ) : (
                                <Image
                                  source={require('../../../assets/Images/videoimage.png')}
                                  style={[
                                    Workorderstyles.mediaImageStyle(iconSize), // Remove the extra comma here
                                    {
                                      transform: [
                                        {
                                          rotate:
                                            data?.attachment_name?.includes(
                                              'undefined',
                                            ) ||
                                            data?.attachment_name?.includes(
                                              'Screenshot',
                                            )
                                              ? '0deg'
                                              : '0deg',
                                        },
                                      ],
                                    },
                                  ]}
                                />
                              )}
                            </TouchableOpacity>
                          </View>
                        ))}
                        {/* <View>
                          {galleryAttachments?.length > 5 &&
                            !imageViewExpanded && (
                              <TouchableOpacity
                                onPress={() => setimageViewExpanded(true)}
                                style={Workorderstyles.newView}>
                                <Image
                                  source={require('../../../assets/Images/elipsehorizontal.png')}
                                  style={Workorderstyles.mediaimgthreedots}
                                />
                              </TouchableOpacity>
                            )}
                        </View> */}
                      </View>
                    )}
                  </View>
                )}
                {/* {imageViewExpanded && galleryAttachments?.length > 5 && (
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
                )} */}
              </View>
            </CollapseBody>
          </Collapse>

          {/* <Collapse
            isExpanded={dExpanded}
            onToggle={isExpanded => setdExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={EquipmentLibraryStyles.mainIconTxt}>
                  <View style={EquipmentLibraryStyles.iconTxt}>
                    <Image
                      source={require('../../../assets/Images/DocumentLib.png')}
                      style={EquipmentLibraryStyles.forwardIcon(iconSize)}
                    />
                    <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
                      {Strings.DOCUMENTS}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {eqptWoAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {eqptWoAttachments.slice(0, 5).map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            {data?.file_type.startsWith('application/') && (
                              <TouchableOpacity
                                onPress={() => NavigateToImage(data, index)}>
                                <Image
                                  key={data.id}
                                  source={require('../../../assets/Images/pdfIcon.png')}
                                  style={Workorderstyles.mediaImageStyle(
                                    iconSize,
                                  )}
                                />
                              </TouchableOpacity>
                            )}
                          </View>
                        ))}
                        <View>
                          {eqptWoAttachments?.length > 5 &&
                            !imageViewExpanded && (
                              <TouchableOpacity
                                onPress={() => setimageViewExpanded(true)}
                                style={Workorderstyles.newView}>
                                <Image
                                  source={require('../../../assets/Images/elipsehorizontal.png')}
                                  style={Workorderstyles.mediaimgthreedots(
                                    iconSize,
                                  )}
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
                                  style={Workorderstyles.mediaImageStyle(
                                    iconSize,
                                  )}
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
                        style={Workorderstyles.newView} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name="chevron-up-outline"
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse> */}
          <View style={EquipmentLibraryStyles.bottomLineTop} />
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
      <View style={EquipmentLibraryStyles.bottomLine} />
    </View>
  );
};

export default EquipmentLibrary;
