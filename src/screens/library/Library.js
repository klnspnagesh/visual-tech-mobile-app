import React, {useEffect} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LibraryStyles from './LibraryStyles';
import { useIsFocused } from '@react-navigation/native';
import Strings from '../../utils/Strings';
import {
  IconSizes,
  IconNames,
  FlexProps,
  increaseIconSize,
  LibraryCategories,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import {
  PDF,
  APPLICATIONSLASH,
  TEXTPLAIN,
  SMALLIMAGE,
  SMALLVIDEO,
  SMALLAUDIO,
  notesTagsTypes,
  PDFCOMVIEW,
  SIGNATURE,
} from '../../utils/constants';

import { getWorkOrderAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import { getUserFromStorageAsync } from '../../services/LocalStorage';

import { WoListImageModal } from '../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';

import ImageFilled from '../../assets/Images/Galleryimg.png';
import DocFilled from '../../assets/Images/docImg.png';
import PdfIcon from '../../assets/Images/pdfimg.jpg';
import { useFontSize } from '../../components/FontSizeContext';

import { EventRegister } from 'react-native-event-listeners';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { processSocketWorkOrderData } from '../workflow/SocketWorkflows/handleSocketWorkflows';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useRoute } from '@react-navigation/native';
import { getFileCategory, isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';

const Library = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();
  const isFocused = useIsFocused();
  const [pExpanded, setpExpanded] = React.useState(false);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [partsExpanded, setpartsExpanded] = React.useState(false);
  const [mExpanded, setmExpanded] = React.useState(false);
  const [uExpanded, setuExpanded] = React.useState(false);
  const [IExpanded, setIExpanded] = React.useState(false);
  const [SExpanded, setSExpanded] = React.useState(false);
  const [interExpanded, setinterExpanded] = React.useState(false);
  const [vExpanded, setvExpanded] = React.useState(false);
  const [yExpanded, setyExpanded] = React.useState(false);
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [docAttachments, setDocAttachments] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const routeDeatils = useRoute()
    const {
      workflows,
      setworkflows,
      expandedSteps,
      setExpandedSteps,
      setWorkOrderList,
      setServiceOrderNotes,
      setworkodrDetailsTags
    } = useTabData();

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

const showWorkOrderMediaHandle = () => {
  const shouldExpandAll = !(GalleryExpanded && dExpanded);
  setGalleryExpanded(shouldExpandAll);
  setdExpanded(shouldExpandAll);
};

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_MEDIA',
      _newStatus => {
        showWorkOrderMediaHandle();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrderMediaHandle]);
  


  const showPdfFun = async data => {
    try {
      if (data.file_type.includes(PDF)) {
        // FileViewer.open(data.original_file_path)
        //   .then(() => {})
        //   .catch(error => {});
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: data?.attachment_name,
            filePath: data?.original_file_path,
            workorder: route?.params?.sono,
            action: 'view',
          },
        });
      }
    } catch (err) {}
  };

  const getPreviousWorkorders = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const EWDateL = await getUserFromStorageAsync(Strings.EWWWDATE);
    const LSDateL = await getUserFromStorageAsync(Strings.LASTDATE);
    let attachmentList = await getWorkOrderAttachments(route?.params?.sono);
    let galleryAttach = attachmentList.filter(attachment => {
      const cat = getFileCategory(attachment.file_type);
      return (
         cat?.toLowerCase().includes(SMALLIMAGE) ||
        cat?.toLowerCase().includes(SMALLVIDEO) ||
        cat?.toLowerCase().includes(SMALLAUDIO) ||
        cat?.toLowerCase().includes(SIGNATURE)
      );
    });

    let docAttach = attachmentList?.filter(
      attachment =>{
        const cat = getFileCategory(attachment.file_type);
        return(
        cat?.includes(APPLICATIONSLASH)
        );
    });
    setGalleryAttachments(galleryAttach);
    setDocAttachments(docAttach);
    setLoading(false);
  }, [route?.params?.sono]);

  React.useEffect(() => {
    getPreviousWorkorders();
  }, [getPreviousWorkorders, isFocused]);

  React.useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    if(routeDeatils.name === "Media Center") {
      setSocketUpdate(fetchFlag, workOrderData);
    }
  }, [getFlagForSocketRender]);

