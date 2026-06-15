 

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Pressable,
  ScrollView,
  RefreshControl,
} from 'react-native';
import LibraryStyles from './LibraryStyles';
import Strings from '../../utils/Strings';
import { FlexProps, FontsFamily, IconSizes, increaseIconSize, LibraryCategories } from '../../utils/Values';
import Loader from '../../utils/Loader';
import {
  PDF,
  SMALLIMAGE,
  SMALLVIDEO,
  SMALLAUDIO,
  PDFCOMVIEW,
  SIGNATURE,
  notesTagsTypes,
} from '../../utils/constants';
import { getWorkOrderAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import ImageFilled from '../../assets/Images/Galleryimg.png';
import DocFilled from '../../assets/Images/docImg.png';
import { useFontSize } from '../../components/FontSizeContext';
import { EventRegister } from 'react-native-event-listeners';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { SubNavigation } from '../../navigation/SubNavigation';
 
import {
  getFileCategory,
  isDoc,
  isPdf,
  isText,
  isXml,
} from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import { fileTypeMapping, filterAttachmentsByType, getThumbnailSource, resolveImageSource } from '../../components/molecules/AttachmentUtils';
import { FlashList } from '@shopify/flash-list';
import { useWindowDimensions } from "react-native";
import { scale } from '../../utils/Responsive';
import useLabourStore from '../../components/TopDetailLabour/LabourStore';
import { getWoAttachmentsWithLinks, originalWoDownLoadAttachments } from '../../services/AuthService';
import { insertAttachmentLinks } from '../../services/AttachmentServices';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
 

const Library = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const { workorderAttachments, setWorkorderAttachments } = useTabData();
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [refreshing, setRefreshing] = useState(false);
  const hasLoadedRef = useRef(false);
  const { width } = useWindowDimensions();
  const iconSizeValue = increaseIconSize(22, iconSize);
  const labourStatus = useLabourStore(state => state.labourStatus);
  const laburStatusHalt = labourStatus?.currentLabourStatus?.toLowerCase() == 'suspend' ||  labourStatus?.currentLabourStatus?.toLowerCase() == 'done';
 
 
  const ITEM_SIZE = increaseIconSize(IconSizes.SIZE45, iconSize) + 7;
 
  const numColumns = Math.max(1, Math.floor(width / ITEM_SIZE));
 
 
  const showWorkOrderMediaHandle = useCallback(() => {
    const shouldExpandAll = !(GalleryExpanded && dExpanded);
    setGalleryExpanded(shouldExpandAll);
    setdExpanded(shouldExpandAll);
  }, [GalleryExpanded, dExpanded]);
 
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
        const fileName = data?.attachment_name || data?.filename ||  data?.file_name || '';
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: fileName,
            filePath: data?.original_file_path,
            workorder: route?.params?.sono,
            action: 'view',
          },
        });
      }
    } catch (err) { }
  };
 
  const getPreviousWorkorders = React.useCallback(async () => {
    // Clear stale data from the previous workorder before fetching the new one
    setWorkorderAttachments([]);
    setLoading(true);
    const woId = route?.params?.sono;
    try {
      const attachmentList = await getWorkOrderAttachments(woId);
      if (attachmentList.length > 0) {
        setWorkorderAttachments(prev => {
          const dbNames = new Set(
            attachmentList.map(a => String(a.attachment_name ?? a.file_name ?? ''))
          );
          const pending = (prev ?? []).filter(item => {
            const name = String(item.attachment_name ?? item.file_name ?? item.filename ?? '');
            return name && !dbNames.has(name);
          });
          return [...attachmentList, ...pending];
        });
      } else {
        // DB is empty — fetch directly from API so thumbnails show without needing a manual refresh
        const result = await getWoAttachmentsWithLinks(woId, notesTagsTypes.work_order);
        const resultArr = Array.isArray(result) ? result : [];
        const attachments = (resultArr.find(t => t.tableName === 'attachment')?.objects ?? [])
          .map(a => ({ ...a, work_order_id: MathTruncStringHandler(woId) }));
        const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];
        const downloaded = await originalWoDownLoadAttachments(attachments, woId);
        await insertAttachmentLinks(links);
        setWorkorderAttachments(downloaded?.length ? downloaded : attachments);
      }
      hasLoadedRef.current = true;
    } catch (err) { }
    finally {
      setLoading(false);
    }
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
          // Remove optimistic placeholder when upload fails
          if (newAttachment._remove && newAttachment.local_id) {
            return prev.filter(item =>
              item?.id !== newAttachment.local_id &&
              item?.local_id !== newAttachment.local_id
            );
          }
          const existsIndex = prev.findIndex(item =>
            (item?.id && item.id === newAttachment.id) ||
            ((item.id || item.attachment_id) === newAttachment.local_id) ||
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
    const validAttachments = workorderAttachments?.filter(item => item != null && Object.keys(item).length > 0);
    return filterAttachmentsByType(validAttachments, "media");
  }, [workorderAttachments]);
  const documentAttachments = useMemo(() => {
    const validAttachments = workorderAttachments?.filter(item => item != null && Object.keys(item).length > 0);
    return filterAttachmentsByType(validAttachments, "document");
  }, [workorderAttachments]);
 
  const NavigateToImage = useCallback((it, index) => {
    if (isPdf(it.file_type)) {
      showPdfFun(it);
    } else if (
      isText(it.file_type) ||
      isDoc(it?.file_type) ||
      isXml(it?.file_type)
    ) {
      FileViewer.open(it?.original_file_path).catch(() => { });
    } else {
      navigation.navigate("WoListImageScreen", {
        activeObject: it,
        workOrderAttachments: mediaAttachments,
        Index: index,
        handleImageIndex,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
        specificStepItem: attachmentItem.reference_id,
        FromLibrary : true
      });
    }
  }, [
    mediaAttachments,
    deleteModal,
    attachmentItem,
    removeAttachment
  ]);
 
  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(mediaAttachments[activeIndex]);
  };
 
  const HandleAttachmentDeleteModal = useCallback((item, value) => {
    setisItLongPress(value);
    setDeleteModal(true);
    setAttachmentItem(item);
  }, []);
 
  const AttachmentCloseModal = () => setDeleteModal(false);
 
  const removeAttachment = (attachName, options = {}) => {
  const updateStepArray = useWorkflowDataStore.getState().updateStepArray;
  const { updateIndex } = options;
  if (!attachName) return;
  setDeleteModal(false);
 
  const normalizedId = attachName.toString();
 
  let currentIndex = -1;
 
  // single loop instead of multiple filters
  const updatedMaster = [];
  for (let i = 0; i < workorderAttachments.length; i++) {
    const item = workorderAttachments[i];
      const libAttachName = item?.attachment_name ?? item?.file_name ?? item?.filename;
 
    const match = String(libAttachName) === normalizedId
    if (!match) {
      updatedMaster.push(item);
    } else {
      currentIndex = i;
    }
  }
  //  update state once
  setWorkorderAttachments(updatedMaster);
 
  //  use existing util (faster than manual filter)
  const updatedMedia = filterAttachmentsByType(
    updatedMaster,
    "media"
  );
 
  const refId = MathTruncStringHandler(attachmentItem?.reference_id);
 
  //  move zustand update to next frame (prevents lag)
  if (refId) {
    requestAnimationFrame(() => {
      updateStepArray(refId, "attachment_list", current =>
        current.filter(
          att =>
            !(
              String(att?.attachment_name ?? att?.file_name ?? att?.filename) === normalizedId
            )
        )
      );
    });
  }
 
  if (updatedMedia.length === 0) {
    // navigation.goBack();
    return;
  }
 
  const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;
 
  //  delay navigation to avoid UI freeze
  if (!isItLongPress) {
    setTimeout(() => {
      navigation.navigate("WoListImageScreen", {
        activeObject: updatedMedia[newIndex],
        workOrderAttachments: updatedMedia,
        Index: newIndex,
        handleImageIndex,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
        specificStepItem: attachmentItem.reference_id,
        FromLibrary : true
      });
    }, 0);
  }
};
 
  const listData = useMemo(() => {
    const buildSection = (type, title, items, expanded) => [
      {
        type: "header",
        key: type + "_header",
        title,
        count: items?.length,
      },
 
      ...(expanded
        ? items.map((item, index) => ({
          type,
          key: item?.attachment_id ?? type + "_" + index,
          item: item || {},
          index,
        }))
        : []),
    ];
 
    return [
      ...buildSection(
        "media",
        Strings.GALLERY,
        mediaAttachments,
        GalleryExpanded
      ),
 
      ...buildSection(
        "doc",
        Strings.DOCUMENTS,
        documentAttachments,
        dExpanded
      ),
    ];
 
  }, [
    mediaAttachments,
    documentAttachments,
    GalleryExpanded,
    dExpanded,
  ]);
 
 
