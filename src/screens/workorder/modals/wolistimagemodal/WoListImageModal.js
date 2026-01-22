import React, { memo, useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  Image,
  StyleSheet,
  Platform,
  Pressable,
  useWindowDimensions,
  NativeModules,
} from 'react-native';
import { ReactNativeZoomableView } from '@openspacelabs/react-native-zoomable-view';
import SoundPlayer from 'react-native-sound-player';
import RNFS from 'react-native-fs';
import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import Toast from '../../../../utils/Toast';
import { FontsFamily } from '../../../../utils/Values';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { notesTagsTypes, Varaitions } from '../../../../utils/constants';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import { isAudio, isImage, isVideo } from '../../workorder/workOrderUtils/WorkOrderUtils';
import LeftChevronIcon from '../../../../assets/Images/left_chevron.svg';
import RightChevronIcon from '../../../../assets/Images/right_chevron.svg';
import VideoComponent from './VideoComponent';
import AttachmentDeleteModal from './AttachmentDeleteModal';
import { FooterSection, RenderModalHeaderFooter } from './RenderModalHeaderFooter';
import db from '../../../../sqlDatabase/SqliteMainDb';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

const MIN_ZOOM = 1;
const MAX_ZOOM = 5;

/* ---------------------------------- */
const referenceTypeLabels = {
  [notesTagsTypes.company]: 'Company',
  [notesTagsTypes.technician]: 'Technician',
  [notesTagsTypes.contact]: 'Contact',
  [notesTagsTypes.customer]: 'Customer',
  [notesTagsTypes.equipment]: 'Equipment',
  [notesTagsTypes.vendor]: 'Vendor',
  [notesTagsTypes.item]: 'Item',
  [notesTagsTypes.work_flow]: 'Work Flow',
  [notesTagsTypes.work_flow_step]: 'Work Flow Step',
  [notesTagsTypes.work_order]: 'Work Order',
  [notesTagsTypes.work_order_work_flow]: 'Work Order Work Flow',
  [notesTagsTypes.work_order_step]: 'Work Order Step',
};

/* ---------------------------------- */
const IndexSection = memo(({ index, total }) => (
  <View style={styles.indexWrapper}>
    <Text style={styles.indexText}>{`${index + 1} / ${total}`}</Text>
  </View>
));

/* ---------------------------------- */
const ImageViewer = memo(
  ({ activeObject, index, lastIndex, onNext, onPrev, width, height, orientation }) => {
    const zoomRef = useRef(null);
    const isResettingRef = useRef(false);

    const resetZoom = useCallback(() => {
      if (isResettingRef.current) return;
      isResettingRef.current = true;
      zoomRef.current?.zoomTo(MIN_ZOOM);
      setTimeout(() => (isResettingRef.current = false), 80);
    }, []);

    useEffect(() => {
      resetZoom();
    }, [index, resetZoom]);

    const imageUri = activeObject?.original_file_path?.startsWith('http')
      ? activeObject.original_file_path
      : `file://${activeObject.original_file_path}`;

    const imgWidth = orientation === Varaitions.LANDSCAPE ? width * 0.9 : width * 0.8;
    const imgHeight = orientation === Varaitions.LANDSCAPE ? height * 0.85 : height * 0.55;

    return (
      <View style={styles.mediaContainer}>
        <Pressable
          disabled={index === 0}
          onPress={() => {
            resetZoom();
            onPrev();
          }}
          style={[styles.navButton, { opacity: index === 0 ? 0.3 : 1 }]}>
          <LeftChevronIcon width={28} height={28} />
        </Pressable>

        <ReactNativeZoomableView
          ref={zoomRef}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          zoomStep={0.5}
          contentWidth={imgWidth}
          contentHeight={imgHeight}
          style={styles.zoomView}
        >
          <Image
            source={{ uri: imageUri }}
            style={{
              width: imgWidth,
              height: imgHeight,
              resizeMode: 'contain',
            }}
          />
        </ReactNativeZoomableView>

        <Pressable
          disabled={index === lastIndex}
          onPress={() => {
            resetZoom();
            onNext();
          }}
          style={[styles.navButton, { opacity: index === lastIndex ? 0.3 : 1 }]}>
          <RightChevronIcon width={28} height={28} />
        </Pressable>
      </View>
    );
  }
);