const setSocketUpdate = React.useCallback(
  async (fetchFlag, workOrderData) => {
    const sono = Number(route?.params?.sono);

    try {
      // Handle array payloads
      if (fetchFlag && Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [firstEntry] = workOrderData;
        const workOrderId = Number(firstEntry?.work_order_id);

        if (workOrderId !== sono) return;

        const syncData = firstEntry?.objects?.[0];
        const isAttachmentInsert =
          firstEntry?.operation === 'INSERT' &&
          firstEntry?.tableName === 'attachment' &&
          syncData?.reference_type === notesTagsTypes.work_order;

        if (isAttachmentInsert) {
          const syncAttachmentName = syncData?.attachment_name?.toString();

          const alreadyExists = galleryAttachments?.some(
            item => item?.attachment_name?.toString() === syncAttachmentName
          );

          if (!alreadyExists) {
            const newAttachments = await getWorkOrderAttachments(syncData?.work_order_id);

            setGalleryAttachments(prev => {
              const existingNames = new Set(
                prev.map(item => item?.attachment_name?.toString())
              );
              const uniqueNewAttachments = newAttachments.filter(
                item => !existingNames.has(item?.attachment_name?.toString())
              );
              return [...prev, ...uniqueNewAttachments];
            });
          }
        } else {

          // The Reason for comment this code is because of the state workflows state reset when syncing was trigger. So currently commenting this code, Please cross check with the workflows when uncomment this piece of code, it leads to crash in syncing.

          // await processSocketWorkOrderData({
          //   fetchFlag,
          //   workOrderData,
          //   sono,
          //   workflows,
          //   setworkflows,
          //   resetFlagForSocketRender,
          //   expandedSteps,
          //   setExpandedSteps,
          //   setWorkOrderList,
          //   setServiceOrderNotes,
          //   setworkodrDetailsTags,
          // });
        }

        return;
      }

      // Handle object payloads (non-array)
      if (
        typeof workOrderData === 'object' &&
        workOrderData !== null &&
        !Array.isArray(workOrderData)
      ) {
        const { operation, tableName, objects } = workOrderData;
        const objectData = objects?.[0];
        const workOrderId = Number(objectData?.work_order_id);

        if (workOrderId !== sono) return;

        if (operation === 'DELETE' && tableName === 'attachment') {
          const fileName = objectData?.file_name?.toString();
          if (fileName) TotalAttachmentsFilter(fileName);
        } else {
          // The Reason for comment this code is because of the state workflows state reset when syncing was trigger. So currently commenting this code, Please cross check with the workflows when uncomment this piece of code, it leads to crash in syncing.
          // await processSocketWorkOrderData({
          //   fetchFlag,
          //   workOrderData,
          //   sono,
          //   workflows,
          //   setworkflows,
          //   resetFlagForSocketRender,
          //   expandedSteps,
          //   setExpandedSteps,
          //   setWorkOrderList,
          //   setServiceOrderNotes,
          //   setworkodrDetailsTags,
          // });
        }
      }
    } catch (error) {
      console.error('Error in setSocketUpdate:', error);
    }
  },
  [galleryAttachments, route?.params?.sono]
);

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
    if (isPdf(it.file_type)) {
      showPdfFun(it);
      setImageModalVisible(false);
    } else if(isText(it.file_type) || isDoc(it?.file_type)){
      FileViewer.open(it?.original_file_path)
        .then(() => {})
        .catch(error => {});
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
  };

  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      'EventListener for Library add',
      inpObj => {
        if (!inpObj?.file_type?.includes('application')) {
          // For gallery attachments
          setGalleryAttachments(prevState => {
            const existsIndex = prevState.findIndex(
              item =>
                (item?.id && item.id === inpObj.id) ||
                (item?.local_id && item.local_id === inpObj.local_id),
            );
            if (existsIndex !== -1) {
              // Replace existing item
              const newState = [...prevState];
              newState[existsIndex] = inpObj;
              return newState;
            } else {
              return [...prevState, inpObj];
            }
          });
        } else {
          // For document attachments
          setDocAttachments(prevState => {
            const existsIndex = prevState.findIndex(
              item =>
                (item?.id && item.id === inpObj.id) ||
                (item?.local_id && item.local_id === inpObj.local_id),
            );
            if (existsIndex !== -1) {
              // Replace existing item
              const newState = [...prevState];
              newState[existsIndex] = inpObj;
              return newState;
            } else {
              return [...prevState, inpObj];
            }
          });
        }
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, []); // ✅ Empty deps to subscribe only once

  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

