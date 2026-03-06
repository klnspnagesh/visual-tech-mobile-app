import React, {useEffect, useMemo} from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Pressable,
  Alert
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
  TEXTONLY,
} from '../../utils/constants';

import { getWorkOrderAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import { getUserFromStorageAsync } from '../../services/LocalStorage';

import { WoListImageScreen } from '../workorder/modals/wolistimagemodal/WoListImageScreen';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';

import ImageFilled from '../../assets/Images/Galleryimg.png';
import DocFilled from '../../assets/Images/docImg.png';
import PdfIcon from '../../assets/Images/pdfimg.jpg';
import { useFontSize } from '../../components/FontSizeContext';

import { EventRegister } from 'react-native-event-listeners';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useRoute } from '@react-navigation/native';
import { getFileCategory, isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';

const Library = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const isFocused = useIsFocused();
  const {workorderAttachments, setWorkorderAttachments} = useTabData();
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
  const [docAttachments, setDocAttachments] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});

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
    // const user = await getUserFromStorageAsync(Strings.EMPID);
    // const EWDateL = await getUserFromStorageAsync(Strings.EWWWDATE);
    // const LSDateL = await getUserFromStorageAsync(Strings.LASTDATE);
    let attachmentList = await getWorkOrderAttachments(route?.params?.sono,notesTagsTypes.work_order);
    console.log(attachmentList,'attachmentListattachmentList')
    // let galleryAttach = attachmentList.filter(attachment => {
    //   const cat = getFileCategory(attachment.file_type);
    //   return (
    //      cat?.toLowerCase().includes(SMALLIMAGE) ||
    //     cat?.toLowerCase().includes(SMALLVIDEO) ||
    //     cat?.toLowerCase().includes(SMALLAUDIO) ||
    //     cat?.toLowerCase().includes(SIGNATURE)
    //   );
    // });

    // let docAttach = attachmentList?.filter(
    //   attachment =>{
    //     const cat = getFileCategory(attachment.file_type);
    //     return(
    //     cat?.includes(APPLICATIONSLASH)
    //     );
    // });
    setWorkorderAttachments(attachmentList);
    // setDocAttachments(docAttach);
    setLoading(false);
  }, [route?.params?.sono]);

  React.useEffect(() => {
    getPreviousWorkorders();
  }, [getPreviousWorkorders]);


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
        navigation.navigate("WoListImageScreen", {
        activeObject: it,
        workOrderAttachments: workorderAttachments,
        Index: index,                         // calculated index
        handleImageIndex: handleImageIndex,
        HandleAttachmentDeleteModal: HandleAttachmentDeleteModal,
        AttachmentCloseModal: AttachmentCloseModal,
        deleteModal: deleteModal,
        attachmentItem: attachmentItem,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
          specificStepItem:attachmentItem.reference_id
      });
    }
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(workorderAttachments[activeIndex]);
  };

  React.useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      'EventListener for Library add',
      inpObj => {
        // if (!inpObj?.file_type?.includes('application')) {
          // For gallery attachments
          setWorkorderAttachments(prevState => {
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
        // } else {
        //   // For document attachments
        //   setDocAttachments(prevState => {
        //     const existsIndex = prevState.findIndex(
        //       item =>
        //         (item?.id && item.id === inpObj.id) ||
        //         (item?.local_id && item.local_id === inpObj.local_id),
        //     );
        //     if (existsIndex !== -1) {
        //       // Replace existing item
        //       const newState = [...prevState];
        //       newState[existsIndex] = inpObj;
        //       return newState;
        //     } else {
        //       return [...prevState, inpObj];
        //     }
        //   });
        // }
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
   const updateStepArray = useWorkflowDataStore.getState().updateStepArray;
  const { updateIndex } = options || {};
  const refId = Number(attachmentItem?.reference_id);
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

  const currentIndex = workorderAttachments.findIndex(
    item =>
      item?.attachment_name?.toString() === normalizedId ||
      item?.filename?.toString() === normalizedId
  );

  const updatedAttachments = filterAttachments(workorderAttachments);
  // const updatedDocAttachments = filterAttachments(docAttachments);

  // if (updatedGalleryAttachments.length !== workorderAttachments.length) {
    setWorkorderAttachments(updatedAttachments);
  // }
  // if (updatedDocAttachments.length !== docAttachments.length) {
  //   setDocAttachments(updatedDocAttachments);
  // }
   refId && updateStepArray(refId, 'attachment_list', currentAttachments => {
      return currentAttachments.filter(
        att =>
          !(
            String(att?.attachment_name) === attachName ||
            String(att?.filename) === attachName
          ),
      );
    });
  if (!updateIndex && currentIndex !== -1) {
    const isLastAttachment = currentIndex === workorderAttachments.length - 1;
    const nextIndex = isLastAttachment ? 0 : currentIndex+1;
     setImageindex(nextIndex-1);
     SetWoImage(workorderAttachments[nextIndex]);
    // handleImageIndex(nextIndex);
  }

  if (updateIndex || updatedAttachments.length === 0) {
    setTimeout(() => setImageModalVisible(false), 100);
  }
};

  const mediaAttachments = useMemo(() => {
    if (!workorderAttachments?.length) return [];
    return workorderAttachments?.filter(attachment => {
      const cat = getFileCategory(attachment.file_type);
      return (
        cat?.toLowerCase().includes(SMALLIMAGE) ||
        cat?.toLowerCase().includes(SMALLVIDEO) ||
        cat?.toLowerCase().includes(SMALLAUDIO) ||
        cat?.toLowerCase().includes(SIGNATURE) || cat?.toLowerCase().includes(TEXTONLY)
      );
    });
  }, [workorderAttachments])

  const documentAttachments = useMemo(() => {
    if (!workorderAttachments?.length) return [];
    return workorderAttachments?.filter(
      attachment => {
        const cat = getFileCategory(attachment.file_type);
        return (
          cat?.includes(APPLICATIONSLASH)
        );
      });
  }, [workorderAttachments])

  return (
    <View style={LibraryStyles.mainView}>
      <View style={LibraryStyles.subView} />
      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <Pressable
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
                        {Strings.GALLERY} ({mediaAttachments?.length})
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {mediaAttachments?.map((data, index) => (
                      <View
                        style={Workorderstyles.mediaimageLeft}
                        key={
                          data?.attachment_name || parseInt(data?.attachment_id)
                        }>

                        <Pressable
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
                          ) : isText(data?.file_type) ? (
                            <Image
                              source={require('../../assets/Images/Notes.png')}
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
                          ):''}
                        </Pressable>
                      </View>
                    ))}
                  </View>
                )}
                {imageViewExpanded && mediaAttachments?.length > 5 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(mediaAttachments?.slice(5), 5).map(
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
                                <Pressable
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
                                </Pressable>
                              </View>
                            ))}
                          </View>
                        );
                      },
                    )}

                    {imageViewExpanded === true && (
                      <Pressable
                        onPress={() => setimageViewExpanded(false)}
                        style={Workorderstyles.newView}
                        hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name={IconNames.CHEVRONUPOUTLINE}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </Pressable>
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
              <Pressable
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
                        {Strings.DOCUMENTS} ({documentAttachments?.length})
                      </Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {documentAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {documentAttachments.map((data, index) => (
                          <View
                            style={Workorderstyles.mediaimageLeft}
                            key={index}>
                            <Pressable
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
                            </Pressable>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
                {imageViewExpanded && documentAttachments.length > 5 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(documentAttachments?.slice(3), 3).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((it, index) => (
                            <View
                              style={Workorderstyles.newSubView}
                              key={it.ID}>
                              <Pressable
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
                              </Pressable>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {imageViewExpanded === true && (
                      <Pressable
                        onPress={() => setimageViewExpanded(false)}
                        style={Workorderstyles.newView}
                        hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name={Strings.UPARROW}
                          size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </Pressable>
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
        workOrderAttachments={workorderAttachments}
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
