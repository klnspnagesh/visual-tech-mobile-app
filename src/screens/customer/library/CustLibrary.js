import React, {useCallback, useEffect, useState}from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  FlatList
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import CustLibraryStyles from './CustLibraryStyles';
import Strings from '../../../utils/Strings';
import { increaseIconSize, LibraryCategories } from '../../../utils/Values';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {APPLICATIONSLASH, PDF, PDFCOMVIEW, SIGNATURE} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useFontSize } from '../../../components/FontSizeContext';
import PdfIcon from '../../../assets/Images/pdfimg.jpg';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getAttachmentDetailsByFilenameForCustomer } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { EventRegister } from 'react-native-event-listeners';
import Loader from '../../../utils/Loader';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import FileOutlineIcon from '../../../assets/Images/File.svg';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';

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
    const [isItLongPress, setisItLongPress] = React.useState(false);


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
      const refIds = [];
      tx.executeSql(
        `SELECT work_order_id FROM work_order WHERE customer_id = ?`,
        [route?.params?.custItem],
        (_, results) => {
          for (let i = 0; i < results.rows.length; i++) {
            const rowItem = results.rows.item(i);
            refIds.push(String(rowItem.work_order_id));
          }
          let placeholders = '';
          let params = [String(route?.params?.custItem)];

          if (refIds.length > 0) {
            placeholders = `(${refIds.map(() => '?').join(',')})`;
            params = [String(route?.params?.custItem), ...refIds];
          } else {
            placeholders = `(NULL)`;
          }

          const sql = `
          SELECT * FROM attachment
          WHERE reference_id = ?
          OR work_order_id IN ${placeholders}
        `;

          tx.executeSql(
            sql,
            params,
            (_, resultSet) => {
              const custAttachments = [];

              for (let i = 0; i < resultSet.rows.length; i++) {
                const rowItem = resultSet.rows.item(i);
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
                  original_file_path: rowItem?.original_path_url,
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
        setGalleryAttachments(prev => [...prev, newStatus]);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);

  useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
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
            newNotes?.filename,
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
    FileViewer.open(attachment.original_file_path).catch(() => {});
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
    HandleAttachmentDeleteModal,
    AttachmentCloseModal,
    deleteModal,
    attachmentItem,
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

  const galleryCount = galleryAttachments.filter(
    attachment => !attachment?.file_type?.startsWith(APPLICATIONSLASH),
  ).length;

  const documentCount = galleryAttachments.filter(attachment =>
    attachment?.file_type?.startsWith(APPLICATIONSLASH),
  ).length;

  const HandleAttachmentDeleteModal = (item,value) => {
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
          HandleAttachmentDeleteModal,
          AttachmentCloseModal,
          deleteModal: false,
          attachmentItem,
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


const AttachmentPressable = ({ item, index, iconSize, NavigateToImage, HandleAttachmentDeleteModal }) => {
  return (
    <Pressable
      onLongPress={() => {HandleAttachmentDeleteModal(item,true);}}
      onPress={() => {NavigateToImage(item, index);}}
      style={{ marginBottom: 5 }}
    >
      {!isPdf(item?.file_type) && (
        <>
          {isImage(item?.attachment_type) ? (
            <Image
              source={{
                uri: item?.file_path?.includes('storage')
                  ? `file://${item?.file_path}`
                  : item?.file_path,
              }}
              style={Workorderstyles.mediaImageStyle(iconSize)}
            />
          ) : isVideo(item?.attachment_type) ? (
            <Image
              source={require('../../../assets/Images/videoimage.png')}
              style={Workorderstyles.mediaImageStyle(iconSize)}
            />
          ) : isAudio(item?.attachment_type) ? (
            <Image
              source={require('../../../assets/Images/audio.png')}
              style={Workorderstyles.mediaImageStyle(iconSize)}
            />
          ) : isText(item?.attachment_type) ? (
            <Image
              source={require('../../../assets/Images/Notes.png')}
              style={Workorderstyles.mediaImageStyle(iconSize)}
            />
          ) : null}
        </>
      )}
    </Pressable>
  );
};


const renderAttachmentItem = useCallback(
  ({ item, index }) => (
    <AttachmentPressable
      item={item}
      index={index}
      iconSize={iconSize}
      NavigateToImage={NavigateToImage}
      HandleAttachmentDeleteModal={HandleAttachmentDeleteModal}
    />
  ),
  [NavigateToImage, HandleAttachmentDeleteModal, iconSize]
);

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
              <View style={Workorderstyles.imagesView}>
                <FlatList
                  contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}
                  data={galleryAttachments}
                  keyExtractor={(item) => item?.attachment_id?.toString() || item?.attachment_name}
                  renderItem={renderAttachmentItem}
                  removeClippedSubviews
                />
              </View>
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
                {galleryAttachments?.length > 0 && (
                  <View style={Workorderstyles.apiImage}>
                    {galleryAttachments?.map((docAttachItem, index) => (
                      <View
                        style={{ paddingHorizontal: 0.3 }}
                        key={
                          docAttachItem?.attachment_name ||
                          parseInt(docAttachItem?.attachment_id)
                        }>
                        {isPdf(docAttachItem?.attachment_type) && (
                            <Pressable
                              onPress={() =>
                                NavigateToImage(docAttachItem, index)
                              }
                              onLongPress={() =>
                                HandleAttachmentDeleteModal(docAttachItem,true)
                              }>
                              <Image
                                key={
                                  parseInt(docAttachItem?.attachment_id) ||
                                  parseInt(docAttachItem?.id)
                                }
                                source={PdfIcon}
                                style={Workorderstyles.mediaImageStyle(iconSize)}
                              />
                            </Pressable>
                          )}
                      </View>
                    ))}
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