const removeAttachment = (attachName, options) => {
  const { updateIndex } = options || {};

  if (!attachName) return;

  const normalizedId = attachName.toString();

  const filterAttachments = attachments =>
    (attachments || []).filter(
      item =>
        !(
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId
        )
    );

  const currentIndex = galleryAttachments.findIndex(
    item =>
      item?.attachment_name?.toString() === normalizedId ||
      item?.filename?.toString() === normalizedId
  );

  const updatedGalleryAttachments = filterAttachments(galleryAttachments);
  const updatedDocAttachments = filterAttachments(docAttachments);

  if (updatedGalleryAttachments.length !== galleryAttachments.length) {
    setGalleryAttachments(updatedGalleryAttachments);
  }
  if (updatedDocAttachments.length !== docAttachments.length) {
    setDocAttachments(updatedDocAttachments);
  }

  if (!updateIndex && currentIndex !== -1) {
    const isLastAttachment = currentIndex === galleryAttachments.length - 1;
    const nextIndex = isLastAttachment ? 0 : currentIndex+1;
     setImageindex(nextIndex-1);
     SetWoImage(galleryAttachments[nextIndex]);
    // handleImageIndex(nextIndex);
  }

  if (updateIndex || updatedGalleryAttachments.length === 0) {
    setTimeout(() => setImageModalVisible(false), 100);
  }
};


  return (
    <View style={LibraryStyles.mainView}>
      <View style={LibraryStyles.subView} />
      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View>
                  <View style={LibraryStyles.iconTxt}>
                    <View style={styles.funLnline}>
                      <Image
                        source={ImageFilled}
                        resizeMode="contain"
                        style={LibraryStyles.forwardIcon(iconSize)}
                      />
                      <Text style={LibraryStyles.typeText(fontSize)}>
                        {Strings.GALLERY} ({galleryAttachments?.length})
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {galleryAttachments?.map((data, index) => (
                      <View
                        style={Workorderstyles.mediaimageLeft}
                        key={
                          data?.attachment_name || parseInt(data?.attachment_id)
                        }>
                        <TouchableOpacity
                          onPress={() => NavigateToImage(data, index)}
                          onLongPress={() => HandleAttachmentDeleteModal(data)}>
                          {isImage(data?.file_type) ? (
                            <Image
                              key={
                                parseInt(data?.attachment_id) ||
                                parseInt(data?.id)
                              }
                              source={
                                data?.thumbnail.includes(Strings.BASE64)
                                  ? { uri: data?.thumbnail }
                                  : {
                                    uri: `data:${data?.file_type};base64,${data?.thumbnail}`,
                                  }
                              }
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
                          ) : isAudio(data?.file_type) ? (
                            <Image
                              key={
                                parseInt(data?.attachment_id) ||
                                parseInt(data?.id)
                              }
                              source={require('../../assets/Images/audio.png')}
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
                          ) : isVideo(data?.file_type) ? (
                            <Image
                              source={require('../../assets/Images/videoimage.png')}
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
                          ) : ''}
                        </TouchableOpacity>
                      </View>
                    ))}
                  </View>
                )}
                {imageViewExpanded && galleryAttachments?.length > 5 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(galleryAttachments?.slice(5), 5).map(
                      (chunk, rowIndex) => {
                        const startIndex = 5 + rowIndex * 5;

                        return (
                          <View
                            key={rowIndex}
                            style={Workorderstyles.secondimgExpanded}>
                            {chunk.map((it, index) => (
                              <View
                                style={Workorderstyles.newSubView}
                                key={it.ID}>
                                <TouchableOpacity
                                  onPress={() =>
                                    NavigateToImage(it, startIndex + index)
                                  }
                                  onLongPress={() =>
                                    HandleAttachmentDeleteModal(it)
                                  }>
                                  {isImage(it?.file_type) ? ( // Check if the file type starts with 'image/'
                                    <Image
                                      key={
                                        parseInt(it?.attachment_id) ||
                                        parseInt(it?.id)
                                      }
                                      source={
                                        it?.thumbnail.includes(Strings.BASE64)
                                          ? { uri: it?.thumbnail }
                                          : {
                                            uri: `data:${it.file_type};base64,${it.thumbnail}`,
                                          }
                                      }
                                      style={Workorderstyles.mediaImageStyle(
                                        iconSize,
                                      )}
                                    />
                                  ) : isVideo(it?.file_type) ? (
                                    <Image
                                      source={require('../../assets/Images/videoimage.png')}
                                      style={Workorderstyles.mediaImageStyle(
                                        iconSize,
                                      )}
                                    />
                                  ) : isAudio(it?.file_type) ? (
                                    <Image
                                      source={require('../../assets/Images/audio.png')}
                                      style={Workorderstyles.mediaImageStyle(
                                        iconSize,
                                      )}
                                    />
                                  ) : (
                                    ''
                                  )}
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
                        style={Workorderstyles.newView}
                        hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name={IconNames.CHEVRONUPOUTLINE}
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
          </Collapse>

          <Collapse
            isExpanded={dExpanded}
            onToggle={isExpanded => setdExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={LibraryStyles.mainIconTxt}>
                  <View style={LibraryStyles.iconTxt}>
                    <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                      <Image
                        source={DocFilled}
                        resizeMode="contain"
                        style={LibraryStyles.forwardIconDocs(iconSize)}
                      />
                      <Text style={LibraryStyles.typeText(fontSize)}>
                        {Strings.DOCUMENTS} ({docAttachments?.length})
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {docAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {docAttachments.map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(data, index)}
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(data)
                              }>
                              <Image
                                source={PdfIcon}
                                style={Workorderstyles.mediaImageStyle(
                                  iconSize,
                                )}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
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
                                onPress={() => NavigateToImage(it, index)}
                                onLongPress={() =>
                                  HandleAttachmentDeleteModal(it)
                                }>
                                <Image
                                  source={{ uri: it.thumbnail }}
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
                        style={Workorderstyles.newView}
                        hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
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
            </CollapseBody>
          </Collapse>
          <View style={LibraryStyles.bottomLineTop} />
        </ScrollView>
      ) : (
        <Loader />
      )}
      {ImageModalVisible && <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        workOrderAttachments={galleryAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
        HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: false })}
        specificStepItem={attachmentItem?.reference_id}
      />}

      {deleteModal && <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
        specificStepItem={attachmentItem?.reference_id}
      />}
      <View style={LibraryStyles.bottomLine} />
    </View>
  );
};

export default Library;

const styles = StyleSheet.create({
  funLnline: { flexDirection: FlexProps.DIRECTIONROW },
});
