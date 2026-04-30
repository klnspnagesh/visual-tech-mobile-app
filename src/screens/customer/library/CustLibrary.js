import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  useWindowDimensions
} from 'react-native';
import CustLibraryStyles from './CustLibraryStyles';
import Strings from '../../../utils/Strings';
import { FlexProps, IconSizes, increaseIconSize, LibraryCategories } from '../../../utils/Values';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {notesTagsTypes, PDF, PDFCOMVIEW} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useFontSize } from '../../../components/FontSizeContext';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getAttachmentByWoId, getAttachmentDetailsByFilenameForCustomer } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { getAttachmentDetailsByFilenameForCustomer } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { EventRegister } from 'react-native-event-listeners';
import Loader from '../../../utils/Loader';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isDoc, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachmentServices';
import { filterAttachmentsByType, resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import { FlashList } from '@shopify/flash-list';
import ImageFilled from '../../../assets/Images/Galleryimg.png';
import DocFilled from '../../../assets/Images/docImg.png';
import LibraryStyles from '../../library/LibraryStyles';
import { MathTruncHandler } from '../../../components/MathTruncHandler';


const CustLibrary = ({ route, navigation }) => {
  
  const { fontSize, iconSize } = useFontSize();
  const ContextData = WorkOrderUseContext();
  const { getFlagForSocketRender } = useWebSocket();

  const [GalleryExpanded, setGalleryExpanded] = useState(true);
  const [dExpanded, setdExpanded] = useState(true);

  const [loading, setLoading] = useState(true);
  const [WoImage, SetWoImage] = useState('');
  const [imageindex, setImageindex] = useState(0);
  const [galleryAttachments, setGalleryAttachments] = useState([]);
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [isItLongPress, setisItLongPress] = useState(false);


  const { width } = useWindowDimensions();

const ITEM_SIZE =
  increaseIconSize(IconSizes.SIZE45, iconSize) + 7;

const numColumns = Math.max(
  1,
  Math.floor(width / ITEM_SIZE)
);

  const showCustomerLibraryHandle = React.useCallback(
    async newStatus => {
      setGalleryExpanded(newStatus);
      setdExpanded(newStatus);
    },
    [GalleryExpanded, dExpanded],
  );

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_LIBRARY',
      newStatus => {
        showCustomerLibraryHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showCustomerLibraryHandle]);

  const showPdfFun = async dataObj => {
    try {
      if (dataObj?.file_type.includes(PDF)) {
        // FileViewer.open(dataObj?.original_file_path).catch(() => {});
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: dataObj?.attachment_name,
            filePath: dataObj?.original_file_path,
            action: 'view',
          },
        });
      }
    } catch (err) { }
  };

  const getCustomerAttachments = React.useCallback(() => {
    setLoading(true);
    db.transaction(tx => {
tx.executeSql(getAttachmentByWoId,
            [
    route?.params?.custItem,
    notesTagsTypes.customer,
  ],
            async(_, resultSet) => {
              const custAttachments = [];

              for (let i = 0; i < resultSet.rows.length; i++) {
                const rowItem = resultSet.rows.item(i);
                const isVideoFile = isVideo(rowItem?.file_type);
                let sasUrl = null;
                if (isVideoFile) {
                  sasUrl = await getAttachmentSasUrlByPathUrl(rowItem?.path_url, rowItem?.id);
                  if(!sasUrl) continue;
                }
      // LEFT JOIN with the customer filter inside ON so al.* is NULL when no
      // matching link exists. WHERE keeps:
      //   1. Attachments found via attachment_link (work-order → customer)
      //   2. Attachments uploaded directly to customer that may not have a link yet
      tx.executeSql(
        `SELECT
           a.id, a.path_url, a.original_path_url, a.file_name, a.file_type,
           COALESCE(al.reference_type, a.reference_type) AS reference_type,
           COALESCE(al.reference_id,   a.reference_id)   AS reference_id,
           a.created_date, a.work_order_id,
           MAX(al.is_primary) AS is_primary
         FROM attachment a
         LEFT JOIN attachment_link al
           ON CAST(a.id AS INTEGER) = al.attachment_id
           AND al.reference_id   = ?
           AND al.reference_type = ?
         WHERE al.attachment_id IS NOT NULL
            OR (a.reference_id = ? AND a.reference_type = ?)
         GROUP BY a.id
         ORDER BY a.created_date ASC`,
        [route?.params?.custItem, notesTagsTypes.customer,
         route?.params?.custItem, notesTagsTypes.customer],
        async (_, resultSet) => {
          const custAttachments = [];

          for (let i = 0; i < resultSet.rows.length; i++) {
            const rowItem = resultSet.rows.item(i);
            const isVideoFile = isVideo(rowItem?.file_type);
            const isLocalPath = rowItem?.path_url && !rowItem.path_url.startsWith('http');

            let sasUrl = null;
            if (!isLocalPath && rowItem?.path_url) {
              sasUrl = await getAttachmentSasUrlByPathUrl(rowItem.path_url, rowItem.id);
              if (isVideoFile && !sasUrl) continue;
            }

                custAttachments.push({
                  attachment_name: rowItem?.file_name,
                  attachment_type: rowItem?.file_type,
                  company_id: rowItem?.sponsor_id,
                  customer_id: rowItem?.reference_id,
                  equipment_id: rowItem?.equipment_id,
                  file_type: rowItem?.file_type,
                  id: rowItem?.id,
                  reference_type: rowItem?.reference_type,
                  reference_id: rowItem?.reference_id,
                  technician_id: rowItem?.technician_id,
                  file_path: rowItem?.path_url,
                  original_file_path: isVideoFile ? sasUrl : rowItem?.original_path_url,
                  workorder_id: rowItem?.work_order_id,
                  workorder_step_id: rowItem?.workorder_step_id,
                  workorder_workflow_id: rowItem?.workorder_workflow_id,
                  created_date: rowItem?.created_date,
                });
              }
              setGalleryAttachments(custAttachments);
              setLoading(false);
            },
            (tx, error) => {
              setLoading(false);
            },
          );
            const resolvedUrl = sasUrl || rowItem?.original_path_url;

            custAttachments.push({
              attachment_name: rowItem?.file_name,
              attachment_type: rowItem?.file_type,
              file_type: rowItem?.file_type,
              id: rowItem?.id,
              reference_type: rowItem?.reference_type,
              reference_id: rowItem?.reference_id,
              file_path: isLocalPath ? rowItem?.path_url : null,
              original_file_path: resolvedUrl,
              thumbnail: resolvedUrl,
              workorder_id: rowItem?.work_order_id,
              created_date: rowItem?.created_date,
            });
          }
          setGalleryAttachments(custAttachments);
          setLoading(false);
        },
        (tx, error) => {
        (_, error) => {
          setLoading(false);
        },
      );
    // });
    },
    (_, error) => {
      setLoading(false);
    });
  }, [
    route?.params?.custItem,
    route?.params?.wonum,
    ContextData.attachmentTableUpdate,
  ]);

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EventListener for Customer Library add',
      newStatus => {
        setGalleryAttachments(prevState => {
          if (newStatus?.uuid_uuid != null) {
            const exists = prevState.some(item => item?.uuid_uuid === newStatus?.uuid_uuid);
            if (exists) {
              return prevState.map(item => item?.uuid_uuid === newStatus?.uuid_uuid ? newStatus : item);
            }
          }
          return [...prevState, newStatus];
        });
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);

  useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    setSocketUpdate(fetchFlag, workOrderData);
  }, [getFlagForSocketRender]);

  const setSocketUpdate = React.useCallback(
    async (fetchFlag, workOrderData) => {
      if (Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [firstEntry] = workOrderData;
        if (
          firstEntry?.operation === 'INSERT' &&
          firstEntry?.tableName === 'attachment'
        ) {
          const newNotes = workOrderData[0]?.objects[0];
          const attachSocket = await getAttachmentDetailsByFilenameForCustomer(
            newNotes?.reference_type,
            newNotes?.reference_id,
          );
          setGalleryAttachments(prev => [...prev, attachSocket[0]]);
        }
      }
    },
    [galleryAttachments],
  );

  useEffect(() => {
    getCustomerAttachments();
  }, [getCustomerAttachments, route, ContextData.attachmentTableUpdate]);


  const NavigateToImage = (attachment) => {

    if (isPdf(attachment.file_type)) {
      showPdfFun(attachment);
      return;
    }

    if (isText(attachment.file_type) || isDoc(attachment.file_type)) {
      FileViewer.open(attachment.original_file_path).catch(() => { });
      return;
    }

    // 🔥 FIX: Only media files for swipe screen
    const mediaOnly = galleryAttachments.filter(att => {
      const t = att?.file_type?.toLowerCase();
      return (
        t.includes("image/") ||
        t.includes("video/") ||
        t.includes("audio/") ||
        t.includes("signature")
      );
    });

    // find index inside mediaOnly array
    const mediaIndex = mediaOnly.findIndex(
      x => x.attachment_name === attachment.attachment_name
    );

    navigation.navigate("WoListImageScreen", {
      activeObject: attachment,
      workOrderAttachments: mediaOnly,
      Index: mediaIndex >= 0 ? mediaIndex : 0,
      handleImageIndex,
      deleteAttachment: removeAttachment,
      TotalAttachmentsFilter: name =>
        removeAttachment(name, { updateIndex: false }),
      screenName: "WorkOrderList",
      specificStepItem: attachmentItem.reference_id,
      FromLibrary : true,
      assignId: MathTruncHandler(route?.params?.assignmentId)
    });
  };

  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    const currentAttachment = galleryAttachments[activeIndex];
    const isImageOrVideo =
      currentAttachment?.file_type?.startsWith('image/') ||
      currentAttachment?.file_type?.startsWith('video/');

    const indexToUse = isImageOrVideo ? activeIndex : activeIndex + 1;
    SetWoImage(galleryAttachments[indexToUse]);
  };


  const HandleAttachmentDeleteModal = (item, value) => {
    setisItLongPress(value)
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const removeAttachment = (attachName, options = {}) => {
    const { updateIndex } = options;

    if (!attachName) return;

    setDeleteModal(false);

    const normalizedId = attachName.toString();

    //  find index
    const currentIndex = galleryAttachments.findIndex(
      item =>
        String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
    );

    //  remove without delay
    const updatedMaster = galleryAttachments.filter(
      item =>
        !(
          String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId

        )
    );

    setGalleryAttachments(updatedMaster);

    // filter media
    const updatedMedia = updatedMaster.filter(att => {
      const t = att?.file_type?.toLowerCase();
      return (
        t?.includes("image/") ||
        t?.includes("video/") ||
        t?.includes("audio/") ||
        t?.includes("signature")
      );
    });

    if (updatedMedia.length === 0) {
      // navigation.goBack();
      return;
    }

    const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;

    //  delay only navigation (not whole logic)
    if (!isItLongPress) {
      requestAnimationFrame(() => {
        navigation.navigate("WoListImageScreen", {
          activeObject: updatedMedia[newIndex],
          workOrderAttachments: updatedMedia,
          Index: newIndex,
          handleImageIndex,
          deleteAttachment: removeAttachment,
          TotalAttachmentsFilter: name =>
            removeAttachment(name, { updateIndex: false }),
          screenName: "WorkOrderList",
          specificStepItem: attachmentItem?.reference_id,
          FromLibrary : true,
          assignId: MathTruncHandler(route?.params?.assignmentId)
        });
      });
    }
  };

  const mediaAttachments = useMemo(() => {
    return filterAttachmentsByType(galleryAttachments, "media");
  }, [galleryAttachments]);
  const documentAttachments = useMemo(() => {
    return filterAttachmentsByType(galleryAttachments, "document");
  }, [galleryAttachments]);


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
      key:
  type +
  "_" +
  (item?.id?.toString() ??
    item?.attachment_name ??
    index),
          item,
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
    if (!item) return;

    if (item.type === "header") {
      layout.span = maxColumns;
      layout.size = 50;
    } else {
      layout.size = ITEM_SIZE;
      layout.span = 1;
    }
  },
  [ITEM_SIZE] 
);

  const renderItem = useCallback(({ item }) => {
    if (item.type === "header") {
      const isGallery = item.key === "media_header";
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

    const attachment = item?.item;

    const fileType = getFileCategory(
      attachment?.file_type
    );

    if (!fileType) return null;

    const imageSource = resolveImageSource(
      attachment,
      fileType
    );

    return (
      <View style={Workorderstyles.mediaimageLeft}>
        <Pressable
          onPress={() =>
            NavigateToImage(
              attachment,

            )
          }
          onLongPress={() =>
            HandleAttachmentDeleteModal(
              attachment,
              true
            )
          }
        >
          <Image
            source={imageSource}
            style={styles.excelandText(iconSize)}
          />
        </Pressable>
      </View>
    );
  }, [
    iconSize,
    fontSize,
    NavigateToImage,
  ]);


  return (
    <View style={CustLibraryStyles.mainView}>
      <View style={CustLibraryStyles.subView} />
      {!loading ? (

        <FlashList
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) => item.key.toString()}
          estimatedItemSize={ITEM_SIZE}
          numColumns={numColumns}
          overrideItemLayout={overrideItemLayout}
          windowSize={5}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={40}
          contentContainerStyle={{ paddingLeft: 5 }}
/>
      ) : (
        <Loader />
      )}
      {deleteModal && <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
        specificStepItem={attachmentItem?.reference_id}
        FromLibrary = {true}
      />}
    </View>
  );
};

export default CustLibrary;
const styles = StyleSheet.create({
  containerStyle: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 2,
    paddingHorizontal:8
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
    funLnline: {
      flexDirection: FlexProps.DIRECTIONROW,
      justifyContent:'center',
      alignItems:'center',paddingvertical:4,
      // marginBottom:3
    },
      headerContainer: {
    height: 30,
    justifyContent: "center",
    paddingHorizontal: 5,
    // borderBottomWidth: 1,
    borderBottomColor: "#ccc",
  },

  headerText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#000",
  },
});