import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import {
  View,
  Text,
  Image,
  StyleSheet,
  Platform,
  Dimensions,
  Pressable,
  NativeModules,
  SafeAreaView
} from "react-native";

import PagerView from "react-native-pager-view";
import RNFS from "react-native-fs";
import FileViewer from 'react-native-file-viewer';

import { GestureHandlerRootView } from "react-native-gesture-handler";

import Colors from "../../../../utils/Colors";
import Strings from "../../../../utils/Strings";
import Toast from "../../../../utils/Toast";
import {theme} from '../../../../theme';
import { HandleModeChange } from "../../../../utils/OrientationChange";
import { PDFCOMVIEW, PICK_MEDIA, referenceTypeLabels, Varaitions } from "../../../../utils/constants";

import {
  getFileCategory,
  isAudio,
  isImage,
  isInAppPreviewFile,
  isPdf,
  isVideo,
  isViewableDocument,
} from "../../workorder/workOrderUtils/WorkOrderUtils";

import VideoComponent from "./VideoComponent";
import AttachmentDeleteModal from "./AttachmentDeleteModal";
import {
  FooterSection,
  RenderModalHeaderFooter
} from "./RenderModalHeaderFooter";

import db from "../../../../sqlDatabase/SqliteMainDb";
import { useNavigation } from "@react-navigation/native";
import { SubNavigation } from "../../../../navigation/SubNavigation";
import { fileTypeMapping, getFilePreviewErrorMessage, openDocumentAttachment, openFilePreview, resolveImageSource } from "../../../../components/molecules/AttachmentUtils";
import { useLoginDetailsStore } from "../../../../store/globalStore";
import { MathTruncStringHandler } from "../../../../components/MathTruncHandler";
import { wo_list_image_test_ids } from "../../../../utils/AutomationTestId";
import { normalizeMediaUri, sniffImageMime } from "../../../../utils/MediaUri";
import { SvgUri } from "react-native-svg";
import { isSvgUrl } from "../../../Parts/PartImage";
import { gateStepAction } from "../../../../screens/workflow/components/utils/CompletionUtils/wfCompleteEvaluation";

const ROTATION_DEBOUNCE_MS = 400;

// Pure utility — no component dependencies, stable across renders.
// normalizeMediaUri escapes literal spaces in the file name (iOS NSURL rejects
// them, so the Image silently never loads) and repairs stale iOS container paths.
const getValidUri = (path) => normalizeMediaUri(path);

