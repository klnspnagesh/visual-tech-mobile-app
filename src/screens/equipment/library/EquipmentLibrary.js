import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Alert,
  Pressable,
  ActivityIndicator,
  Linking,
  useWindowDimensions,
} from 'react-native';
import EquipmentLibraryStyles from './EquipmentLibraryStyles';
import Strings from '../../../utils/Strings';
import {
  IconSizes,
  increaseIconSize,
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../../utils/Values';
import Loader from '../../../utils/Loader';
import { manufacture_type, notesTagsTypes, PDFCOMVIEW } from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import { useFontSize } from '../../../components/FontSizeContext';
import useEquipmentAttachmentStore from './EquipmentAttachmentStore';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { storeLocalDeviceAttachments } from '../../../services/LocalDeviceStorage';
import {
  getEqptManualsAsync,
  getEqptManualsBase64,
} from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import DocFilled from '../../../assets/Images/docImg.png';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { isDoc, isPdf, isText, isVideo } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import FileViewer from 'react-native-file-viewer';
import Colors from '../../../utils/Colors';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { getAttachmentSasUrlByPathUrl } from '../../../services/AttachmentServices';
import { filterAttachmentsByType } from '../../../components/molecules/AttachmentUtils';
import LibraryStyles from '../../library/LibraryStyles';
import MoleculeIcon from '../../../assets/Images/Molecule.svg';
import { scale } from '../../../utils/Responsive';
import NetInfo from '@react-native-community/netinfo';
import { EventRegister } from 'react-native-event-listeners';
import { FlashList } from '@shopify/flash-list';
import AttachmentRenderItem from '../../../components/molecules/AttachmentRenderItem';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { equipment_test_ids } from '../../../utils/AutomationTestId';

const EquipmentLibrary = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const { setEquipmentManuals, equipmentManuals } = useTabData();
  let manufacturecode = route?.params?.equipObj?.manufacturer_code;
  let modalnumber = route?.params?.equipObj?.model_number;

  const [GalleryExpanded, setGalleryExpanded] = useState(true);
  const [ManualsExpanded, setManualsExpanded] = useState(true);
  const [dExpanded, setdExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [WoImage, SetWoImage] = useState('');
  const [imageindex, setImageindex] = useState(0);
  const galleryAttachments = useEquipmentAttachmentStore(state => state.galleryAttachments);
  const setGalleryAttachments = useEquipmentAttachmentStore(state => state.setGalleryAttachments);
  const syncTrigger = useEquipmentAttachmentStore(state => state.syncTrigger);
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [manualsLoading, setManualsLoading] = useState(false);
  const [isItLongPress, setisItLongPress] = useState(false);
  const [alternateManufacturer, setAlternateManufacturer] = useState([]);
  const [manualPressed, setManualPressed] = useState(false);
  const [aiManualsError, setAiManualsError] = useState(false);
  const [galleryViewMode, setGalleryViewMode] = useState('list');
  const [docsViewMode, setDocsViewMode] = useState('list');

  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Measure the real container width — useWindowDimensions can report a stale
  // (portrait) width inside the Media top-tab scene, which left the space-between
  // grid rows with too few columns and huge gaps in landscape. See Library.js.
  const [measuredWidth, setMeasuredWidth] = useState(0);
  const availableWidth = measuredWidth > 0
    ? measuredWidth
    : screenWidth - insets.left - insets.right;

  const THUMB_SIZE = increaseIconSize(IconSizes.SIZE45, iconSize);
  const ITEM_SIZE = THUMB_SIZE + 20;

  const GRID_ITEM_WIDTH = THUMB_SIZE;
  const GRID_COLUMNS = Math.max(1, Math.floor((availableWidth - 16) / (GRID_ITEM_WIDTH + 8)));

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
    const fileName = data?.attachment_name || data?.filename || data?.file_name || '';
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

  const getWoEquipmentAttachments = React.useCallback(async () => {
    setLoading(true);
    const equipmentId = MathTruncHandler(route.params.equipmentId);

    db.transaction(tx => {
      // Query by attachment's own reference_type (since attachment_link might not exist for equipment)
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
    a.reference_id,
    a.reference_type,
    COALESCE(MAX(al.is_primary), '0') AS is_primary
  FROM attachment a
  LEFT JOIN attachment_link al
    ON (CAST(a.id AS INTEGER) = CAST(al.attachment_id AS INTEGER) OR CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT) OR a.id = al.attachment_id)
    AND al.reference_id = ?
    AND al.reference_type = ?
  WHERE
    a.reference_id = ?
    AND a.reference_type = ?
    AND a.file_type NOT LIKE 'signature%'
  GROUP BY a.id
  ORDER BY a.created_date ASC
  `,
        [equipmentId, notesTagsTypes.equipment, equipmentId, notesTagsTypes.equipment],
        async (_, results) => {
          try {
            if (results.rows.length > 0) {
              let woEqptAttachments = [];

              for (let i = 0; i < results.rows.length; i++) {
                let rowItem = results.rows.item(i);

                // Filter out signature attachments
                if (rowItem?.file_type?.toLowerCase?.() === 'signature') {
                  continue;
                }

                const isVideoFile = isVideo(rowItem?.file_type);
                const isLocalPath = rowItem?.path_url && !rowItem.path_url.startsWith('http');
                let sasUrl = null;
                if (isVideoFile) {
                  if (!isLocalPath) {
                    const originalPathUrl = rowItem?.original_path_url;
                    if (originalPathUrl?.includes('?sv=') || originalPathUrl?.includes('&sv=')) {
                      // Already SAS-signed by login sync — skip the extra network round-trip
                      sasUrl = originalPathUrl;
                    } else {
                      try {
                        sasUrl = await getAttachmentSasUrlByPathUrl(rowItem?.path_url, rowItem?.id);
                      } catch (_e) {}
                    }
                    if (!sasUrl) continue;
                  }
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
                  created_date: rowItem?.created_date,
                  local_file_path: isLocalPath ? rowItem?.path_url : null,
                  thumbnail_url: rowItem?.thumbnail_url || rowItem?.original_path_url || rowItem?.path_url,
                  original_file_path: isVideoFile
                    ? (isLocalPath ? (rowItem?.original_path_url || rowItem?.path_url) : sasUrl)
                    : rowItem?.original_path_url,
                  workorder_id: rowItem?.work_order_id,
                  workorder_step_id: rowItem?.workorder_step_id,
                  workorder_workflow_id: rowItem?.workorder_workflow_id,
                });
              }

              setGalleryAttachments(woEqptAttachments);
            }
          } catch (_err) {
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
  }, [route?.params?.equipmentId]);

  // Refetch when equipment attachments sync from WebSocket
  React.useEffect(() => {
    getWoEquipmentAttachments();
  }, [syncTrigger]);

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
  };

  const loadMoreManuals = async () => {
    setManualsLoading(true);
    const pageNo = Math.round(equipmentManuals?.manuals?.length / 10);
    let eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber, alternateManufacturer ? alternateManufacturer : manufacturecode, pageNo + 1);
    if (eqptManuals?.success) {
      setEquipmentManuals({
        ...equipmentManuals,
        manuals: [...equipmentManuals?.manuals, ...eqptManuals?.manuals],
      });
    }
    setManualsLoading(false);
  };

  const getManuals = async () => {
    if (
      equipmentManuals?.equipment_id &&
      equipmentManuals?.equipment_id == route?.params?.equipmentId &&
      equipmentManuals?.manuals?.length > 0
    ) {
      return;
    }
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      setEquipmentManuals({ manuals: [] });
      return;
    }
    setEquipmentManuals({});
    setAiManualsError(false);
    setManualsLoading(true);
    const alternateMfg = getAlternateManufacturer();
    let eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber, alternateMfg ? alternateMfg : manufacturecode, 1);
    if (eqptManuals?.success) {
      setEquipmentManuals({
        equipment_id: route?.params?.equipmentId,
        database_type: eqptManuals?.database || '',
        manuals: eqptManuals?.manuals,
        total_count: eqptManuals?.total_count,
      });
    } else {
      setEquipmentManuals({ manuals: [] });
    }
    setManualsLoading(false);
  };

  const loadAiManuals = async () => {
    try {
      setManualsLoading(true);
      setAiManualsError(false);
      const aiManualsResponse = await getEquipmentManuals(manufacturecode, modalnumber);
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

  const handleImageIndex = useCallback((activeIndex) => {
    setImageindex(activeIndex);
    SetWoImage(galleryAttachments[activeIndex]);
  }, [galleryAttachments]);

  const HandleAttachmentDeleteModal = useCallback((item, value) => {
    setisItLongPress(value);
    setDeleteModal(true);
    setAttachmentItem(item);
  }, []);

  const AttachmentCloseModal = () => setDeleteModal(false);

  const removeAttachment = useCallback((attachName, _options = {}) => {
    if (!attachName) return;

    const normalizedId = attachName.toString();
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
  }, [handleImageIndex]);

  const NavigateToImage = useCallback((it, index, sectionType = "media") => {
    const list = sectionType === "doc" ? documentAttachments : mediaAttachments;
    if (isPdf(it?.file_type)) {
      showPdfFun(it);
    } else if (isText(it?.file_type) || isDoc(it?.file_type)) {
      FileViewer.open(it?.local_file_path || it?.original_file_path).catch(() => {});
    } else {
      navigation.navigate("WoListImageScreen", {
        activeObject: it,
        workOrderAttachments: list,
        Index: index,
        handleImageIndex,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name => removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
        specificStepItem: attachmentItem.reference_id,
        FromLibrary: true,
      });
    }
  }, [mediaAttachments, documentAttachments, attachmentItem, navigation, removeAttachment]);

  const listData = useMemo(() => {
    const buildSection = (type, title, items, expanded, sectionViewMode) => {
      const header = { type: "header", key: type + "_header", title, count: items?.length };
      if (!expanded) return [header];
      if (sectionViewMode === 'grid') {
        const rows = [];
        for (let i = 0; i < items.length; i += GRID_COLUMNS) {
          rows.push({
            type: "row",
            key: type + "_row_" + GRID_COLUMNS + "_" + i,
            sectionType: type,
            items: items.slice(i, i + GRID_COLUMNS).map((item, j) => ({
              type,
              key: item?.id ?? type + "_" + (i + j),
              item: item || {},
              index: i + j,
            })),
          });
        }
        return [header, ...rows];
      }
      return [
        header,
        ...items.map((item, index) => ({
          type,
          key: item?.id ?? type + "_" + index,
          item: item || {},
          index,
        })),
      ];
    };

    return [
      ...buildSection("media", Strings.GALLERY, mediaAttachments, GalleryExpanded, galleryViewMode),
      ...buildSection("doc", Strings.DOCUMENTS, documentAttachments, dExpanded, docsViewMode),
    ];
  }, [
    mediaAttachments,
    documentAttachments,
    GalleryExpanded,
    dExpanded,
    galleryViewMode,
    docsViewMode,
    GRID_COLUMNS,
  ]);

  const stickyHeaderIndices = useMemo(() =>
    listData.reduce((acc, item, index) => {
      if (item.type === 'header') acc.push(index);
      return acc;
    }, []),
  [listData]);

  const overrideItemLayout = useCallback(
    (layout, item, _index, maxColumns) => {
      if (item.type === "header") {
        layout.span = maxColumns;
        layout.size = 40;
      } else if (item.type === "row") {
        layout.span = maxColumns;
        layout.size = GRID_ITEM_WIDTH + 40;
      } else {
        layout.span = 1;
        layout.size = ITEM_SIZE;
      }
    },
    [ITEM_SIZE, GRID_ITEM_WIDTH, GRID_COLUMNS]
  );

  const renderItem = useCallback(({ item }) => (
    <AttachmentRenderItem
      item={item}
      galleryViewMode={galleryViewMode}
      docsViewMode={docsViewMode}
      setGalleryViewMode={setGalleryViewMode}
      setDocsViewMode={setDocsViewMode}
      onGalleryHeaderPress={() => setGalleryExpanded(prev => !prev)}
      onDocsHeaderPress={() => setdExpanded(prev => !prev)}
      renderGalleryIcon={() => <GalleryIcon width={25} height={25} />}
      renderDocsIcon={() => (
        <Image
          source={DocFilled}
          resizeMode="contain"
          style={LibraryStyles.forwardIconDocs(iconSize)}
        />
      )}
      gridItemWidth={GRID_ITEM_WIDTH}
      gridColumns={GRID_COLUMNS}
      thumbSize={THUMB_SIZE}
      onPress={NavigateToImage}
      onLongPress={(it) => HandleAttachmentDeleteModal(it, true)}
      logTag="EquipmentLibrary"
    />
  ), [
    galleryViewMode,
    docsViewMode,
    iconSize,
    GRID_ITEM_WIDTH,
    GRID_COLUMNS,
    THUMB_SIZE,
    NavigateToImage,
    HandleAttachmentDeleteModal,
  ]);

  const getItemType = (item) => {
    if (item?.type === "header") return "header";
    if (item?.type === "row") return "row";
    return "item";
  };

  const getManualLabel = (type) => {
    if (type === 'pack_manual') return 'Internal manuals';
    if (type?.toLowerCase()?.includes('ai')) return 'Ai manuals';
    return '';
  };

  const ManualsFooter = useMemo(() => (
    <View>
      <View style={[EquipmentLibraryStyles.mainIconTxt, { justifyContent: 'space-between' }]}>
        <Pressable
          testID={equipment_test_ids.equipment_library_manuals_toggle}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_library_manuals_toggle}
          onPress={() => setManualsExpanded(prev => !prev)}>
          <View style={EquipmentLibraryStyles.iconTxt}>
            <AnchorIcon width={25} height={25} />
            <Text style={EquipmentLibraryStyles.typeText(fontSize)}>
              {Strings.MANUALS}
            </Text>
          </View>
        </Pressable>
        <Pressable
          testID={equipment_test_ids.equipment_library_ai_manuals_retry}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_library_ai_manuals_retry}
          onPress={loadAiManuals}
          style={[styles.retryButton, { opacity: manualsLoading ? 0.5 : 1 }]}
          disabled={manualsLoading || manualPressed}
        >
          <MoleculeIcon width={24} height={24} />
        </Pressable>
      </View>

      {ManualsExpanded && (
        <View style={{ padding: scale(4) }}>
          {equipmentManuals?.manuals?.length > 0 && (
            <>
              <Text style={styles.manualTypeText(fontSize)}>
                {getManualLabel(equipmentManuals?.database_type)}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                {equipmentManuals?.manuals?.map((item, index) => (
                  <Pressable
                    key={index}
                    testID={equipment_test_ids.equipment_library_manual_item(item?.manual_id ?? index)}
                    accessible={true}
                    accessibilityLabel={equipment_test_ids.equipment_library_manual_item(item?.manual_id ?? index)}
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
                    <Text style={styles.manualName}>{item?.manual_name}</Text>
                  </Pressable>
                ))}
              </View>
            </>
          )}
          {manualsLoading && (
            <View style={styles.aiManualsLoadingContainer}>
              <ActivityIndicator size="small" color={Colors.blue} />
              <Text style={styles.aiManualsLoadingText(fontSize)}>
                Loading manuals...
              </Text>
            </View>
          )}
          {!manualsLoading && equipmentManuals?.manuals?.length <= 0 && !aiManualsError && (
            <View style={styles.retryContainer}>
              <Text style={styles.retryText(fontSize)}>
                {Strings.MANUALSERROR}
              </Text>
            </View>
          )}
          {!manualsLoading && aiManualsError && (
            <View style={styles.retryContainer}>
              <Text style={styles.retryText(fontSize)}>
                {Strings.AI_MANUALS_ERROR}
              </Text>
            </View>
          )}
        </View>
      )}
      <View style={EquipmentLibraryStyles.bottomLineTop} />
    </View>
  ), [ManualsExpanded, equipmentManuals, manualsLoading, aiManualsError, fontSize, iconSize, manualPressed]);

  return (
    <View
      style={EquipmentLibraryStyles.mainView}
      pointerEvents={manualPressed ? 'none' : 'auto'}
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - measuredWidth) > 1) setMeasuredWidth(w);
      }}
    >
      <View style={EquipmentLibraryStyles.subView} />

      {!loading ? (
        <FlashList
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) => item.key}
          estimatedItemSize={ITEM_SIZE}
          numColumns={1}
          overrideItemLayout={overrideItemLayout}
          getItemType={getItemType}
          stickyHeaderIndices={stickyHeaderIndices}
          extraData={availableWidth}
          contentContainerStyle={{ paddingLeft: 5 }}
          ListFooterComponent={ManualsFooter}
        />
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
          FromLibrary={true}
        />
      )}
      <View style={EquipmentLibraryStyles.bottomLine} />
    </View>
  );
};

const styles = StyleSheet.create({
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
  },
  retryText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray6,
    textAlign: 'center',
  }),
  retryButton: {
    paddingHorizontal: scale(6),
    borderRadius: 5,
  },
  manualTypeText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    paddingLeft: 5,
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
  },
});

export default EquipmentLibrary;
