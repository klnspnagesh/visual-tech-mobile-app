import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  FlatList,
  StyleSheet
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import CustLibraryStyles from './CustLibraryStyles';
import Strings from '../../../utils/Strings';
import { IconSizes, increaseIconSize, LibraryCategories } from '../../../utils/Values';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {APPLICATIONSLASH, notesTagsTypes, PDF, PDFCOMVIEW, SIGNATURE, PICK_MEDIA} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useFontSize } from '../../../components/FontSizeContext';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getAttachmentDetailsByFilenameForCustomer } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { EventRegister } from 'react-native-event-listeners';
import Loader from '../../../utils/Loader';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import FileOutlineIcon from '../../../assets/Images/File.svg';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isDoc, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import { fileTypeMapping, filterAttachmentsByType, getThumbnailSource, resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachServices';

const CustLibrary = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const iconSizeValue = increaseIconSize(22, iconSize);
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


  const funExpand = item => {
    switch (item) {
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
tx.executeSql(
            `SELECT 
    a.id,
    a.path_url,
    a.original_path_url,
    a.file_name,
    a.file_type,
    al.reference_type,
    al.reference_id,
    a.created_date,
    al.is_primary
  FROM attachment a
  INNER JOIN attachment_link al
    ON CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT)
  WHERE al.reference_id = ? AND al.reference_type = ?
`,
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
        },
        (tx, error) => {
          setLoading(false);
        },
      );
    // });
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
        const exists = prevState.some(item => item.uuid_uuid === newStatus.uuid_uuid);
        if (exists) {
          return prevState.map(item => item.uuid_uuid === newStatus.uuid_uuid ? newStatus : item);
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


  const NavigateToImage = (attachment, fullIndex) => {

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
      // HandleAttachmentDeleteModal,
      // AttachmentCloseModal,
      // deleteModal,
      // attachmentItem,
      deleteAttachment: removeAttachment,
      TotalAttachmentsFilter: name =>
        removeAttachment(name, { updateIndex: false }),
      screenName: "WorkOrderList",
      specificStepItem: attachmentItem.reference_id,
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

  // const galleryCount = useMemo(() =>
  //   galleryAttachments.filter(
  //     a => !a?.file_type?.startsWith(APPLICATIONSLASH)
  //   ).length,
  //   [galleryAttachments]);

  // const documentCount = useMemo(() =>
  //   galleryAttachments.filter(
  //     a => a?.file_type?.startsWith(APPLICATIONSLASH)
  //   ).length,
  //   [galleryAttachments]);

  // const galleryCount = mediaAttachments?.length
  // const documentCount = documentAttachments?.length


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
    setTimeout(() => {
      const normalizedId = attachName.toString();
      const currentIndex = galleryAttachments.findIndex(
        item =>
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId
      );

      const updatedMaster = galleryAttachments.filter(
        item =>
          !(
            item?.attachment_name?.toString() === normalizedId ||
            item?.filename?.toString() === normalizedId
          )
      );

      setGalleryAttachments(updatedMaster);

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
        navigation.goBack();
        return;
      }

      const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;
      if (!isItLongPress) {
        setTimeout(() => {
          navigation.navigate("WoListImageScreen", {
            activeObject: updatedMedia[newIndex],
            workOrderAttachments: updatedMedia,
            Index: newIndex,
            handleImageIndex,
            // HandleAttachmentDeleteModal,
            // AttachmentCloseModal,
            // deleteModal: false,
            // attachmentItem,
            deleteAttachment: removeAttachment,
            TotalAttachmentsFilter: name =>
              removeAttachment(name, { updateIndex: false }),
            screenName: "WorkOrderList",
            specificStepItem: attachmentItem?.reference_id
          });
        }, 50);
      }
    }, 50);
  };

  const mediaAttachments = useMemo(() => {
    return filterAttachmentsByType(galleryAttachments, "media");
  }, [galleryAttachments]);
  const documentAttachments = useMemo(() => {
    return filterAttachmentsByType(galleryAttachments, "document");
  }, [galleryAttachments]);


  const galleryCount = mediaAttachments?.length;
  const documentCount = documentAttachments?.length;

  const renderDocumentItem = useCallback(
  ({ item, index }) => {
    if (!item) return null;
    const fileType = getFileCategory(item.file_type);
    if (!fileType) return null;
    const isPdf = fileType === PICK_MEDIA.PDF;
       const imageSource = resolveImageSource(item, fileType);
    // const imageSource = isPdf
    //   ? fileTypeMapping[fileType]
    //   : getThumbnailSource(item, fileType);

    return (
      <View style={Workorderstyles.mediaimageLeft}>
        <Pressable
          onPress={() => NavigateToImage(item, index)}
          onLongPress={() => HandleAttachmentDeleteModal(item, true)}
          delayLongPress={300}
        >
          <Image
            source={imageSource}
            style={styles.excelandText(iconSize)}
            resizeMode="cover"
          />
        </Pressable>
      </View>
    );
  },
  []
);


  const renderAttachmentItem = ({ item, index }) => {
    const fileType = getFileCategory(item?.file_type);
    if (!fileType) return null;
    const imageSource = resolveImageSource(item, fileType);
    return (
      <View style={Workorderstyles.mediaimageLeft}>
        <Pressable
          onPress={() => NavigateToImage(item, index)}
          onLongPress={() => HandleAttachmentDeleteModal(item, true)}
          delayLongPress={300}
        >
          <Image
            source={imageSource}
            style={styles.excelandText(iconSize)}
            resizeMode="cover"
          />
        </Pressable>
      </View>
    );
  };




  return (
    <View style={CustLibraryStyles.mainView}>
      <View style={CustLibraryStyles.subView} />
      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <Pressable
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View style={CustLibraryStyles.mainIconTxt}>
                  <View style={CustLibraryStyles.iconTxt}>
                    <GalleryIcon width={iconSizeValue} height={iconSizeValue} />
                    <Text style={CustLibraryStyles.typeText(fontSize)}>
                      {Strings.GALLERY} ({galleryCount})
                    </Text>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>
            <CollapseBody>
                <FlatList
                  contentContainerStyle={styles.containerStyle}
                  data={mediaAttachments}
                  renderItem={renderAttachmentItem}
                  keyExtractor={(item) => item?.attachment_id?.toString() || item?.attachment_name}
                  removeClippedSubviews
                  initialNumToRender={8}
                  maxToRenderPerBatch={8}
                  windowSize={5}
                  updateCellsBatchingPeriod={50}
                />

            </CollapseBody>
          </Collapse>

          <Collapse
            isExpanded={dExpanded}
            onToggle={isExpanded => setdExpanded(isExpanded)}>
            <CollapseHeader>
              <Pressable
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={CustLibraryStyles.mainIconTxt}>
                  <View style={CustLibraryStyles.iconTxt}>
                    <FileOutlineIcon
                      width={iconSizeValue}
                      height={iconSizeValue}
                    />
                    <Text style={CustLibraryStyles.typeText(fontSize)}>
                      {Strings.DOCUMENTS} ({documentCount})
                    </Text>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {documentAttachments?.length > 0 && (
                  <View style={Workorderstyles.apiImage}>

                    {dExpanded && (
                      <View style={Workorderstyles.imagesView}>
                        <FlatList
                          contentContainerStyle={styles.containerStyle}
                          data={documentAttachments}
                          keyExtractor={item =>
                            item?.attachment_id?.toString() || item?.attachment_name
                          }
                          renderItem={renderDocumentItem}
                          removeClippedSubviews
                          initialNumToRender={8}
                          maxToRenderPerBatch={8}
                          windowSize={5}
                          updateCellsBatchingPeriod={50}
                        />
                      </View>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>

          <View style={CustLibraryStyles.bottomLineTop} />
        </ScrollView>
      ) : (
        <Loader />
      )}
      {deleteModal && <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
        specificStepItem={attachmentItem?.reference_id}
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
    height: increaseIconSize(IconSizes.SIZE44, iconSize),
    width: increaseIconSize(IconSizes.SIZE44, iconSize),
    borderRadius: 2,
  }),
});