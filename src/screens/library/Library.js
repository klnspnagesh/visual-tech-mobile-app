import React, { useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Pressable,
  FlatList,
  Alert,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';

import LibraryStyles from './LibraryStyles';
import { useIsFocused } from '@react-navigation/native';
import Strings from '../../utils/Strings';
import { FlexProps, IconSizes, increaseIconSize, LibraryCategories } from '../../utils/Values';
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
  PICK_MEDIA,
  DOCUMENT_TYPES,
  XML_TYPES,
  TEXT_TYPES,
  PDF_TYPES,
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
  isXml,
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
        cat?.toLowerCase().includes(SIGNATURE)
      );
    });
  }, [workorderAttachments]);


  const documentAttachments = useMemo(() => {
    if (!workorderAttachments?.length) return [];

    return workorderAttachments.filter(attachment => {
      const cat = getFileCategory(attachment.file_type);
      return  DOCUMENT_TYPES?.includes(cat?.toLowerCase()) ||
      XML_TYPES?.includes(cat?.toLowerCase()) ||
      TEXT_TYPES?.includes(cat?.toLowerCase()) ||
      PDF_TYPES?.includes(cat?.toLowerCase());
    });
  }, [workorderAttachments]);


  const NavigateToImage = (it, index) => {
    if (isPdf(it.file_type)) {
      showPdfFun(it);
    } else if (isText(it.file_type) || isDoc(it?.file_type) || isXml(it?.file_type)) {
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
  const fileTypeMapping = {
    [PICK_MEDIA.IMAGE]: styles.pdfwordIcon,
    [PICK_MEDIA.SIGNATURE]: styles.pdfwordIcon,
    [PICK_MEDIA.ONLYPNG]: styles.pdfwordIcon,
    [PICK_MEDIA.PDF]: require('../../assets/Images/pdfimg.jpg'),
    [PICK_MEDIA.MSWORD]: require('../../assets/Images/word.png'),
    [PICK_MEDIA.EXCEL]: require('../../assets/Images/excel.png'),
    [PICK_MEDIA.VIDEO]: require('../../assets/Images/videoimage.png'),
    [PICK_MEDIA.AUDIO]: require('../../assets/Images/audio.png'),
    [PICK_MEDIA.TEXT]: require('../../assets/Images/Notes.png'),
    [PICK_MEDIA.OCTETSTREAM]: require('../../assets/Images/Notes.png'),
    [PICK_MEDIA.XMLFILES]: require('../../assets/Images/pdfimg.jpg'),
  };


  const renderAttachmentItem =   ({ item, index }) => {
    const fileType = getFileCategory(item?.file_type);
    if (!fileType) return null;
    return (
      <View style={Workorderstyles.mediaimageLeft}>
      <Pressable
        onPress={() => NavigateToImage(item, index)}
        onLongPress={() => HandleAttachmentDeleteModal(item,true)}
        delayLongPress={300}
        >
        <Image
          source={
            (item?.file_type === PICK_MEDIA.OCTETSTREAM)
              ? 
              (
               fileTypeMapping[item?.file_type]
              ) : (fileType === PICK_MEDIA.IMAGE)
              ? (
                item?.thumbnail
                  ? { uri: `data:${item?.file_type};base64,${item?.thumbnail}` }
                  : { uri: `file://${item?.file_path}` }
              )
              : fileTypeMapping[fileType]
          }
          style={styles.excelandText(iconSize)}
          resizeMode="cover"
        />
      </Pressable>
      </View>
    );
  };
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
                    <FlatList
                      contentContainerStyle={styles.containerStyle}
                      data={documentAttachments}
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
  },
    pdfwordIcon: iconSize => ({
      height: increaseIconSize(IconSizes.SIZE48, iconSize),
      width: increaseIconSize(IconSizes.SIZE48, iconSize),
    }),
    excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE44, iconSize),
    width: increaseIconSize(IconSizes.SIZE44, iconSize),
    borderRadius: 2,
  }),
});