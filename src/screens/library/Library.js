import React, { useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Pressable,
  FlatList,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';

import LibraryStyles from './LibraryStyles';
import { useIsFocused } from '@react-navigation/native';
import Strings from '../../utils/Strings';
import { FlexProps, LibraryCategories } from '../../utils/Values';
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
import Workorderstyles from '../workorder/workorder/WorkorderStyles';

import ImageFilled from '../../assets/Images/Galleryimg.png';
import DocFilled from '../../assets/Images/docImg.png';
import PdfIcon from '../../assets/Images/pdfimg.jpg';

import { useFontSize } from '../../components/FontSizeContext';
import { EventRegister } from 'react-native-event-listeners';

import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { SubNavigation } from '../../navigation/SubNavigation';

import {
  getFileCategory,
  isAudio,
  isDoc,
  isImage,
  isPdf,
  isText,
  isVideo,
} from '../workorder/workorder/workOrderUtils/WorkOrderUtils';

import FileViewer from 'react-native-file-viewer';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';

const Library = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const isFocused = useIsFocused();

  const { workorderAttachments, setWorkorderAttachments } = useTabData();

  const [pExpanded, setpExpanded] = React.useState(false);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);

  const [loading, setLoading] = React.useState(true);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);

  const [deleteModal, setDeleteModal] = React.useState(false);
  const [isItLongPress, setisItLongPress] = React.useState(false);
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
    } catch (err) { }
  };


  const getPreviousWorkorders = React.useCallback(async () => {
    setLoading(true);
    let attachmentList = await getWorkOrderAttachments(route?.params?.sono);
    setWorkorderAttachments(attachmentList);
    setLoading(false);
  }, [route?.params?.sono]);

  React.useEffect(() => {
    getPreviousWorkorders();
  }, [getPreviousWorkorders]);


  useEffect(() => {
    const listener = EventRegister.addEventListener(
      'EventListener for Library add',
      newAttachment => {
        setWorkorderAttachments(prev => {
          if (!newAttachment) return prev;

          const existsIndex = prev.findIndex(item =>
            (item?.id && item.id === newAttachment.id) ||
            (item?.local_id && item.local_id === newAttachment.local_id) ||
            (item?.attachment_name && item.attachment_name === newAttachment.attachment_name)
          );

          if (existsIndex !== -1) {
            const updated = [...prev];
            updated[existsIndex] = newAttachment;
            return updated;
          }

          return [...prev, newAttachment];
        });
      }
    );

    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, []);


  const mediaAttachments = useMemo(() => {
    if (!workorderAttachments?.length) return [];

    return workorderAttachments.filter(attachment => {
      const cat = getFileCategory(attachment.file_type);
      return (
        cat?.toLowerCase().includes(SMALLIMAGE) ||
        cat?.toLowerCase().includes(SMALLVIDEO) ||
        cat?.toLowerCase().includes(SMALLAUDIO) ||
        cat?.toLowerCase().includes(SIGNATURE) || cat?.toLowerCase().includes(TEXTONLY)
      );
    });
  }, [workorderAttachments]);


  const documentAttachments = useMemo(() => {
    if (!workorderAttachments?.length) return [];

    return workorderAttachments.filter(attachment => {
      const cat = getFileCategory(attachment.file_type);
      return cat?.includes(APPLICATIONSLASH);
    });
  }, [workorderAttachments]);


  const NavigateToImage = (it, index) => {
    if (isPdf(it.file_type)) {
      showPdfFun(it);
    } else if (isText(it.file_type) || isDoc(it?.file_type)) {
      FileViewer.open(it?.original_file_path).catch(() => { });
    } else {
      navigation.navigate("WoListImageScreen", {
        activeObject: it,
        workOrderAttachments: mediaAttachments,
        Index: index,
        handleImageIndex,
        HandleAttachmentDeleteModal,
        AttachmentCloseModal,
        deleteModal,
        attachmentItem,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
        removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
        specificStepItem: attachmentItem.reference_id
      });
    }
  };


  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(mediaAttachments[activeIndex]);
  };


  const HandleAttachmentDeleteModal = (item,value) => {
   setisItLongPress(value)
    setDeleteModal(true);
    setAttachmentItem(item);
  };


  const AttachmentCloseModal = () => setDeleteModal(false);


  const removeAttachment = (attachName, options = {}) => {
    const updateStepArray = useWorkflowDataStore.getState().updateStepArray;
    const { updateIndex } = options;
    if (!attachName) return;
    setDeleteModal(false);
    const normalizedId = attachName.toString();
    const currentIndex = mediaAttachments.findIndex(
      item =>
        item?.attachment_name?.toString() === normalizedId ||
        item?.filename?.toString() === normalizedId
    );
    const updatedMaster = workorderAttachments.filter(
      item =>
        !(
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId
        )
    );
    setWorkorderAttachments(updatedMaster);
    const updatedMedia = updatedMaster.filter(item => {
      const cat = getFileCategory(item.file_type);
      return (
        cat?.toLowerCase().includes(SMALLIMAGE) ||
        cat?.toLowerCase().includes(SMALLVIDEO) ||
        cat?.toLowerCase().includes(SMALLAUDIO) ||
        cat?.toLowerCase().includes(SIGNATURE)
      );
    });
    const refId = Number(attachmentItem?.reference_id);
    if (refId) {
      updateStepArray(refId, "attachment_list", current =>
        current.filter(
          att =>
            !(
              String(att?.attachment_name) === attachName ||
              String(att?.filename) === attachName
            )
        )
      );
    }

    if (updatedMedia.length === 0) {
      navigation.goBack();
      return;
    }

    const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;

    if(!isItLongPress){
    navigation.navigate("WoListImageScreen", {
      activeObject: updatedMedia[newIndex],
      workOrderAttachments: updatedMedia,
      Index: newIndex,
      handleImageIndex,
      HandleAttachmentDeleteModal,
      AttachmentCloseModal,
      attachmentItem,
      deleteAttachment: removeAttachment,
      TotalAttachmentsFilter: name => removeAttachment(name, { updateIndex: false }),
      screenName: "WorkOrderList",
      specificStepItem: attachmentItem.reference_id
    });
    }};


  const renderAttachmentItem = useCallback(
    ({ item, index }) => (
      <View style={Workorderstyles.mediaimageLeft}>
        <Pressable
          onPress={() => NavigateToImage(item, index)}
          onLongPress={() => HandleAttachmentDeleteModal(item,true)}  
        >
          {isImage(item?.file_type) ? (
            <Image
              source={
                item?.thumbnail?.includes(Strings.BASE64)
                  ? { uri: item?.thumbnail }
                  : { uri: `data:${item?.file_type};base64,${item?.thumbnail}` }
              }
              style={[Workorderstyles.mediaImageStyle(iconSize)]}
            />
          ) : isAudio(item?.file_type) ? (
            <Image
              source={require('../../assets/Images/audio.png')}
              style={Workorderstyles.mediaImageStyle(iconSize)}
            />
          ) : isVideo(item?.file_type) ? (
            <Image
              source={require('../../assets/Images/videoimage.png')}
              style={Workorderstyles.mediaImageStyle(iconSize)}
            />
          ) : isText(item?.file_type) ? (
            <Image
              source={require('../../assets/Images/Notes.png')}
              style={Workorderstyles.mediaImageStyle(iconSize)
              }
            />
          ) : null}

        </Pressable>
      </View>
    ),
    [NavigateToImage, HandleAttachmentDeleteModal, iconSize]
  );


  return (
    <View style={LibraryStyles.mainView}>
      <View style={LibraryStyles.subView} />
      {!loading ? (
        <ScrollView>

          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={setGalleryExpanded}
          >
            <CollapseHeader>
              <Pressable onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View>
                  <View style={LibraryStyles.iconTxt}>
                    <View style={styles.funLnline}>
                      <Image
                        source={ImageFilled}
                        resizeMode="contain"
                        style={LibraryStyles.forwardIcon(iconSize)}
                      />
                      <Text style={LibraryStyles.typeText(fontSize)}>
                        {Strings.GALLERY} ({mediaAttachments.length})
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
                    <FlatList
                      contentContainerStyle={styles.containerStyle}
                      data={mediaAttachments}
                      keyExtractor={item =>
                        item?.attachment_id?.toString() || item?.attachment_name
                      }
                      renderItem={renderAttachmentItem}
                    />
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>


          {/* ----- DOCUMENT COLLAPSE ----- */}
          <Collapse
            isExpanded={dExpanded}
            onToggle={setdExpanded}
          >
            <CollapseHeader>
              <Pressable onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={LibraryStyles.mainIconTxt}>
                  <View style={LibraryStyles.iconTxt}>
                    <View style={{ flexDirection: FlexProps.DIRECTIONROW }}>
                      <Image
                        source={DocFilled}
                        resizeMode="contain"
                        style={LibraryStyles.forwardIconDocs(iconSize)}
                      />
                      <Text style={LibraryStyles.typeText(fontSize)}>
                        {Strings.DOCUMENTS} ({documentAttachments.length})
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
                    {documentAttachments.map((data, index) => (
                      <View style={Workorderstyles.mediaimageLeft} key={index}>
                        <Pressable
                          onPress={() => NavigateToImage(data, index)}
                         onLongPress={() => HandleAttachmentDeleteModal(data, true)}  
                        >
                          <Image
                            source={PdfIcon}
                            style={Workorderstyles.mediaImageStyle(iconSize)}
                          />
                        </Pressable>
                      </View>
                    ))}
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

      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={name =>
            removeAttachment(name, { updateIndex: true })
          }
          specificStepItem={attachmentItem?.reference_id}
        />
      )}

      <View style={LibraryStyles.bottomLine} />

    </View>
  );
};

export default Library;

const styles = StyleSheet.create({
  funLnline: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  containerStyle: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
  }
});