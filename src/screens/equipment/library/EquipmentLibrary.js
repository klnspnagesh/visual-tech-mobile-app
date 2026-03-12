import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import EquipmentLibraryStyles from './EquipmentLibraryStyles';
import Strings from '../../../utils/Strings';
import { IconSizes, increaseIconSize, FlexProps, LibraryCategories, FontsFamily, FontsValues, increaseFontSize } from '../../../utils/Values';
import Loader from '../../../utils/Loader';
import { WoListImageScreen } from '../../workorder/modals/wolistimagemodal/WoListImageScreen';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {manufacture_type, notesTagsTypes, PDFCOMVIEW, PDFVIEW, PICK_MEDIA} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import { useFontSize } from '../../../components/FontSizeContext';
import { EventRegister } from 'react-native-event-listeners';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { ReadFilesFromLocalStorage, storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import {
  getEqptManualsAsync,
  getViewEqptManualsAsync,
} from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import { generateUuidGlobal } from '../../../services/Uuid';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import Colors from '../../../utils/Colors';
import RNFS from 'react-native-fs';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';

const EquipmentLibrary = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const {
    setEquipmentManuals,
    equipmentManuals,
  } = useTabData();
  let manufacturecode = route?.params?.equipObj?.manufacturer_code;
  let modalnumber = route?.params?.equipObj?.model_number;

  const [pExpanded, setpExpanded] = React.useState(true);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [ManualsExpanded, setManualsExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState([]);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [manualsLoading, setManualsLoading] = React.useState(false);
  const [alternateManufacturer, setAlternateManufacturer] = React.useState([]);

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
      case LibraryCategories.MANUALS:
        setManualsExpanded(!ManualsExpanded);
        break;
      default:
        break;
    }
  };

  const openManuals = async (manual) => {
    try {
      const manualBase64 = manual?.manual_link;
      const safeFileName = manual?.manual_name
        ?.replace(/[\/\\?%*:|"<>]/g, '-')
        ?.replace(/\s+/g, '_');
      const finalFileName = safeFileName?.endsWith('.pdf')
        ? safeFileName
        : `${safeFileName}.pdf`;
      if (manualBase64) {
        const localFilePath = await storeLocalDeviceAttachments(
          finalFileName,
          manualBase64,
        );
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: manual?.manual_name || '',
            filePath: localFilePath,
            action: 'view',
          },
        });
      } else {
        Alert.alert('Error', 'No manual link found.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch manual.');
    }
  };

  const openAiManual = async (manual) => {
    try {
      if (manual?.file_path) {
        // Open from local file path
        FileViewer.open(manual.file_path)
          .then(() => {})
          .catch(error => {
            console.error('Error opening manual file:', error);
            Alert.alert('Error', 'Failed to open manual. The file may have been deleted.');
          });
      } else {
        Alert.alert('Error', 'No manual file found. Please try fetching manuals again.');
      }
    } catch (error) {
      console.error('Error opening AI manual:', error);
      Alert.alert('Error', 'Failed to open manual.');
    }
  };

  const showPdfFun = async data => {
    const path = data?.path_url || data?.file_path;
    // FileViewer.open(path)
    //   .then(() => {})
    //   .catch(error => {});
    try {
      SubNavigation({
        to: PDFCOMVIEW,
        navigation: navigation,
        params: {
          fileName: data?.attachment_name || '',
          filePath: path,
          action: 'view',
        },
      });
    } catch (err) {}
  };

  React.useEffect(() => {
    const getImageBase64 = async () => {
      const images = [];
      for (const attachment of galleryAttachments) {
        const imagePath = attachment.original_path_url;
        try {
          const response = await RNFetchBlob.fs.readFile(imagePath, 'base64');
          attachment.thumbnail = response;
          images.push(response);
        } catch (error) {
          images.push(null);
        }
      }
      setLoading(false);
    };

    getImageBase64();
  }, [galleryAttachments]);