/* ---------------------------------- */
export const WoListImageModal = memo((props) => {

  const {
    handleImage,
    ImageModal,
    activeObject,
    workOrderAttachments,
    Index,
    handleImageIndex,
    deleteModal,
    attachmentItem,
    HandleAttachmentDeleteModal,
    AttachmentCloseModal,
    deleteAttachment,
    specificStepItem,
    TotalAttachmentsFilter,
    navigation
  } = props;

  const { width, height } = useWindowDimensions();
  const orientation = HandleModeChange();
  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const [userName, setUserName] = useState('');
  const [showOverlays, setShowOverlays] = useState(false);
  const [referenceTypeName, setReferenceTypeName] = useState('');
  const [referenceTypeObj, setReferenceTypeObj] = useState({});
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  const overlayTimerRef = useRef(null);
  const lastIndex = workOrderAttachments.length - 1;

  /* ---------------------------- */
  /* Get tech name once */

  useEffect(() => {
  const loadUser = async () => {
    try {
      const name = await getUserFromStorageAsync(Strings.TECH_NAME);
      setUserName(name ?? '');
    } catch (e) {
      console.error('Failed to load tech name', e);
    }
  };

  loadUser();
}, []);


  /* ---------------------------- */
  /* Optimized DB lookup */
  const fetchReferenceData = useCallback(() => {
    if (!activeObject) return;

    const respectedType = referenceTypeLabels[activeObject?.reference_type];
    const referenceId = Number(activeObject?.reference_id);
    if (!respectedType || !referenceId) return;

    const queryMap = {
      'Work Order': {
        query: "SELECT * FROM work_order WHERE work_order_id = ?",
        parser: (row) => ({ name: row.name, obj: row }),
      },
      'Work Order Step': {
        query: "SELECT attribute FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?",
        parser: (row) => {
          const attr = JSON.parse(row.attribute || '[]')[0] || {};
          return { name: attr.step_name || 'Unknown Step', obj: attr };
        }
      },
      'Equipment': {
        query: "SELECT * FROM equipment WHERE equipment_id = ?",
        parser: (row) => ({ name: row.equipment_type, obj: row }),
      }
    };

    const config = queryMap[respectedType];
    if (!config) return;

    db.transaction(tx => {
      tx.executeSql(
        config.query,
        [referenceId],
        (_, results) => {
          if (results.rows.length) {
            const parsed = config.parser(results.rows.item(0));
            setReferenceTypeName(parsed.name);
            setReferenceTypeObj(parsed.obj);
          }
        }
      );
    });

  }, [activeObject]);

  useEffect(() => {
    fetchReferenceData();
  }, [fetchReferenceData]);

  /* ---------------------------- */
  /* Toast helper */
  const showToast = useCallback((message) => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2500);
  }, []);

  /* ---------------------------- */
  /* Download handler — unchanged but optimized checks */
  const attachmentDownload = useCallback(async () => {
    try {
      const path = activeObject?.original_file_path;
      if (!path) return showToast('No file to download');

      const fileUri = path.startsWith('file://') ? path : `file://${path}`;
      if (!(await RNFS.exists(fileUri))) return showToast('Source file missing');

      const ext = fileUri.split('.').pop();
      const fileName = activeObject.attachment_name || `file_${Date.now()}.${ext}`;
      const basePath =
        Platform.OS === 'android'
          ? `${RNFS.ExternalStorageDirectoryPath}/Download`
          : RNFS.DocumentDirectoryPath;

      await RNFS.mkdir(basePath).catch(() => { });

      let finalPath = `${basePath}/${fileName}`;
      let counter = 1;

      while (await RNFS.exists(finalPath)) {
        const base = fileName.replace(/\.[^/.]+$/, '');
        finalPath = `${basePath}/${base}(${counter}).${ext}`;
        counter++;
      }

      await RNFS.writeFile(finalPath, await RNFS.readFile(fileUri, 'base64'), 'base64');

      if (Platform.OS === 'android') {
        NativeModules.MediaScannerConnection?.scanFile(finalPath, `image/${ext}`);
        showToast(`Saved: ${finalPath.split('/').pop()}`);
      } else {
        showToast(`File saved`);
      }

    } catch (error) {
      showToast(error?.message || 'Error saving file');
    }
  }, [activeObject, showToast]);

  /* ---------------------------- */
  /* Handle audio/video switching */

  /* ---------------------------- */
  /* Landscape overlays */
  const handleSingleTap = useCallback(() => {
    if (!isLandscape) return;
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    setShowOverlays(prev => !prev);
  }, [isLandscape]);

  useEffect(() => {
    if (isLandscape && showOverlays) {
      overlayTimerRef.current = setTimeout(() => setShowOverlays(false), 2500);
    }
    return () => overlayTimerRef.current && clearTimeout(overlayTimerRef.current);
  }, [showOverlays, isLandscape]);

  /* ---------------------------- */
  const onNext = useCallback(() => handleImageIndex(Index + 1), [Index, handleImageIndex]);
  const onPrev = useCallback(() => handleImageIndex(Index - 1), [Index, handleImageIndex]);

const formatCustomDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const options = {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  };
  const time = date.toLocaleTimeString('en-US', options); // 03:30 PM
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear()).slice(-2);

  return `${time} ${day}/${month}/${year}`;
};

  /* ---------------------------- */
  /* Memoized media */
  const RenderMedia = useMemo(() => {
    if (isImage(activeObject?.file_type)) {
      return (
        <ImageViewer
          activeObject={activeObject}
          index={Index}
          lastIndex={lastIndex}
          onNext={onNext}
          onPrev={onPrev}
          width={width}
          height={height}
          orientation={orientation}
        />
      );
    }

    if (isVideo(activeObject?.file_type) || isAudio(activeObject?.file_type)) {
      return (
        <VideoComponent
          activeObject={activeObject}
          index={Index}
          lastIndex={lastIndex}
          onNext={onNext}
          onPrev={onPrev}
        />
      );
    }

    return null;
  }, [activeObject, Index, width, height, orientation, onNext, onPrev]);

  const Footer = useMemo(() => (
    <FooterSection
      activeObject={activeObject}
      userName={userName}
      formatedDate={formatCustomDate}
      referenceTypeLabels={referenceTypeLabels}
      referenceTypeName={referenceTypeName}
      referenceTypeObj={referenceTypeObj}
      navigation={navigation}
      onClose={ImageModal}
    />
  ), [activeObject, userName, referenceTypeName, referenceTypeObj]);

  /* ---------------------------- */
  return (
    <Modal visible={handleImage} 
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
    >
      <GestureHandlerRootView style={{ flex: 1 }}>
        <View style={styles.container}>

          <RenderModalHeaderFooter
            onBack={() => {
              try { SoundPlayer.stop(); } catch { }
              ImageModal();
            }}
            onClose={ImageModal}
            onDelete={() => HandleAttachmentDeleteModal(activeObject)}
            onDownload={attachmentDownload}
          />

          <Pressable style={{ flex: 1 }} onPress={handleSingleTap}>
          {!isLandscape && (
            <>
              <IndexSection index={Index} total={workOrderAttachments.length} />
              {RenderMedia}
              {Footer}
            </>
          )}

          {isLandscape && (
            <>
              {RenderMedia}
              {showOverlays && (
                <>
                  <View style={styles.overlayTop}>
                    <IndexSection index={Index} total={workOrderAttachments.length} />
                  </View>
                  <View style={styles.overlayBottom}>
                    {Footer}
                  </View>
                </>
              )}
            </>
          )}
          </Pressable>
        </View>
      </GestureHandlerRootView>
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={TotalAttachmentsFilter}
          specificStepItem={specificStepItem}
          deleteAttachment={deleteAttachment}
        />
      )}

      <Toast visible={toastVisible} message={toastMessage} />
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
    marginTop: Platform.OS === 'ios' ? 40 : 0,
  },
  indexWrapper: {
    alignItems: 'center',
    padding: 10,
  },
  indexText: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    paddingHorizontal: 12,
    borderRadius: 4,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  mediaContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navButton: {
    padding: 8,
  },
  zoomView: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  overlayTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 5,
    alignItems: 'center',
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,1)',
  },
  overlayBottom: {
    position: 'absolute',
    bottom: 15,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    backgroundColor: 'rgba(255,255,255,1)',
    zIndex: 10,
  },
});
