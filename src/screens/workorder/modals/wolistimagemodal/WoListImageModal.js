import React, {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState
} from "react";
import {
  View,
  Text,
  Modal,
  Image,
  StyleSheet,
  Platform,
  TouchableOpacity,
  Dimensions,
  Pressable,
  NativeModules
} from "react-native";

import PagerView from "react-native-pager-view";
import RNFS from 'react-native-fs';

import {
  GestureHandlerRootView
} from "react-native-gesture-handler";

import Colors from "../../../../utils/Colors";
import Strings from "../../../../utils/Strings";
import Toast from "../../../../utils/Toast";
import { FontsFamily } from "../../../../utils/Values";
import { HandleModeChange } from "../../../../utils/OrientationChange";
import { referenceTypeLabels, Varaitions } from "../../../../utils/constants";
import { getUserFromStorageAsync } from "../../../../services/LocalStorage";

import {
  isAudio,
  isImage,
} from "../../workorder/workOrderUtils/WorkOrderUtils";

import VideoComponent from "./VideoComponent";
import AttachmentDeleteModal from "./AttachmentDeleteModal";
import {
  FooterSection,
  RenderModalHeaderFooter
} from "./RenderModalHeaderFooter";

import db from "../../../../sqlDatabase/SqliteMainDb";
import FullScreenWithZoom from "./FullScreenWithZoom";
import { useNavigation } from "@react-navigation/native";
import { SafeAreaView } from "react-native-safe-area-context";

// CRITICAL FIX: Global rotation state to disable gestures during rotation
let isDeviceRotating = false;
const ROTATION_DEBOUNCE_MS = 400;