React.useEffect(() => {
  const zoneWoStatusListener = EventRegister.addEventListener(
    'EventListener for Equipment Library add',
    inpObj => {
      setGalleryAttachments(prevState => {
                console.log(prevState,'afsdkjnfkjsadnfj',inpObj)
        const exists = prevState.some(item => item.uuid_uuid === inpObj.uuid_uuid);
        if (exists) {
          return prevState.map(item => item.uuid_uuid === inpObj.uuid_uuid ? inpObj : item);
        }
        return [...prevState, inpObj];
      });
    },
  );
  return () => {
    EventRegister.removeEventListener(zoneWoStatusListener);
  };
}, [galleryAttachments]);

  const getWoEquipmentAttachments = React.useCallback(async () => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
       `
  SELECT DISTINCT 
    a.id,
    a.path_url,
    a.original_path_url,
    a.file_name,
    a.file_type,
    a.created_date,
    al.reference_id,
    al.reference_type,
    al.is_primary
  FROM attachment_link al
  INNER JOIN attachment a
    ON CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT)
  WHERE
    al.reference_id = ?
    AND al.reference_type = ?
  `,
  [
    MathTruncHandler(route.params.equipmentId),
    notesTagsTypes.equipment,
  ],
        async (_, results) => {
          if (results.rows.length > 0) {
            let woEqptAttachments = [];

            for (let i = 0; i < results.rows.length; i++) {
              let rowItem = results.rows.item(i);
              const content_type_compressed = await ReadFilesFromLocalStorage(
                rowItem.path_url,
              );
              woEqptAttachments.push({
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
                thumbnail: `data:${rowItem.file_type};base64,${content_type_compressed}`,
                file_path: rowItem?.path_url,
                original_file_path: rowItem?.original_path_url,
                workorder_id: rowItem?.work_order_id,
                workorder_step_id: rowItem?.workorder_step_id,
                workorder_workflow_id: rowItem?.workorder_workflow_id,
              });
              // woEqptAttachments.push(results.rows.item(i));
            }

            setGalleryAttachments(woEqptAttachments);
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
    getWoEquipmentAttachments();
    getManuals();
  }, [route?.params?.equipmentId])

  const getAlternateManufacturer = () => {
    const manufacturer = manufacture_type?.find(item => item?.manufacturer_code === manufacturecode);
    setAlternateManufacturer(manufacturer?.alt_mfg);
    return manufacturer?.alt_mfg;
  }


  const loadMoreManuals = async () => {
    setManualsLoading(true);
    const pageNo = Math.round(equipmentManuals?.manuals?.length / 5);
    let eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber, alternateManufacturer ? alternateManufacturer : manufacturecode, pageNo + 1);
    if(eqptManuals?.success){
      setEquipmentManuals({
        ...equipmentManuals,
        manuals: [...equipmentManuals?.manuals, ...eqptManuals?.manuals],
      })
    }
    setManualsLoading(false);
  }

  const getManuals = async () => {
    if(equipmentManuals?.equipment_id &&
       equipmentManuals?.equipment_id == route?.params?.equipmentId &&
       equipmentManuals?.manuals?.length > 0
      ){
      return;
    }
    setEquipmentManuals({});
    setManualsLoading(true);
    const alternateMfg = getAlternateManufacturer();
    let eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber, alternateMfg ? alternateMfg : manufacturecode, 1);
    if(eqptManuals?.success){
      setEquipmentManuals({
        equipment_id: route?.params?.equipmentId,
        database_type: eqptManuals?.database || '',
        manuals: eqptManuals?.manuals,
        total_count: eqptManuals?.total_count
      })
    }else{
      await loadAiManuals();
    }
    setManualsLoading(false);
  };

  const loadAiManuals = async () => {
    try {
      setManualsLoading(true);
      const aiManualsResponse = await getEquipmentManuals(
        manufacturecode,
        modalnumber,
      );
      if (aiManualsResponse?.success) {
        setEquipmentManuals({
        equipment_id: route?.params?.equipmentId,
        database_type: aiManualsResponse?.data?.database || aiManualsResponse?.data?.source || '',
        manuals: aiManualsResponse?.data?.manuals,
        total_count: aiManualsResponse?.total_count
      })
      }
      setManualsLoading(false);
    } catch (error) {
      console.error('Error loading AI manuals:', error);
    }
  };

  const NavigateToImage = (it, index) => {
    if (isPdf(it?.file_type)) {
      showPdfFun(it);
      AttachmentCloseModal()
    } else if (isText(it?.file_type) || isDoc(it?.file_type)) {
      FileViewer.open(it?.path_url || it?.file_path)
        .then(() => { })
        .catch(error => { });
    } else {
        navigation.navigate("WoListImageScreen", {
        activeObject: it,
        workOrderAttachments: galleryAttachments,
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
  const currentAttachment = galleryAttachments[activeIndex];
  const isPDF = currentAttachment?.file_type === 'application/pdf';
  let indexToUse = isPDF ? activeIndex + 1 : activeIndex;
  if (indexToUse >= galleryAttachments.length) {
    return;
  }
  const nextAttachment = galleryAttachments[indexToUse];
  if (
    !nextAttachment.file_type.startsWith('image/') &&
    !nextAttachment.file_type.startsWith('video/')
  ) {
    return;
  }
  SetWoImage(nextAttachment);
  setGalleryAttachments(galleryAttachments);
};


  const HandleAttachmentDeleteModal = item => {
    setDeleteModal(true);
    setAttachmentItem(item);
  };
  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };
  const removeAttachment = (attachName, { updateIndex = false } = {}) => {
    if (!attachName) return;

    const normalizedId = attachName.toString();

    // Find index before removal
    const currentIndex = galleryAttachments.findIndex(
      item =>
        item?.attachment_name?.toString() === normalizedId ||
        item?.filename?.toString() === normalizedId
    );

    // Remove the attachment
    const updatedAttachments = galleryAttachments.filter(
      item =>
        !(
          item?.attachment_name?.toString() === normalizedId ||
          item?.filename?.toString() === normalizedId
        )
    );

    // Always update index if the deleted item was found
    if (currentIndex !== -1) {
      const isLastAttachment = currentIndex === galleryAttachments.length - 1;
      const nextIndex = isLastAttachment ? 0 : currentIndex + 1;
      handleImageIndex(nextIndex);
    }

    // Update state
    setGalleryAttachments(updatedAttachments);

    // Close modal if updateIndex is true OR no attachments left
    if (updateIndex || updatedAttachments.length === 0) {
      setTimeout(() => setImageModalVisible(false), 100);
    }
  };

  const getManualLabel = (type) => {
    if (type === 'pack_manual') return 'internal manuals';
    if (type?.toLowerCase()?.includes('ai')) return 'ai manuals';
    return '';
  };

  return (
    <View style={EquipmentLibraryStyles.mainView}>
      <View style={EquipmentLibraryStyles.subView} />

      {!loading ? (
        <ScrollView>
          <Collapse
            isExpanded={GalleryExpanded}
            onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
            <CollapseHeader>
              <Pressable
                onPress={() => funExpand(LibraryCategories.GALLERY)}>
                <View style={EquipmentLibraryStyles.mainIconTxt}>
                  <View style={EquipmentLibraryStyles.iconTxt}>
                    <GalleryIcon width={25} height={25} />
                    <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
                      {Strings.GALLERY}
                    </Text>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>
            <CollapseBody>
              <View>
                {GalleryExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    <View style={Workorderstyles.apiImage}>
                      {galleryAttachments
                        ?.filter(data => !isPdf(data?.file_type))
                        ?.map((data, index) => (
                        <View
                          style={Workorderstyles.mediaimageLeft}
                          key={index}>
                          <Pressable
                            onPress={() => NavigateToImage(data, index)}
                            onLongPress={() =>
                              HandleAttachmentDeleteModal(data)
                            }>
                            {isImage(data?.file_type) ? (
                              <Image
                                key={data.id}
                                source={{
                                  uri: data?.file_path?.includes('storage')
                                    ? `file://${data?.file_path}`
                                    : data?.file_path,
                                }}
                                style={[
                                  Workorderstyles.mediaImageStyle(iconSize),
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
                                key={data.id}
                                source={require('../../../assets/Images/audio.png')}
                                style={[
                                  Workorderstyles.mediaImageStyle(iconSize),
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
                                source={require('../../../assets/Images/videoimage.png')}
                                style={styles.excelandText(iconSize)}
                              />
                            ) : isPdf(data?.file_type) ? (
                              <Image
                                source={require('../../../assets/Images/pdfimg.jpg')}
                                style={styles.pdfwordIcon(iconSize)}
                              />
                            ) : isText(data?.file_type)? <Image
                                source={require('../../../assets/Images/Notes.png')}
                                style={styles.pdfwordIcon(iconSize)}
                              />:(
                              ''
                            )}
                          </Pressable>
                        </View>
                      ))}
                    </View>
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>

          <Collapse isExpanded={ManualsExpanded}>
            <CollapseHeader>
              <Pressable
                onPress={() => funExpand(LibraryCategories.MANUALS)}>
                <View style={EquipmentLibraryStyles.mainIconTxt}>
                  <View style={EquipmentLibraryStyles.iconTxt}>
                    <AnchorIcon width={25} height={25} />
                    <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
                      {Strings.MANUALS}
                    </Text>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>

            <CollapseBody>
              {ManualsExpanded && (
                <View style={{padding: 5}}>
                  {equipmentManuals?.manuals?.length > 0 && (
                    <>
                      <Text style={styles.manualTypeText(fontSize)}>
                        {getManualLabel(equipmentManuals?.database_type)}
                      </Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                        {equipmentManuals?.manuals?.map((item, index) => {
                          return (
                            <Pressable
                              key={index}
                              onPress={() => openManuals(item)}
                              style={({ pressed }) => ({
                                alignItems: 'center',
                                margin: 5,
                                opacity: pressed ? 0.5 : 1,
                              })}
                            >
                              <View style={styles.manualAttachmentView}>
                                <Image
                                  source={require('../../../assets/Images/pdfimg.jpg')}
                                  style={{ height: 60, width: 60 }}
                                />
                              </View>
                             
                              <Text style={styles.manualName}>
                                {item?.manual_name}
                              </Text>
  
                            </Pressable>
                          );
                        })}
                    </View>
                    </>
                  )}
                  {/* Show loading spinner while manuals are being fetched */}
                  {manualsLoading && (
                    <View style={styles.aiManualsLoadingContainer}>
                      <ActivityIndicator size="small" color={Colors.blue} />
                      <Text style={styles.aiManualsLoadingText(fontSize)}>
                        Loading manuals...
                      </Text>
                    </View>
                  )}
                  {/* Show retry button if fetch failed and no manuals loaded */}
                  {!manualsLoading && equipmentManuals?.manuals?.length <= 0 && (
                    <View style={styles.retryContainer}>
                      <Text style={styles.retryText(fontSize)}>
                        Failed to load manuals. You can retry to get AI manuals.
                      </Text>
                      <Pressable
                        onPress={loadAiManuals}
                        style={styles.retryButton}>
                        <Text style={styles.retryButtonText(fontSize)}>
                          Retry
                        </Text>
                      </Pressable>
                    </View>
                  )}
                  {/*load more button*/}
                  {!manualsLoading && equipmentManuals?.manuals?.length > 0 && equipmentManuals?.manuals?.length < equipmentManuals?.total_count && (
                    <View style={styles.retryContainer}>
                      <Pressable
                        onPress={loadMoreManuals}
                        style={styles.retryButton}>
                        <Text style={styles.retryButtonText(fontSize)}>
                          load more
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}
            </CollapseBody>
          </Collapse>

          <View style={EquipmentLibraryStyles.bottomLineTop} />
        </ScrollView>
      ) : (
        <Loader />
      )}
      {ImageModalVisible && (
        <WoListImageModal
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
        />
      )}
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
              TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
          specificStepItem={attachmentItem?.reference_id}
        />
      )}
      <View style={EquipmentLibraryStyles.bottomLine} />
    </View>
  );
};

const styles = StyleSheet.create({
  mainView: { flexDirection: FlexProps.DIRECTIONROW },
  pdfwordIcon: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
  }),
  excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
    marginTop: 3,
    marginLeft: 3,
    borderRadius: 5,
  }),
  aiManualsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 10,
  },
  aiManualsLoadingText: fontSize => ({
    marginLeft: 10,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray5,
  }),
  retryContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    marginTop: 10,
  },
  retryText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray5,
    marginBottom: 10,
  }),
  retryButton: {
    backgroundColor: Colors.blue7,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 5,
  },
  retryButtonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.white,
  }),
  manualTypeText: fontSize => ({
      fontFamily: FontsFamily.SOFIAPROBOLD,
      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
      color: Colors.black,
      paddingLeft: 5,
      // marginTop: ,
    }),
  manualAttachmentView: {
    height: 60,
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualName: {
    width: 60,
    textAlign: 'center',
    fontSize: 10,
    color: 'blue',
    textDecorationLine: 'underline',
  }
});

export default EquipmentLibrary;
