import React, { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Modal,
  Image,
  StyleSheet,
  Platform,
  Pressable,
  useWindowDimensions,
  Alert,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import { ReactNativeZoomableView } from '@openspacelabs/react-native-zoomable-view';
import SoundPlayer from 'react-native-sound-player';

import Colors from '../../../../utils/Colors';
import Strings from '../../../../utils/Strings';
import Loader from '../../../../utils/Loader';
import Toast from '../../../../utils/Toast';
import { FontsFamily } from '../../../../utils/Values';
import { HandleModeChange } from '../../../../utils/OrientationChange';
import { notesTagsTypes, Varaitions } from '../../../../utils/constants';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import {
  isAudio,
  isImage,
  isVideo,
} from '../../workorder/workOrderUtils/WorkOrderUtils';

import LeftChevronIcon from '../../../../assets/Images/left_chevron.svg';
import RightChevronIcon from '../../../../assets/Images/right_chevron.svg';
import VideoComponent from './VideoComponent';
import AttachmentDeleteModal from './AttachmentDeleteModal';
import { FooterSection, RenderModalHeaderFooter } from './RenderModalHeaderFooter';
import AudioComponent from './AudioComponent';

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
/* IMAGE VIEWER */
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
    }, [index]);

    const imageUri = activeObject?.original_file_path?.startsWith('http')
      ? activeObject.original_file_path
      : `file://${activeObject.original_file_path}`;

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
          contentWidth={width}
          contentHeight={height}
          style={styles.zoomView}>
          <Image
            source={{ uri: imageUri }}
            style={{
              width: orientation === Varaitions.LANDSCAPE ? width * 0.9 : width * 0.8,
              height: orientation === Varaitions.LANDSCAPE ? height * 0.85 : height * 0.55,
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
/* MAIN MODAL */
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
  } = props;

  const { width, height } = useWindowDimensions();
  const orientation = HandleModeChange();
  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const [loading, setLoading] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [userName, setUserName] = useState('');
  const [showOverlays, setShowOverlays] = useState(false);

  const overlayTimerRef = useRef(null);
  const lastIndex = workOrderAttachments.length - 1;

  /* ---------------------------------- */
  /* USER */
  useEffect(() => {
    setLoading(false);
    getUserFromStorageAsync(Strings.TECH_NAME).then(setUserName);
  }, []);

  /* ---------------------------------- */
  /* 🔥 HANDLE MEDIA CHANGE */
  useEffect(() => {
    try {
      SoundPlayer.stop();
    } catch (e) {}

    setIsPlaying(false);

    if (isAudio(activeObject?.file_type)) {
      setTimeout(() => {
        try {
          SoundPlayer.playUrl(activeObject.original_file_path);
          setIsPlaying(true);
        } catch (e) {
          console.log('Audio play error', e);
        }
      }, 300);
    }

    return () => {
      try {
        SoundPlayer.stop();
      } catch (e) {}
    };
  }, [activeObject]);

  /* ---------------------------------- */
  const playPauseToggle = () => {
    if (isPlaying) {
      SoundPlayer.pause();
      setIsPlaying(false);
    } else {
      SoundPlayer.playUrl(activeObject?.original_file_path);
      setIsPlaying(true);
    }
  };

  const handleSingleTap = () => {
    if (!isLandscape) return;
    if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    setShowOverlays((prev) => !prev);
  };

  useEffect(() => {
    if (isLandscape && showOverlays) {
      overlayTimerRef.current = setTimeout(() => {
        setShowOverlays(false);
      }, 3000);
    }
    return () => {
      if (overlayTimerRef.current) clearTimeout(overlayTimerRef.current);
    };
  }, [showOverlays, isLandscape]);

  const formatedDate = (d) => (d ? new Date(d).toLocaleString() : '');

  /* ---------------------------------- */
  return (
    <Modal visible={handleImage} presentationStyle="overFullScreen">
      <View style={styles.container}>
        <RenderModalHeaderFooter
          onBack={() => {
            try {
              SoundPlayer.stop();
            } catch (e) {}
            ImageModal();
          }}
          onClose={ImageModal}
          onDelete={() => HandleAttachmentDeleteModal(activeObject)}
          onDownload={() => {}}
        />

        {loading ? (
          <Loader />
        ) : (
          <Pressable style={{ flex: 1 }} onPress={handleSingleTap}>
            {/* Portrait-only UI */}
            {!isLandscape && (
              <>
                <IndexSection index={Index} total={workOrderAttachments.length} />
                {isImage(activeObject?.file_type) && (
                  <ImageViewer
                    activeObject={activeObject}
                    index={Index}
                    lastIndex={lastIndex}
                    onNext={() => handleImageIndex(Index + 1)}
                    onPrev={() => handleImageIndex(Index - 1)}
                    width={width}
                    height={height}
                    orientation={orientation}
                  />
                )}
                {isVideo(activeObject?.file_type) && (
                  <VideoComponent
                    activeObject={activeObject}
                    index={Index}
                    lastIndex={lastIndex}
                    onNext={() => handleImageIndex(Index + 1)}
                    onPrev={() => handleImageIndex(Index - 1)}
                  />
                )}
                {isAudio(activeObject?.file_type) && (
                  <AudioComponent
                    activeObject={activeObject}
                    index={Index}
                    lastIndex={lastIndex}
                    onNext={() => handleImageIndex(Index + 1)}
                    onPrev={() => handleImageIndex(Index - 1)}
                  />
                )}
                <FooterSection
                  activeObject={activeObject}
                  userName={userName}
                  formatedDate={formatedDate}
                  referenceTypeLabels={referenceTypeLabels}
                />
              </>
            )}

            {/* Landscape media (without persistent overlays) */}
            {isLandscape && (
              <>
                {isImage(activeObject?.file_type) && (
                  <ImageViewer
                    activeObject={activeObject}
                    index={Index}
                    lastIndex={lastIndex}
                    onNext={() => handleImageIndex(Index + 1)}
                    onPrev={() => handleImageIndex(Index - 1)}
                    width={width}
                    height={height}
                    orientation={orientation}
                  />
                )}
                {isVideo(activeObject?.file_type) && (
                  <VideoComponent
                    activeObject={activeObject}
                    index={Index}
                    lastIndex={lastIndex}
                    onNext={() => handleImageIndex(Index + 1)}
                    onPrev={() => handleImageIndex(Index - 1)}
                  />
                )}
                {isAudio(activeObject?.file_type) && (
                  <AudioComponent
                    activeObject={activeObject}
                    index={Index}
                    lastIndex={lastIndex}
                    onNext={() => handleImageIndex(Index + 1)}
                    onPrev={() => handleImageIndex(Index - 1)}
                  />
                )}
              </>
            )}

            {/* Landscape overlays (shown on tap) */}
            {isLandscape && showOverlays && (
              <>
                <View style={styles.overlayTop}>
                  <IndexSection index={Index} total={workOrderAttachments.length} />
                </View>
                <View style={styles.overlayBottom}>
                  <FooterSection
                    activeObject={activeObject}
                    userName={userName}
                    formatedDate={formatedDate}
                    referenceTypeLabels={referenceTypeLabels}
                  />
                </View>
              </>
            )}
          </Pressable>
        )}
      </View>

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

      <Toast visible={false} message="" />
    </Modal>
  );
});

/* ---------------------------------- */
/* STYLES */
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
  audioContainer: {
    flex: 1,
    backgroundColor: '#282c34',
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Overlay styles for landscape
  overlayTop: {
    position: 'absolute',
    top: 60, // below status bar + header
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 10,
  },
  overlayBottom: {
    position: 'absolute',
    bottom: 20,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    zIndex: 10,
  },
});