export const WoListImageModal = memo((props) => {
  const navigation = useNavigation();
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
  
    screenName
  } = props;
console.log(navigation,'ahsdajdsg')
  const orientation = HandleModeChange();
  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const [userName, setUserName] = useState("");
  const [zoomVisible, setZoomVisible] = useState(false);
  const [zoomUri, setZoomUri] = useState("");
  const [referenceTypeName, setReferenceTypeName] = useState('');
  const [referenceTypeObj, setReferenceTypeObj] = useState({});
  const [showLandscapeUI, setShowLandscapeUI] = useState(true);
  const [isRotating, setIsRotating] = useState(false); // <-- CRITICAL: Track rotation state
  const landscapeTimerRef = useRef(null);
  const pagerRef = useRef(null);
  const isUnmountingRef = useRef(false);
  const rotationTimerRef = useRef(null);
  const [toastMessage, setToastMessage] = useState('');
  const [toastVisible, setToastVisible] = useState(false);

  /* -------------------------------------------- */
  /* FIX 1: DETECT ROTATION START/END (PREVENTS GESTURE CONCURRENT MODIFICATION) */
  useEffect(() => {
    isUnmountingRef.current = false;

    // CRITICAL: Global flag to coordinate across components
    const handleDimensionsChange = ({ window }) => {
      if (isUnmountingRef.current || !handleImage) return;

      // Rotation detected - lock gestures immediately
      isDeviceRotating = true;
      setIsRotating(true);

      // Unlock after rotation animation completes (400ms covers most devices)
      if (rotationTimerRef.current) {
        clearTimeout(rotationTimerRef.current);
      }

      rotationTimerRef.current = setTimeout(() => {
        if (!isUnmountingRef.current) {
          isDeviceRotating = false;
          setIsRotating(false);
        }
        rotationTimerRef.current = null;
      }, ROTATION_DEBOUNCE_MS);
    };

    // Only listen when modal is visible
    if (handleImage) {
      const subscription = Dimensions.addEventListener?.('change', handleDimensionsChange);

      return () => {
        subscription?.remove?.();
        if (rotationTimerRef.current) {
          clearTimeout(rotationTimerRef.current);
          rotationTimerRef.current = null;
        }
      };
    }
  }, [handleImage]);

  /* -------------------------------------------- */
  /* FIX 2: PREVENT ZOOM DURING ROTATION */
  useEffect(() => {
    if (isRotating && zoomVisible) {
      // Force close zoom during rotation to prevent gesture conflicts
      setZoomVisible(false);
    }
  }, [isRotating]);

  /* -------------------------------------------- */
  /* FIX 3: PAGER SYNC WITH NULL SAFETY (NO ORIENTATION DEPENDENCY) */
  useEffect(() => {
    if (isUnmountingRef.current || isRotating || !handleImage || !pagerRef.current || typeof Index !== "number") return;

    const needsReset = pagerRef.current.currentPage !== Index;

    if (needsReset) {
      const id = requestAnimationFrame(() => {
        if (!isUnmountingRef.current && pagerRef.current && !isRotating) {
          pagerRef.current.setPageWithoutAnimation?.(Index);
        }
      });

      return () => cancelAnimationFrame(id);
    }
  }, [Index, handleImage, isRotating]); // <-- Added isRotating dependency

  /* -------------------------------------------- */
  /* FIX 4: USER NAME FETCH WITH CANCEL TOKEN */
  useEffect(() => {
    let isCancelled = false;

    getUserFromStorageAsync(Strings.TECH_NAME).then((name) => {
      if (!isCancelled) {
        setUserName(name ?? "");
      }
    });

    return () => {
      isCancelled = true;
    };
  }, []);

  /* -------------------------------------------- */
  /* FIX 5: ANDROID FIX WITHOUT ORIENTATION DEPENDENCY */
  useEffect(() => {
    if (Platform.OS === "android" && handleImage && !isRotating && pagerRef.current && typeof Index === "number") {
      if (Math.abs((pagerRef.current.currentPage ?? 0) - Index) > 0.5) {
        const timer = setTimeout(() => {
          if (!isUnmountingRef.current && pagerRef.current && !isRotating) {
            pagerRef.current.setPageWithoutAnimation?.(Index);
          }
        }, 150);

        return () => clearTimeout(timer);
      }
    }
  }, [handleImage, Index, isRotating]); // <-- Added isRotating dependency

  /* -------------------------------------------- */
  /* FIX 6: DB LOOKUP WITH UNMOUNT PROTECTION */
  const fetchReferenceData = useCallback(() => {
    if (!activeObject || isUnmountingRef.current) return;

    const respectedType = referenceTypeLabels[activeObject?.reference_type];
    const referenceId = Number(activeObject?.reference_id);
    if (!respectedType || !referenceId) return;

    const map = {
      "Work Order": {
        query: "SELECT * FROM work_order WHERE work_order_id = ?",
        parse: (r) => ({ name: r.name, obj: r })
      },
      "Work Order Step": {
        query: "SELECT attribute FROM work_order_workflow_step WHERE work_order_workflow_step_id = ?",
        parse: (r) => {
          const attr = JSON.parse(r.attribute || "[]")[0] || {};
          return { name: attr.step_name || "Unknown Step", obj: attr };
        }
      },
      Equipment: {
        query: "SELECT * FROM equipment WHERE equipment_id = ?",
        parse: (r) => ({ name: r.equipment_type, obj: r })
      }
    };

    const config = map[respectedType];
    if (!config) return;

    let isCancelled = false;

    db.transaction((tx) => {
      tx.executeSql(
        config.query,
        [referenceId],
        (_, results) => {
          if (isCancelled || isUnmountingRef.current) return;

          if (results.rows.length) {
            const parsed = config.parse(results.rows.item(0));
            setReferenceTypeName(parsed.name);
            setReferenceTypeObj(parsed.obj);
          }
        },
        (txObj, error) => {
          console.warn("DB error fetching reference ", error);
          return true;
        }
      );
    });

    return () => {
      isCancelled = true;
    };
  }, [activeObject]);

  useEffect(() => {
    return fetchReferenceData();
  }, [fetchReferenceData]);

  /* -------------------------------------------- */
  /* FIX 7: LANDSCAPE UI WITH ROTATION AWARENESS */
  useEffect(() => {
    if (isUnmountingRef.current || isRotating) return;

    if (landscapeTimerRef.current) {
      clearTimeout(landscapeTimerRef.current);
      landscapeTimerRef.current = null;
    }

    if (isLandscape) {
      setShowLandscapeUI(true);

      landscapeTimerRef.current = setTimeout(() => {
        if (!isUnmountingRef.current && !isRotating) {
          setShowLandscapeUI(false);
        }
        landscapeTimerRef.current = null;
      }, 3000);
    } else {
      setShowLandscapeUI(true);
    }

    return () => {
      if (landscapeTimerRef.current) {
        clearTimeout(landscapeTimerRef.current);
        landscapeTimerRef.current = null;
      }
    };
  }, [isLandscape, isRotating]); // <-- Added isRotating dependency

  /* -------------------------------------------- */
  /* FIX 8: CRITICAL UNMOUNT CLEANUP */
  useEffect(() => {
    return () => {
      isUnmountingRef.current = true;

      // Cleanup all timers
      [rotationTimerRef, landscapeTimerRef].forEach(ref => {
        if (ref.current) {
          clearTimeout(ref.current);
          ref.current = null;
        }
      });

      // Reset global rotation flag
      isDeviceRotating = false;
    };
  }, []);

  /* -------------------------------------------- */
  /* FOOTER COMPONENT (UNCHANGED) */
  const Footer = (
    <FooterSection
      activeObject={activeObject}
      userName={userName}
      formatedDate={(d) => d}
      referenceTypeName={referenceTypeName}
      referenceTypeObj={referenceTypeObj}
      navigation={navigation}
      onClose={ImageModal}
      screenName={screenName}
    />
  );

  /* -------------------------------------------- */
  /* EXIT WHEN CLOSED (UNCHANGED) */
  if (!handleImage) return null;

  const shouldPagerScroll = !zoomVisible && !isRotating; // <-- Disable scrolling during rotation
const showToast = useCallback((message) => {
    setToastMessage(message);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 2500);
  }, []);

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
 
  return (
    <Modal
      visible={handleImage}
      transparent
      supportedOrientations={["portrait", "landscape"]}
      animationType="fade"
      onRequestClose={ImageModal}
      hardwareAccelerated
    >
      <GestureHandlerRootView style={styles.container(isLandscape)}>
        {/* HEADER (UNCHANGED) */}
        <RenderModalHeaderFooter
          onBack={ImageModal}
          onClose={ImageModal}
          onDelete={() => HandleAttachmentDeleteModal(activeObject)}
          workOrderAttachments={workOrderAttachments.length}
          onDownload={attachmentDownload}
        />

        {/* INDEX DISPLAY - PORTRAIT (UNCHANGED) */}
        {!isLandscape && (
          <View style={styles.indexWrapper}>
            <Text style={styles.indexText}>
              {`${Index + 1} / ${workOrderAttachments.length}`}
            </Text>
          </View>
        )}


        <PagerView
          ref={pagerRef}
          style={{ flex: 1 }}
          initialPage={Index}
          onPageSelected={(e) => {
            if (isUnmountingRef.current || isRotating) return; // <-- Added rotation check
            const position = e.nativeEvent.position;
            if (position !== Index && !isUnmountingRef.current && !isRotating) {
              handleImageIndex(position);
            }
          }}
          scrollEnabled={shouldPagerScroll}
          nestedScrollEnabled={false}
          overScrollMode="never"
          collapsable={false}
        >




          {workOrderAttachments.map((item, i) => {
            const path = item.original_file_path;
            const uri = path.startsWith("http") ? path : "file://" + path;
            return (
              <View key={i.toString()} style={{ flex: 1 }}>
                {isImage(item.file_type) ? (
                  <TouchableOpacity activeOpacity={0.95}
                    onPress={() => {
                      if (!zoomVisible && !isUnmountingRef.current && !isRotating) { 
                        ImageModal()
                        navigation.navigate("FullScreenWithZoom", { uri }); }
                    }}
                    style={styles.zoomableContainer} disabled={zoomVisible || isRotating} > <Image source={{ uri }} style={styles.fullImage} resizeMode="contain" />
                  </TouchableOpacity>
                )
                  : isAudio(item.file_type) ? (
                    <View style={{ flex: 1 }}>
                      {/* Small Thumbnail */}

                      <VideoComponent
                        activeObject={item}
                        isActive={Index === i}
                      />
                    </View>

                  ) : (
          
                    <VideoComponent activeObject={item} isActive={Index === i} />
                    
                  )}
              </View>);
          })}
        </PagerView>

        {/* FOOTER - PORTRAIT (UNCHANGED) */}
        {!isLandscape && Footer}

        {/* FOOTER - LANDSCAPE (UNCHANGED) */}
        {isLandscape && !isRotating && showLandscapeUI && ( // <-- Added rotation check
          <View style={styles.overlayBottom}>
            {Footer}
          </View>
        )}



        {zoomVisible && (
          <FullScreenWithZoom
            uri={zoomUri}
            onClose={() => setZoomVisible(false)}
          />
        )}
      </GestureHandlerRootView>
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          deleteAttachment={deleteAttachment}
          TotalAttachmentsFilter={props.TotalAttachmentsFilter}
        />
      )}

      <Toast visible={toastVisible} message={toastMessage} />
    </Modal>
  );
});

const styles = StyleSheet.create({
  container: (isLandscape) => ({
    flex: 1,
    backgroundColor: Colors.white,
    marginTop: Platform.OS === "ios" ? isLandscape ? 8 : 30 : 0,
  }),

  fullImage: {
    width: "100%",
    height: "100%",
    resizeMode: "contain",
  },

  zoomableContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  indexWrapper: {
    alignItems: "center",
    padding: 10,
  },

  indexText: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: "#0008",
    color: "white",
    borderRadius: 6,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 14,
  },

  overlayBottom: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    zIndex: 10,
  },


  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    alignItems: "center",
    justifyContent: "center",
  },


  audioContentWrapper: {
    alignItems: "center",
    justifyContent: "center",
  },

  audioControlsContainer: {
    marginTop: 30,
    alignItems: "center",
  },

  /* ---------------- EQUALIZER ---------------- */
  audioContainer: {
    flex: 1,
    backgroundColor: "#000",
    justifyContent: "center",
    alignItems: "center",
  },

  centerControls: {
    position: "absolute", // overlays in center
    justifyContent: "center",
    alignItems: "center",
  },


});

export default WoListImageModal;