const overrideItemLayout = useCallback(
  (layout, item, index, maxColumns) => {
    if (item.type === "header") {
      layout.span = maxColumns;
      layout.size = 40;   // ✅ IMPORTANT (header height)
    } else {
      layout.span = 1;
      layout.size = ITEM_SIZE; // ✅ IMPORTANT (item height)
    }
  },
  [ITEM_SIZE]
);
 

  const onRefreshAttachments = useCallback(async () => {
    const woId = route?.params?.sono;
    setRefreshing(true);
    try {
      const result = await getWoAttachmentsWithLinks(woId, notesTagsTypes.work_order);
      const resultArr = Array.isArray(result) ? result : [];
      const attachments = (resultArr.find(t => t.tableName === 'attachment')?.objects ?? [])
        .map(a => ({ ...a, work_order_id: MathTruncStringHandler(woId) }));
      const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

      const newUpdatedAttachments = await originalWoDownLoadAttachments(attachments, woId);
      await insertAttachmentLinks(links);
      setWorkorderAttachments(newUpdatedAttachments);
    } catch (error) {
      console.error('onRefreshAttachments error', error);
    } finally {
      setRefreshing(false);
    }
  }, [route?.params?.sono]);
 

  const renderItem = useCallback(({ item }) => {
    if (item.type === "header") {
      const isGallery = item?.key === "media_header";
      return (
        <Pressable
          onPress={() => {
            if (isGallery) {
              setGalleryExpanded(prev => !prev);
            } else {
              setdExpanded(prev => !prev);
            }
          }}
        >
          <View style={LibraryStyles.iconTxt}>
            <View style={styles.funLnline}>
              {/* {isGallery ? */}
 
              <Image
                source={isGallery ? ImageFilled : DocFilled}
                resizeMode="contain"
                style={
                  isGallery
                    ? LibraryStyles.forwardIcon(iconSize)
                    : LibraryStyles.forwardIconDocs(iconSize)
                }
              />
              <View style={styles.headerContainer}>
        <Text style={styles.headerText}>
          {item?.title} ({item?.count})
        </Text>
      </View>
 
            </View>
          </View>
        </Pressable>
      );
    }
 
    // ---------- ITEM ----------
    const fileType = getFileCategory(item?.item?.file_type);
    if (!fileType) {
      console.log(`[Library] renderItem SKIPPED — no fileType for file_type="${item?.item?.file_type}" id=${item?.item?.id ?? item?.item?.attachment_id}`);
      return null;
    }

    console.log(
      `[Library] renderItem id=${item?.item?.id ?? item?.item?.attachment_id}` +
      ` | file_type=${item?.item?.file_type} | fileType=${fileType}` +
      ` | thumbnail_url=${item?.item?.thumbnail_url ?? 'null'}` +
      ` | original_path_url=${item?.item?.original_path_url ?? 'null'}` +
      ` | original_file_path=${item?.item?.original_file_path ?? 'null'}` +
      ` | file_path=${item?.item?.file_path ?? 'null'}`
    );

    const imageSource = resolveImageSource(
      item?.item,
      fileType,
      `Library#${item?.item?.id ?? item?.item?.attachment_id}`
    );
    const isSignature = item?.item?.file_type?.toLowerCase() === 'signature';
 
return (
  <View
    style={[
      Workorderstyles.mediaimageLeft,
      { overflow: "visible", alignItems: "center", justifyContent: "center" }
    ]}
  >
    <Pressable
      onPress={() =>
        NavigateToImage(item.item, item.index)
      }
      onLongPress={() =>
        HandleAttachmentDeleteModal(item.item, true)
      }
    >
      <View
        style={{
          height: ITEM_SIZE - 7,
          width: ITEM_SIZE - 7,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Image
          source={imageSource}
          resizeMode={isSignature ? 'contain' : 'cover'}
          style={{
            height: "100%",
            width: "100%",
            borderRadius:5
          }}
        />
      </View>
    </Pressable>
  </View>
);
 
  }, [
    iconSize,
    fontSize,
    NavigateToImage,
    HandleAttachmentDeleteModal,
  ]);
 
  const getItemType = (item) => {
  return item?.type === "header" ? "header" : "item";
};
 
  return (
    <View style={LibraryStyles.mainView} pointerEvents={laburStatusHalt ? 'none' : 'auto'}  >
 

      {!loading ? (
       <FlashList
  data={listData}
  renderItem={renderItem}
  keyExtractor={(item) => item.key}
  estimatedItemSize={ITEM_SIZE}
  numColumns={numColumns}
  overrideItemLayout={overrideItemLayout}
  getItemType={getItemType}
  contentContainerStyle={{ paddingLeft: 5 }}
  refreshControl={
      <RefreshControl refreshing={refreshing} onRefresh={onRefreshAttachments} />
    }
/>
 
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
          FromLibrary = {true}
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
    justifyContent:'center',
    alignItems:'center',
    // marginBottom:3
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
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
    borderRadius: 2,
  }),
   headerContainer: {
    height: scale(20),
    justifyContent: "center",
    paddingHorizontal: scale(2),
    // borderBottomWidth: 1,
    borderBottomColor: "#ccc",
    alignItems:'center'
  },
 
  headerText: {
    // fontSize: 16,
    // fontWeight: "600",
    fontFamily:FontsFamily.SOFIAPROSEMIBOLD,
    color: "#000",
    letterSpacing:0.2,
    paddingHorizontal: scale(2),
  },
});
 
 