// <Image> can't decode SVG. A local SVG (e.g. the company logo, saved as
// CompanyLogo.jpg) is read off disk and handed to SvgUri as a data URI, since
// SvgUri's fetch can't reliably read file:// URIs on Android. Returns null when
// the file isn't an SVG or can't be read.
const localSvgDataUri = async (fileUri) => {
  try {
    const base64 = await RNFS.readFile(decodeURIComponent(fileUri.replace(/^file:\/\//, "")), "base64");
    return sniffImageMime(base64) === "image/svg+xml" ? `data:image/svg+xml;base64,${base64}` : null;
  } catch {
    return null;
  }
};

// Defined outside so its type is stable across re-renders of WoListImageScreen
const AttachmentPage = memo(({ item, index, isRotating, navigation, openPdf, openFiles, isActive, isCurrentPage }) => {
  const uri = getValidUri(item?.original_file_path || item?.original_path_url);
  const declaredSvg = isSvgUrl(uri) || /svg/i.test(item?.file_type ?? "");
  const isImg = isImage(item?.file_type) || declaredSvg;
  const ispdf = isPdf(item?.file_type);
  const fileType = getFileCategory(item?.file_type);
  const [imageLoadError, setImageLoadError] = React.useState(null);
  // Source for SvgUri once the page is known to be an SVG — either declared
  // (file_type / .svg / data:image/svg+xml) or found by sniffing a local file
  // that <Image> failed to decode.
  const [svgSource, setSvgSource] = React.useState(null);
  // A PDF shows the same thumbnail as its attachment tile (the server-rendered
  // first page), or the static PDF icon when there is none or it fails to load.
  // Loaded only near the current page, like images, since PagerView mounts every page.
  const pdfThumbSource = ispdf ? resolveImageSource(item, PICK_MEDIA.PDF) : null;
  const [pdfThumbFailed, setPdfThumbFailed] = React.useState(false);
  const showPdfThumb = isActive && !!pdfThumbSource?.uri && !pdfThumbFailed;
  const pageKey = item?.id ?? index;

  useEffect(() => {
    setSvgSource(null);
    setImageLoadError(null);
    if (!uri || !declaredSvg) return undefined;
    if (!uri.startsWith("file://")) {
      setSvgSource(uri);
      return undefined;
    }
    let cancelled = false;
    localSvgDataUri(uri).then(dataUri => {
      if (cancelled) return;
      if (dataUri) setSvgSource(dataUri);
      else setImageLoadError("svg");
    });
    return () => { cancelled = true; };
  }, [uri, declaredSvg]);

  // Video/audio go to VideoComponent, which resolves its own source from FOUR
  // fields (original_file_path, file_path, original_path_url, path_url) and owns
  // the retry UI. This gate only looks at two of them, so a clip that is playable
  // via file_path/path_url alone was blocked here with an "Invalid Image path"
  // message that is both wrong for a video and offers no way to retry.
  const isPlayableMedia = isVideo(item?.file_type) || isAudio(item?.file_type);

  const handleImageError = React.useCallback(async (err) => {
    const errorStr = err?.nativeEvent?.error?.toString() || '';
    // A local file <Image> can't decode may be an SVG under another
    // extension — render it as SVG instead of reporting it as corrupted.
    if (uri?.startsWith("file://")) {
      const dataUri = await localSvgDataUri(uri);
      if (dataUri) {
        setSvgSource(dataUri);
        return;
      }
    }
    setImageLoadError(errorStr);
  }, [uri]);

  if (!uri && !isPlayableMedia) {
    const hasUnauthenticatedUrl = item?.original_file_path?.startsWith('https://') && !item?.original_file_path?.includes('?sv=');
    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 20 }}>
        <Text style={{ color: "red", textAlign: "center", fontSize: theme.fontSize.base }}>
          {hasUnauthenticatedUrl
            ? "File not downloaded.\nTurn on internet to view."
            : "Invalid Image path"}
        </Text>
      </View>
    );
  }

  const getErrorMessage = (error) => {
    const errorStr = error?.toString() || '';
    // Any HTTP client/server error status the native image loader surfaces
    // (400–599) — show the real code instead of always guessing "404".
    const statusMatch = errorStr.match(/\b([4-5]\d{2})\b/);
    const statusCode = statusMatch ? statusMatch[1] : null;

    if (statusCode === '404') {
      return `File no longer available (Error 404).\nIt may have been deleted.`;
    }
    if (statusCode === '403') {
      return `Access denied (Error 403).\nYou don't have permission to view this file.`;
    }
    if (statusCode === '401') {
      return `Authentication expired (Error 401).\nPlease log in again.`;
    }
    if (statusCode) {
      return `Failed to load image (Error ${statusCode}).\nPlease try again.`;
    }
    if (errorStr.includes('Network')) {
      return "Network error.\nPlease check your connection.";
    }
    return "Failed to load image.\nPlease try again.";
  };


  if (imageLoadError && isImg) {
    const isRemoteUrl = item?.original_file_path?.startsWith('https://');
    const isLocalPath = item?.original_file_path?.startsWith('/') || item?.original_file_path?.startsWith('file://');

    let errorMessage;
    if (isRemoteUrl) {
      errorMessage = getErrorMessage(imageLoadError);
    } else if (isLocalPath) {
      errorMessage = "Failed to load image.\nFile may be corrupted or deleted.";
    } else {
      errorMessage = "Invalid Image path";
    }

    return (
      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", padding: 20 }}>
        <Text style={{ color: "red", textAlign: "center", fontSize: theme.fontSize.base }}>
          {errorMessage}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {isImg ? (
        // Only mount the actual <Image> for the current page and its immediate
        // neighbours. PagerView eagerly mounts ALL pages, so without this gate iOS
        // fires a network fetch + full-res decode for every attachment at once
        // (e.g. 127 remote images), causing severe lag. Off-window pages render a
        // cheap placeholder and load their image once you swipe near them.
        isActive && svgSource ? (
          <View
            testID={wo_list_image_test_ids.wo_image_page_svg(pageKey)}
            accessible={true}
            accessibilityLabel={wo_list_image_test_ids.wo_image_page_svg(pageKey)}
            style={styles.zoomableContainer}
          >
            <SvgUri uri={svgSource} width="100%" height="100%" onError={() => setImageLoadError("svg")} />
          </View>
        ) : isActive && declaredSvg ? (
          <View style={{ flex: 1, backgroundColor: "#000" }} />
        ) : isActive ? (
          <Pressable
            testID={wo_list_image_test_ids.wo_image_page_image_press(pageKey)}
            accessible={true}
            accessibilityLabel={wo_list_image_test_ids.wo_image_page_image_press(pageKey)}
            onPress={() => { if (!isRotating) navigation.navigate("FullScreenWithZoom", { uri }); }}
            style={styles.zoomableContainer}
          >
            <Image source={{ uri }} style={styles.fullImage} resizeMode="contain" onError={handleImageError} />
          </Pressable>
        ) : (
          <View style={{ flex: 1, backgroundColor: "#000" }} />
        )
      ) : !isAudio(fileType) && !isVideo(fileType) && !ispdf ? (
        <Pressable
          testID={wo_list_image_test_ids.wo_image_page_file_press(pageKey)}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.wo_image_page_file_press(pageKey)}
          onPress={() => openFiles(item)}
          style={styles.zoomableContainer}>
          <Image
            source={fileTypeMapping[fileType] || fileTypeMapping.default}
            style={{ height: '40%', width: '40%' }}
            resizeMode="contain"
          />
          <View style={styles.centerText}>
            <Text style={styles.tapText}>Tap to open file</Text>
          </View>
        </Pressable>
      ) : isPdf(item?.file_type) ? (
        <Pressable
          testID={wo_list_image_test_ids.wo_image_page_pdf_press(pageKey)}
          accessible={true}
          accessibilityLabel={wo_list_image_test_ids.wo_image_page_pdf_press(pageKey)}
          onPress={() => openPdf(item)}
          style={styles.zoomableContainer}>
          {showPdfThumb ? (
            <Image
              source={pdfThumbSource}
              style={styles.pdfThumbnail}
              resizeMode="contain"
              onError={() => setPdfThumbFailed(true)}
            />
          ) : (
            <Image source={require('../../../../assets/Images/pdfimg.jpg')} resizeMode="contain" />
          )}
          <View style={styles.centerText}>
            <Text style={styles.tapText}>Tap to open file</Text>
          </View>
        </Pressable>
      ) : isActive ? (
        <VideoComponent activeObject={item} isActive={isCurrentPage} />
      ) : (
        <View style={{ flex: 1, backgroundColor: "#000" }} />
      )}
    </View>
  );
});

