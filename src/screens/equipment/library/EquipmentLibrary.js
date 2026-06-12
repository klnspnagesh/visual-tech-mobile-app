import React, { useCallback, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  StyleSheet,
  Alert,
  Pressable,
  ActivityIndicator,
  FlatList,
  Linking,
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
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {manufacture_type, notesTagsTypes, PDFCOMVIEW} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { useFontSize } from '../../../components/FontSizeContext';
import useEquipmentAttachmentStore from './EquipmentAttachmentStore';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import {
  getEqptManualsAsync,
  getEqptManualsBase64,
  getViewEqptManualsAsync,
} from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import DocFilled from '../../../assets/Images/docImg.png';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { getFileCategory, isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import Colors from '../../../utils/Colors';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachmentServices';
import { filterAttachmentsByType, resolveImageSource } from '../../../components/molecules/AttachmentUtils';
import LibraryStyles from '../../library/LibraryStyles';
import MoleculeIcon from '../../../assets/Images/Molecule.svg';
import { scale } from '../../../utils/Responsive';
import NetInfo from '@react-native-community/netinfo';
import { EventRegister } from 'react-native-event-listeners';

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
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const galleryAttachments = useEquipmentAttachmentStore(state => state.galleryAttachments);
  const setGalleryAttachments = useEquipmentAttachmentStore(state => state.setGalleryAttachments);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [manualsLoading, setManualsLoading] = React.useState(false);
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const [alternateManufacturer, setAlternateManufacturer] = React.useState([]);
  const [manualPressed, setManualPressed] = React.useState(false);
  const [aiManualsError, setAiManualsError] = React.useState(false);

  const showEquipLibraryHandle = useCallback(
    (newStatus) => {
      setGalleryExpanded(newStatus);
      setdExpanded(newStatus);
    },
    [],
  );

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_LIBRARY',
      newStatus => {
        showEquipLibraryHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showEquipLibraryHandle]);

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
      let manualBase64;
      const safeFileName = manual?.manual_name
        ?.replace(/[\/\\?%*:|"<>]/g, '-')
        ?.replace(/\s+/g, '_');
        if (manual?.manual_link) {
          setManualPressed(true);
        const finalFileName = safeFileName?.endsWith('.pdf')
          ? safeFileName
          : `${safeFileName}.pdf`;
          manualBase64 = await getEqptManualsBase64(
            manual?.manufacturer_code,
            manual?.model_code,
            manual?.manual_link
          );
         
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
        setManualPressed(false);
      } else {
        const url = manual?.manual_url;
        if (!url) {
          Alert.alert('Error', 'No manual URL available.');
          return;
        }
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
        } else {
          Alert.alert('Error', 'Unable to open this manual URL.');
        }
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to fetch manual.');
    }
  };



  const showPdfFun = async data => {
    const path = data?.local_file_path || data?.original_file_path;
    const fileName = data?.attachment_name || data?.filename ||  data?.file_name || '';
    try {
      SubNavigation({
        to: PDFCOMVIEW,
        navigation: navigation,
        params: {
          fileName: fileName,
          filePath: path,
          action: 'view',
        },
      });
    } catch (err) {}
  };

  // React.useEffect(() => {
  //   const getImageBase64 = async () => {
  //     const images = [];
  //     for (const attachment of galleryAttachments) {
  //       const imagePath = attachment.original_path_url;
  //       try {
  //         const response = await ReactNativeBlobUtil.fs.readFile(imagePath, 'base64');
  //         attachment.thumbnail = response;
  //         images.push(response);
  //       } catch (error) {
  //         images.push(null);
  //       }
  //     }
  //     setLoading(false);
  //   };

  //   getImageBase64();
  // }, [galleryAttachments]);


  const getWoEquipmentAttachments = React.useCallback(async () => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
       `
  SELECT
    a.id,
    a.path_url,
    a.original_path_url,
    a.thumbnail_url,
    a.file_name,
    a.file_type,
    a.created_date,
    MAX(al.reference_id) AS reference_id,
    MAX(al.reference_type) AS reference_type,
    MAX(al.is_primary) AS is_primary
  FROM attachment_link al
  INNER JOIN attachment a
    ON (
      CAST(a.id AS INTEGER) = CAST(al.attachment_id AS INTEGER) OR
      CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT)
      OR a.id = al.attachment_id
    )
  WHERE
    al.reference_id = ?
    AND al.reference_type = ?
  GROUP BY a.id
  `,
  [
    MathTruncHandler(route.params.equipmentId),
    notesTagsTypes.equipment,
  ],
        async (_, results) => {
          try {
            if (results.rows.length > 0) {
              let woEqptAttachments = [];

              for (let i = 0; i < results.rows.length; i++) {
                let rowItem = results.rows.item(i);

                const isVideoFile = isVideo(rowItem?.file_type);
                const isLocalPath = rowItem?.path_url && !rowItem.path_url.startsWith('http');
                let sasUrl = null;
                if (isVideoFile) {
                  if (!isLocalPath) {
                    // Remote video — needs a SAS URL for playback
                    try {
                      sasUrl = await getAttachmentSasUrlByPathUrl(rowItem?.path_url, rowItem?.id);
                    } catch (_e) {
                      // network unavailable — skip remote video
                    }
                    if (!sasUrl) continue;
                  }
                  // Local (offline-uploaded) videos skip SAS fetch; use local path below
                }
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

  // local cached file only
  local_file_path: isLocalPath
    ? rowItem?.path_url
    : null,

  thumbnail_url: rowItem?.thumbnail_url || rowItem?.original_path_url || rowItem?.path_url,

  // original file
  original_file_path: isVideoFile
    ? (isLocalPath ? (rowItem?.original_path_url || rowItem?.path_url) : sasUrl)
    : rowItem?.original_path_url,

  workorder_id: rowItem?.work_order_id,
  workorder_step_id: rowItem?.workorder_step_id,
  workorder_workflow_id: rowItem?.workorder_workflow_id,
});
                // woEqptAttachments.push(results.rows.item(i));
              }

              setGalleryAttachments(woEqptAttachments);
            }
          } catch (_err) {
            // no-op — fall through to finally
          } finally {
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

    const mediaAttachments = useMemo(() => {
      return filterAttachmentsByType(galleryAttachments, "media");
    }, [galleryAttachments]);
    const documentAttachments = useMemo(() => {
      return filterAttachmentsByType(galleryAttachments, "document");
    }, [galleryAttachments]);

  const getAlternateManufacturer = () => {
    const manufacturer = manufacture_type?.find(item => item?.manufacturer_code === manufacturecode);
    setAlternateManufacturer(manufacturer?.alt_mfg);
    return manufacturer?.alt_mfg;
  }


  const loadMoreManuals = async () => {
    setManualsLoading(true);
    const pageNo = Math.round(equipmentManuals?.manuals?.length / 10);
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
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      setEquipmentManuals({
        manuals: [],
      })
      return;
    }
    setEquipmentManuals({});
    setAiManualsError(false);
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
      setEquipmentManuals({
        manuals: [],
      })
    }
    // else{
    //   await loadAiManuals();
    // }
    setManualsLoading(false);
  };

  const loadAiManuals = async () => {
    try {
      setManualsLoading(true);
      setAiManualsError(false);
      const aiManualsResponse = await getEquipmentManuals(
        manufacturecode,
        modalnumber,
      );
      if (aiManualsResponse?.success && aiManualsResponse?.manuals?.length > 0) {
        setEquipmentManuals({
          equipment_id: route?.params?.equipmentId,
          database_type: aiManualsResponse?.database || aiManualsResponse?.source || '',
          manuals: aiManualsResponse?.manuals,
          total_count: aiManualsResponse?.total_count,
        });
      } else {
        setAiManualsError(true);
      }
      setManualsLoading(false);
    } catch (error) {
      setAiManualsError(true);
      setManualsLoading(false);
    }
  };

