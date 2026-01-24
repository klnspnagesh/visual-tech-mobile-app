import React from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  Pressable,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import EquipmentLibraryStyles from './EquipmentLibraryStyles';
import Strings from '../../../utils/Strings';
import { IconSizes, increaseIconSize, FlexProps, LibraryCategories } from '../../../utils/Values';
import Loader from '../../../utils/Loader';
import { WoListImageModal } from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {notesTagsTypes, PDFCOMVIEW, PDFVIEW, PICK_MEDIA} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import RNFetchBlob from 'rn-fetch-blob';
import { useFontSize } from '../../../components/FontSizeContext';
import { EventRegister } from 'react-native-event-listeners';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { ReadFilesFromLocalStorage } from '../../../services/LocalDeviceStorage';
import {
  getEqptManualsAsync,
  getViewEqptManualsAsync,
} from '../../../services/EquipmentServices';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EquipmentLibrary = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();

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
  const [manualsArray, setmanualsArray] = React.useState([]);
  const [aiManualsArray, setAiManualsArray] = React.useState([]);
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
      case LibraryCategories.MANUALS:
        setManualsExpanded(!ManualsExpanded);
        break;
      default:
        break;
    }
  };

  const openManuals = async (manualCode, manualName, manufCode) => {
    try {
      const viewManuals = await getViewEqptManualsAsync(
        manualCode,
        manualName,
        manufCode,
      );
      const manualBase64 = viewManuals?.manual?.manual_link;

      if (manualBase64) {
        navigation.navigate(PDFVIEW, {
          base64Data: manualBase64,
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
            // Fallback to base64 if file_path fails
            if (manual?.manual_link) {
              navigation.navigate(PDFVIEW, {
                base64Data: manual.manual_link,
              });
            } else {
              Alert.alert('Error', 'Failed to open manual.');
            }
          });
      } else if (manual?.manual_link) {
        // Open from base64
        navigation.navigate(PDFVIEW, {
          base64Data: manual.manual_link,
        });
      } else {
        Alert.alert('Error', 'No manual content found.');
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
        setGalleryAttachments(prevState => [...prevState, inpObj])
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
        'SELECT * FROM attachment WHERE reference_id=? AND reference_type=?',
        [MathTruncHandler(route.params.equipmentId), notesTagsTypes.equipment],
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

  const equipmentManuals = async () => {
    const eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber);
    setmanualsArray(eqptManuals);
  };

  const loadAiManuals = async () => {
    try {
      const equipmentId = MathTruncHandler(route?.params?.equipmentId);
      const storageKey = `EquipmentAIManuals_${equipmentId}`;
      const storedManuals = await AsyncStorage.getItem(storageKey);
      if (storedManuals) {
        const parsedManuals = JSON.parse(storedManuals);
        setAiManualsArray(parsedManuals);
        console.log('AI Manuals loaded:', parsedManuals.length);
      }
    } catch (error) {
      console.error('Error loading AI manuals:', error);
    }
  };

  React.useEffect(() => {
    getWoEquipmentAttachments();
    equipmentManuals();
    loadAiManuals();
  }, [getWoEquipmentAttachments]);

  const NavigateToImage = (it, index) => {
    if (isPdf(it?.file_type)) {
      showPdfFun(it);
      AttachmentCloseModal()
    } else if (isText(it?.file_type) || isDoc(it?.file_type)) {
      FileViewer.open(it?.path_url || it?.file_path)
        .then(() => { })
        .catch(error => { });
    } else {
      setImageModalVisible(true);
      setImageindex(index);
      SetWoImage(it);
      setGalleryAttachments(galleryAttachments);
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
                            ) : (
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
                <View style={{padding: 15}}>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
                    {manualsArray?.manuals?.map(item => (
                      <Pressable
                        key={item.id}
                        onPress={() =>
                          openManuals(
                            item?.manual_code,
                            item?.manual_name,
                            item?.manufacturer_code,
                          )
                        }
                        style={{alignItems: 'center', margin: 5}}>
                        <Image
                          source={require('../../../assets/Images/pdfimg.jpg')}
                          style={{height: 60, width: 60}}
                        />
                        <Text
                          style={{
                            width: 60,
                            textAlign: 'center',
                            fontSize: 10,
                            color: 'blue',
                            textDecorationLine: 'underline',
                          }}>
                          {item?.manual_name}
                        </Text>
                      </Pressable>
                    ))}
                    {aiManualsArray?.map((item, index) => (
                      <Pressable
                        key={`ai-manual-${index}`}
                        onPress={() => openAiManual(item)}
                        style={{alignItems: 'center', margin: 5}}>
                        <Image
                          source={require('../../../assets/Images/pdfimg.jpg')}
                          style={{height: 60, width: 60}}
                        />
                        <Text
                          style={{
                            width: 60,
                            textAlign: 'center',
                            fontSize: 10,
                            color: 'blue',
                            textDecorationLine: 'underline',
                          }}>
                          {item?.manual_name || item?.fileName || 'AI Manual'}
                        </Text>
                      </Pressable>
                    ))}
                    {galleryAttachments
                      ?.filter(data => isPdf(data?.file_type))
                      ?.map((item, index) => (
                      <Pressable
                        key={`pdf-attachment-${index}`}
                        onPress={() => showPdfFun(item)}
                        style={{alignItems: 'center', margin: 5}}>
                        <Image
                          source={require('../../../assets/Images/pdfimg.jpg')}
                          style={{height: 60, width: 60}}
                        />
                        <Text
                          style={{
                            width: 60,
                            textAlign: 'center',
                            fontSize: 10,
                            color: 'blue',
                            textDecorationLine: 'underline',
                          }}>
                          {item?.attachment_name || 'PDF'}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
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
});

export default EquipmentLibrary;