const AttachmentPager = memo(({
  pagerRef,
  initialPage,
  scrollEnabled,
  onPageSelected,
  attachments,
  isRotating,
  navigation,
  openPdf,
  openFiles,
  currentIndex,
}) => (
  <PagerView
    ref={pagerRef}
    style={styles.pager}
    initialPage={initialPage}
    scrollEnabled={scrollEnabled}
    onPageSelected={onPageSelected}
  >
    {attachments.map((item, index) => (
      <AttachmentPage
        key={item?.id || index}
        item={item}
        index={index}
        isRotating={isRotating}
        navigation={navigation}
        openPdf={openPdf}
        openFiles={openFiles}
        isActive={Math.abs(index - currentIndex) <= 1}
        isCurrentPage={index === currentIndex}
      />
    ))}
  </PagerView>
));

export const WoListImageScreen = memo((props) => {
  const navigation = useNavigation();

  const {
    activeObject,
    workOrderAttachments,
    Index,
    handleImageIndex,
    deleteAttachment,
    screenName,
    FromLibrary,
    specificStep,
    assignmentId,
    sono,
  } = props.route.params;
  const ImageModal = useCallback(() => navigation.goBack(), [navigation]);

  const orientation = HandleModeChange();
  const isLandscape = orientation === Varaitions.LANDSCAPE;

  const [attachments, setAttachments] = useState(workOrderAttachments);
  const [currentIndex, setCurrentIndex] = useState(Index);

  const activeAttachment = attachments[currentIndex];

  const userName = useLoginDetailsStore.getState()?.[Strings.TECH_NAME];
  const [refData, setRefData] = useState({ referenceTypeName: '', originalRefType: 0, originalRefId: 0, referenceTypeObj: {} });
  const { referenceTypeName, originalRefType, originalRefId, referenceTypeObj } = refData;
  const [isRotating, setIsRotating] = useState(false);

  const pagerRef = useRef(null);
  const currentIndexRef = useRef(currentIndex);
  currentIndexRef.current = currentIndex;
  const isUnmountingRef = useRef(false);
  const rotationTimerRef = useRef(null);

  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [toastAction, setToastAction] = useState(null);

  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState(null);

  const HandleAttachmentDeleteModal = useCallback(async (item) => {
    if (!specificStep) {
      setAttachmentItem(item);
      setDeleteModal(true);
      return;
    }
    await gateStepAction({
      specificStep,
      sono,
      assignmentId,
      onProceed: () => {
        setAttachmentItem(item);
        setDeleteModal(true);
      },
    });
  }, [specificStep, sono, assignmentId]);

  const AttachmentCloseModal = useCallback(() => {
    setDeleteModal(false);
  }, []);

  useEffect(() => {
    const newList = props?.route?.params?.workOrderAttachments;

    if (Array.isArray(newList)) {
      setAttachments(prev => {
        if (
          prev.length === newList.length &&
          prev.every((a, i) => a?.id === newList[i]?.id)
        ) {
          return prev; // same content — skip re-render
        }
        return [...newList];
      });

      if (currentIndex >= newList.length) {
        const newIndex = newList.length - 1;
        setCurrentIndex(newIndex);

        setTimeout(() => {
          pagerRef.current?.setPageWithoutAnimation?.(newIndex);
        }, 50);
      }
    }
  }, [props?.route?.params?.workOrderAttachments]);

  useEffect(() => {
    isUnmountingRef.current = false;

    const handleDimensionsChange = () => {
      if (isUnmountingRef.current) return;

      setIsRotating(true);

      if (rotationTimerRef.current)
        clearTimeout(rotationTimerRef.current);

      rotationTimerRef.current = setTimeout(() => {
        if (!isUnmountingRef.current) {
          setIsRotating(false);
        }
      }, ROTATION_DEBOUNCE_MS);
    };

    const subscription = Dimensions.addEventListener(
      "change",
      handleDimensionsChange
    );

    return () => {
      subscription?.remove?.();
      if (rotationTimerRef.current) clearTimeout(rotationTimerRef.current);
      isUnmountingRef.current = true;
    };
  }, []);

  /* Fix pager index sync */
  useEffect(() => {
    if (
      isUnmountingRef.current ||
      !pagerRef.current ||
      typeof Index !== "number"
    )
      return;

    const id = requestAnimationFrame(() => {
      pagerRef.current?.setPageWithoutAnimation?.(Index);
    });

    return () => cancelAnimationFrame(id);
  }, [Index]);

  const wasRotatingRef = useRef(false);
  useEffect(() => {
    if (isRotating) {
      wasRotatingRef.current = true;
      return;
    }
    if (!wasRotatingRef.current || isUnmountingRef.current || !pagerRef.current) return;

    const id = requestAnimationFrame(() => {
      wasRotatingRef.current = false;
      pagerRef.current?.setPageWithoutAnimation?.(currentIndexRef.current);
    });

    return () => cancelAnimationFrame(id);
  }, [isRotating]);

  const referenceQueries = useMemo(() => ({
    "Work Order": {
      sql: `SELECT w.*, c.name AS customer_name
            FROM work_order w
            LEFT JOIN customer c ON c.customer_id = w.customer_id
            WHERE w.work_order_id = ?`,
      parse: (r) => ({
        name: r.name,
        obj: { ...r, customer_name: r.customer_name }
      }),
    },
    "Work Order Step": {
      sql: `SELECT s.attribute, w.*, c.name AS customer_name
            FROM work_order_workflow_step s
            LEFT JOIN work_order w ON w.work_order_id = s.work_order_id
            LEFT JOIN customer c ON c.customer_id = w.customer_id
            WHERE s.work_order_workflow_step_id = ?`,
      parse: (r) => {
        const attr = JSON.parse(r.attribute || "[]")[0] || {};
        return {
          name: attr.step_name || "Unknown Step",
          obj: { ...attr, workOrder: { ...r, customer_name: r.customer_name } }
        };
      },
    },
    Equipment: {
      sql: `SELECT e.*, c.name AS customer_name, w.*, wow.work_order_workflow_id
            FROM equipment e
            LEFT JOIN customer c ON c.customer_id = e.customer_id
            LEFT JOIN work_order_equipment we ON we.equipment_id = e.equipment_id
            LEFT JOIN work_order w ON w.work_order_id = we.work_order_id
            LEFT JOIN work_order_workflow wow ON wow.equipment_id = e.equipment_id
            WHERE e.equipment_id = ?
            ORDER BY we.created_date DESC
            LIMIT 1`,
      parse: (r) => {
        const workOrder = r.work_order_id ? {
          work_order_id: r.work_order_id,
          name: r.name,
          status: r.status,
          interface_number: r.interface_number,
          customer_id: r.customer_id,
          customer_name: r.customer_name,
          work_order_date: r.work_order_date,
          work_order_workflow_id: r.work_order_workflow_id,
        } : null;

        return {
          name: r.equipment_type,
          obj: { ...r, customer_name: r.customer_name, workOrder }
        };
      },
    },
    Customer: {
      sql: `SELECT c.*, w.work_order_id, w.name AS wo_name, w.status AS wo_status,
                  w.interface_number AS wo_interface_number, w.work_order_date,
                  w.master_data
            FROM customer c
            LEFT JOIN work_order w ON w.customer_id = c.customer_id
            WHERE c.customer_id = ?
            ORDER BY w.created_date DESC
            LIMIT 1`,
      parse: (r) => {
        const workOrder = r.work_order_id ? {
          work_order_id: r.work_order_id,
          name: r.wo_name,
          status: r.wo_status,
          interface_number: r.wo_interface_number,
          work_order_date: r.work_order_date,
          master_data: r.master_data,
        } : null;

        return {
          name: r.name,
          obj: { ...r, workOrder }
        };
      },
    },
    'Work Flow Step': {
      sql: `SELECT ws.step_name, ws.step_type, ws.workflow_id, wf.workflow_name
            FROM workflow_step ws
            LEFT JOIN work_Flows wf ON wf.workflow_id = ws.workflow_id
            WHERE ws.workflow_step_id = ?`,
      parse: (r) => ({
        name: r.step_name || 'Step Instruction',
        obj: { ...r },
      }),
    },
  }), []);

  const fetchReferenceDataFromDb = useCallback((reference_id, reference_type) => {
    const type = referenceTypeLabels[reference_type];
    const id = MathTruncStringHandler(reference_id);

    if (!type || !id) return;

    const conf = referenceQueries[type];
    if (!conf) return;

    db.transaction((tx) =>
      tx.executeSql(
        conf.sql,
        [id],
        (_, refRs) => {
          if (!refRs.rows.length) return;
          const parsed = conf.parse(refRs.rows.item(0));
          const refId = type === 'Work Order Step' || type === 'Equipment'
            ? (reference_id || parsed.obj?.interface_number || parsed.obj?.workOrder?.interface_number)
            : (parsed.obj?.interface_number || parsed.obj?.workOrder?.interface_number || reference_id);
          setRefData({
            referenceTypeName: parsed.name,
            originalRefType: reference_type,
            originalRefId: refId,
            referenceTypeObj: { ...parsed?.obj, assignmentId: props?.route?.params?.assignId },
          });
        },
        () => true
      )
    );
  }, [referenceQueries, props?.route?.params?.assignId]);

  /* ✅ PRIORITY 1: Use API data immediately, DB as fallback */
  const fetchReferenceData = useCallback(() => {
    if (!activeAttachment) return;

    // ✅ STEP 1: Try API/store data first (no DB wait needed)
    // Prefer home_reference_type/home_reference_id — the attachment's true home —
    // over reference_type/reference_id, which reflects only the link the current
    // screen matched it through (e.g. a customer screen showing an attachment
    // that actually belongs to equipment, linked to the customer separately).
    const displayRefType = activeAttachment?.home_reference_type ?? activeAttachment?.reference_type;
    const displayRefId = activeAttachment?.home_reference_id ?? activeAttachment?.reference_id;
    if (displayRefType && displayRefId) {
      fetchReferenceDataFromDb(displayRefId, displayRefType);
      return;
    }

    // STEP 2: Fallback to DB query (for legacy/unsynced attachments)
    const attachmentId = activeAttachment?.id || activeAttachment?.attachment_id;
    if (!attachmentId) return;

    db.transaction((tx) =>
      tx.executeSql(
        "SELECT reference_id, reference_type FROM attachment WHERE id = ?",
        [attachmentId],
        (_, rs) => {
          if (rs.rows.length === 0) return;
          const row = rs.rows.item(0);
          if (!row.reference_id || !row.reference_type) return;
          fetchReferenceDataFromDb(row.reference_id, row.reference_type);
        },
        () => true
      )
    );
  }, [activeAttachment, fetchReferenceDataFromDb]);

  useEffect(fetchReferenceData, [fetchReferenceData]);

  const showToast = useCallback((msg, onPress = null) => {
    setToastMessage(msg);
    setToastAction(() => onPress);
    setToastVisible(true);
    setTimeout(() => setToastVisible(false), 4000);
  }, []);

  const attachmentDownload = useCallback(async () => {
    try {
      const path = activeObject?.original_file_path || activeObject?.original_path_url;
      if (!path) return showToast("No file to download");

      const uri = getValidUri(path);
      if (!uri) return showToast("Invalid file path");

      const ext = uri.split("?")[0].split(".").pop();
      const name = activeAttachment.attachment_name || `file_${Date.now()}.${ext}`;

      const basePath =
        Platform.OS === "android"
          ? `${RNFS.ExternalStorageDirectoryPath}/Download`
          : RNFS.DocumentDirectoryPath;

      await RNFS.mkdir(basePath).catch(() => {});
      let finalPath = `${basePath}/${name}`;
      let n = 1;

      while (await RNFS.exists(finalPath)) {
        finalPath = `${basePath}/${name.replace(/\.[^/.]+$/, "")}(${n}).${ext}`;
        n++;
      }

      if (uri.startsWith("http")) {
        await RNFS.downloadFile({ fromUrl: uri, toFile: finalPath }).promise;
      } else {
        // RNFS takes a plain filesystem path — not the scheme-prefixed, escaped URI
        const fileData = await RNFS.readFile(
          decodeURIComponent(uri.replace(/^file:\/\//, "")),
          "base64",
        );
        await RNFS.writeFile(finalPath, fileData, "base64");
      }

      if (Platform.OS === "android") {
        NativeModules.MediaScannerConnection?.scanFile(finalPath);
      }
      showToast(`File saved to:\n${finalPath}`, () => {
        FileViewer.open(finalPath).catch(() => {});
      });
    } catch (err) {
      showToast(err?.message || "Error saving file");
    }
  }, [activeAttachment]);

  const openPdf = useCallback((item) => {
    SubNavigation({
      to: PDFCOMVIEW,
      navigation,
      params: {
        fileName: item?.attachment_name,
        filePath: Object.hasOwn(item, 'original_file_path') ? item?.original_file_path : item?.original_path_url,
        workorder: item?.workorder_id,
        action: 'view',
      },
    });
  }, [navigation]);

  const openFiles = useCallback((item) => {
    // .eml/.msg/.txt/.rtf have no reliable native viewer — preview these in-app instead.
    if (isInAppPreviewFile(item?.file_type, item?.attachment_name ?? item?.file_name ?? item?.filename)) {
      openFilePreview(navigation, item, (reason) => showToast(getFilePreviewErrorMessage(reason)));
      return;
    }
    // file_type comes back empty/unrecognized for extensions Android has no mime
    // mapping for (e.g. .bat) — FileViewer.open() then hands off to a generic intent
    // (often the browser) that "succeeds" without actually showing anything, so we
    // can't rely on its rejection to catch this. Gate on a known-openable type instead.
    if (!isViewableDocument(item?.file_type)) {
      showToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
      return;
    }
    openDocumentAttachment(item, (reason) => showToast(getFilePreviewErrorMessage(reason)));
  }, [showToast, navigation]);

  const shouldPagerScroll = !isRotating;

  const currentAttachment = attachments[currentIndex];
  const fileName =
    currentAttachment?.attachment_name ??
    currentAttachment?.file_name ??
    currentAttachment?.filename ??
    Strings.IMAGEGALLERY;

  const onPageSelected = useCallback((e) => {
    if (isRotating) return;
    const pos = e.nativeEvent.position;
    if (pos !== currentIndexRef.current) {
      setCurrentIndex(pos);
      handleImageIndex?.(pos);
    }
  }, [isRotating, handleImageIndex]);

  const Footer = useMemo(() => (
    <FooterSection
      activeObject={activeAttachment}
      userName={userName}
      formatedDate={(d) => d}
      referenceTypeName={referenceTypeName}
      referenceTypeObj={referenceTypeObj}
      navigation={navigation}
      onClose={() => navigation.goBack()}
      screenName={screenName}
      originalRefType={originalRefType}
      originalRefId={originalRefId}
      props={props}
    />
  ), [activeAttachment, userName, referenceTypeName, referenceTypeObj, originalRefType, originalRefId]);

  const handleDeleteAttachment = useCallback((name) => {
    setAttachments(prev => {
      const updated = prev.filter(
        i => i?.attachment_name !== name && i?.filename !== name
      );

      if (!updated.length) {
        navigation.goBack();
        return updated;
      }

      const deletedItem = prev[currentIndex];
      // For videos the parent callback doesn't re-navigate, so handle prev/next here
      let nextIndex = currentIndex;
      if (isVideo(deletedItem?.file_type)) {
        nextIndex = currentIndex > 0 ? currentIndex - 1 : 0;
      }
      if (nextIndex >= updated.length) nextIndex = updated.length - 1;

      requestAnimationFrame(() => {
        pagerRef.current?.setPageWithoutAnimation(nextIndex);
        setCurrentIndex(nextIndex);
      });

      return updated;
    });

    deleteAttachment(name);
  }, [currentIndex, navigation, deleteAttachment]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: Colors.white }}>
      <GestureHandlerRootView style={styles.pageContainer(isLandscape)}>
        <RenderModalHeaderFooter
          onBack={ImageModal}
          onClose={ImageModal}
          onDelete={() => HandleAttachmentDeleteModal(attachments[currentIndex])}
          workOrderAttachments={attachments?.length}
          onDownload={isVideo(currentAttachment?.file_type) ? undefined : attachmentDownload}
          screenName={screenName}
          fileName={fileName}
        />

        <View style={styles.indexWrapper}>
          <Text style={styles.indexText}>
            {`${currentIndex + 1} / ${attachments?.length}`}
          </Text>
        </View>

        <AttachmentPager
          pagerRef={pagerRef}
          initialPage={Index}
          scrollEnabled={shouldPagerScroll}
          onPageSelected={onPageSelected}
          attachments={attachments}
          isRotating={isRotating}
          navigation={navigation}
          openPdf={openPdf}
          openFiles={openFiles}
          currentIndex={currentIndex}
        />

        {Footer}
        {/* DELETE MODAL */}
        {deleteModal && (
          <AttachmentDeleteModal
            AttachmentCloseModal={AttachmentCloseModal}
            deleteModal={deleteModal}
            attachmentItem={attachmentItem}
             deleteAttachment={handleDeleteAttachment}
            TotalAttachmentsFilter={props.route.params.TotalAttachmentsFilter}
            FromLibrary={FromLibrary}
          />
        )}

        {/* TOAST */}
        <Toast visible={toastVisible} message={toastMessage} onPress={toastAction} />
      </GestureHandlerRootView>
    </SafeAreaView>
  );
});

const styles = StyleSheet.create({
  pageContainer: (isLandscape) => ({
    flex: 1,
    backgroundColor: Colors.white,
    marginTop: Platform.OS === "ios" ? (isLandscape ? 8 : 10) : 0
  }),

  pager: {
    flex: 1,
  },

  fullImage: {
    width: "100%",
    height: "100%"
  },

  pdfThumbnail: {
    width: "80%",
    height: "80%"
  },

  zoomableContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center"
  },

  indexWrapper: {
    alignItems: "center",
    padding: 10
  },

  indexText: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: "#0008",
    color: "white",
    borderRadius: 6,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm
  },

  overlayBottom: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    zIndex: 10
  },
  centerText: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: "center",
    alignItems: "center",
  },

  // Centred by centerText; the old fixed translate offsets assumed the 1x
  // label size and pushed a larger label off-centre.
  tapText: {
    color: "#fff",
    fontSize: theme.fontSize.base,
    fontWeight: "600",
    backgroundColor: "rgba(0,0,0,0.5)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
});

export default WoListImageScreen;