// const NavigateToImage = (it, index) => {
//   if (isPdf(it?.file_type)) {
//     showPdfFun(it);
//   } else if (isText(it?.file_type) || isDoc(it?.file_type)) {
//     FileViewer.open(it?.path_url || it?.file_path).catch(() => {});
//   } else {
//     navigation.navigate("WoListImageScreen", {
//       activeObject: it,
//       workOrderAttachments: galleryAttachments,
//       Index: index,
//       handleImageIndex,
//       // HandleAttachmentDeleteModal,
//       // AttachmentCloseModal,
//       // deleteModal,
//       // attachmentItem,
//       deleteAttachment: removeAttachment,
//       TotalAttachmentsFilter: name =>
//         removeAttachment(name, { updateIndex: false }),
//       screenName: "WorkOrderList",
//       specificStepItem: attachmentItem.reference_id
//     });
//   }
// };

const NavigateToImage = (it, index, list) => {
  if (isPdf(it?.file_type)) {
    showPdfFun(it);
  } else if (isText(it?.file_type) || isDoc(it?.file_type)) {
    FileViewer.open(it?.local_file_path || it?.original_file_path).catch(() => {});
  } else {
    navigation.navigate("WoListImageScreen", {
      activeObject: it,
      workOrderAttachments: list, // ✅ use filtered list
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
};

const handleImageIndex = (activeIndex) => {
  setImageindex(activeIndex);
  SetWoImage(galleryAttachments[activeIndex]);
};


const HandleAttachmentDeleteModal = (item,value) => {
   setisItLongPress(value)
    setDeleteModal(true);
    setAttachmentItem(item);
  };


const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };



const removeAttachment = (attachName, { updateIndex = false } = {}) => {
  if (!attachName) return;

  const normalizedId = attachName.toString();

  // ✅ FIX: Read LIVE state from Zustand, not the closed-over React value
  const currentAttachments = useEquipmentAttachmentStore.getState().galleryAttachments;

  const currentIndex = currentAttachments?.findIndex(item => {
    const name1 = item?.attachment_name?.toString();
    const name2 = item?.filename?.toString();
    const filePath = item?.file_path?.toString();
    return (
      name1 === normalizedId ||
      name2 === normalizedId ||
      filePath?.includes(normalizedId)
    );
  });

  const updated = currentAttachments?.filter(item => {
    const name1 = item?.attachment_name?.toString();
    const name2 = item?.filename?.toString();
    const filePath = item?.file_path?.toString();
    return !(
      name1 === normalizedId ||
      name2 === normalizedId ||
      filePath?.includes(normalizedId)
    );
  });

  setGalleryAttachments(updated);

  if (updated.length > 0 && currentIndex !== -1) {
    const nextIndex =
      currentIndex >= updated.length ? updated.length - 1 : currentIndex;
    setTimeout(() => {
      handleImageIndex(nextIndex);
    }, 0);
  }
};
 

const renderAttachmentItem = useCallback(
  (list) =>
    ({ item, index }) => {
      if (!item?.file_type) return null;

      const fileType = getFileCategory(item?.file_type);
      if (!fileType) return null;

      const handlePress = () => {
        NavigateToImage(item, index, list); // ✅ pass list
      };

      const handleLongPress = () => {
        HandleAttachmentDeleteModal(item, true);
      };

      const imageSource = resolveImageSource(item, fileType);
      const isSignature = item?.file_type?.toLowerCase() === 'signature';

      return (
        <View style={Workorderstyles.mediaimageLeft}>
          <Pressable
            onPress={handlePress}
            onLongPress={handleLongPress}
            delayLongPress={300}
          >
            <Image
              source={imageSource}
              style={styles.excelandText(iconSize)}
              resizeMode={isSignature ? 'contain' : 'cover'}
              fadeDuration={0}
  progressiveRenderingEnabled
            />
          </Pressable>
        </View>
      );
    },
  [iconSize]
);
  const getManualLabel = (type) => {
    if (type === 'pack_manual') return 'Internal manuals';
    if (type?.toLowerCase()?.includes('ai')) return 'Ai manuals';
    return '';
  };

  return (
    <View style={EquipmentLibraryStyles.mainView} pointerEvents={manualPressed ? 'none' : 'auto'}>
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
                  <FlatList
                    contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}
                    // data={galleryAttachments?.filter(item => !isPdf(item?.file_type))}
                      data={mediaAttachments}
                    keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
                    renderItem={renderAttachmentItem(mediaAttachments)}
                  />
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
                <View style={EquipmentLibraryStyles.mainIconTxt}>
                  <View style={EquipmentLibraryStyles.iconTxt}>
                    <Image
                      source={DocFilled}
                      resizeMode="contain"
                      style={
                        LibraryStyles.forwardIcon(iconSize)
                      }
                    />
                    <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
                      {Strings.DOCUMENTS}
                    </Text>
                  </View>
                </View>
              </Pressable>
            </CollapseHeader>
            <CollapseBody>
              <View>
                {dExpanded && (
                <View style={Workorderstyles.imagesView}>
                  <FlatList
                    contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', gap: 2 }}
                    // data={galleryAttachments?.filter(item => !isPdf(item?.file_type))}
                      data={documentAttachments}
                    keyExtractor={(item, index) => item?.id?.toString() || index.toString()}
                    renderItem={renderAttachmentItem(documentAttachments)}
                  />
                </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>

          <Collapse isExpanded={ManualsExpanded}>
            <CollapseHeader>
              
              <View style={[EquipmentLibraryStyles.mainIconTxt,
                {justifyContent: 'space-between'}
              ]}>
                <View>
                <Pressable
                  onPress={() => funExpand(LibraryCategories.MANUALS)}>
                  <View style={EquipmentLibraryStyles.iconTxt}>
                    <AnchorIcon width={25} height={25} />
                    <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
                      {Strings.MANUALS}
                    </Text>
                  </View>
                </Pressable>
                </View>
                <View>
                  <Pressable
                  onPress={loadAiManuals}
                  style={[styles.retryButton,{opacity: manualsLoading ? 0.5 : 1}]}
                  disabled={manualsLoading || manualPressed}
                  >
                  {/* <Text style={styles.retryButtonText(fontSize)}>AI Manuals</Text> */}
                  <MoleculeIcon width={24} height={24} />
                  </Pressable>
                </View>
                </View>
            </CollapseHeader>

            <CollapseBody>
              {ManualsExpanded && (
                <View style={{padding:scale(4)}}>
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
                  {/* Show message if no manuals loaded */}
                  {!manualsLoading && equipmentManuals?.manuals?.length <= 0 && !aiManualsError && (
                    <View style={styles.retryContainer}>
                      <Text style={styles.retryText(fontSize)}>
                    {Strings.MANUALSERROR}
                      </Text>
                    </View>
                  )}
                  {/* Show error when AI manuals fetch returned no results */}
                  {!manualsLoading && aiManualsError && (
                    <View style={styles.retryContainer}>
                      <Text style={styles.retryText(fontSize)}>
                       {Strings.AI_MANUALS_ERROR}
                      </Text>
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
   
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
          specificStepItem={attachmentItem?.reference_id}
          FromLibrary = {true}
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
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
    // marginTop: 3,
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
    color: Colors.gray6,
  }),
  retryContainer: {
    alignItems: 'center',
    justifyContent: 'center',

    // paddingVertical: 15,
    // marginTop: 10,
  },
  retryText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray6,
    textAlign: 'center',
  }),
  retryButton: {
     paddingHorizontal: scale(6),
    // paddingVertical: 8,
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
