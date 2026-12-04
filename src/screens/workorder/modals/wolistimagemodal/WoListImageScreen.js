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
  SafeAreaView,
  ActivityIndicator,
  Alert,
} from "react-native";

import PagerView from "react-native-pager-view";
import RNFS from "react-native-fs";
import FileViewer from 'react-native-file-viewer';
import FastImage from '@d11/react-native-fast-image';

import { GestureHandlerRootView } from "react-native-gesture-handler";

import Colors from "../../../../utils/Colors";
import Strings from "../../../../utils/Strings";
import Toast from "../../../../utils/Toast";
import {theme, useThemeColors} from '../../../../theme';
import { HandleModeChange } from "../../../../utils/OrientationChange";
import { PDFCOMVIEW, PICK_MEDIA, referenceTypeLabels, Varaitions, notesTagsTypes } from "../../../../utils/constants";

import {
  getFileCategory,
  isAudio,
  isImage,
  isInAppPreviewFile,
  isPdf,
  isVideo,
  isViewableDocument,
} from "../../workorder/workOrderUtils/WorkOrderUtils";
import { renameText } from "../../../../Hooks/usePageNames";

import VideoComponent from "./VideoComponent";
import AttachmentDeleteModal from "./AttachmentDeleteModal";
import AttachmentRenameModal from "./AttachmentRenameModal";
import {
  FooterSection,
  RenderModalHeaderFooter
} from "./RenderModalHeaderFooter";

import db from "../../../../sqlDatabase/SqliteMainDb";
import { useNavigation } from "@react-navigation/native";
import { SubNavigation } from "../../../../navigation/SubNavigation";
import { fileTypeMapping, buildCacheBustedUri, getFilePreviewErrorMessage, normalizeId, openDocumentAttachment, openFilePreview, resolveImageSource } from "../../../../components/molecules/AttachmentUtils";
import { EventRegister } from 'react-native-event-listeners';
import { useLoginDetailsStore } from "../../../../store/globalStore";
import { MathTruncStringHandler } from "../../../../components/MathTruncHandler";
import { openPhotoEditor as openNativeEditor } from "../../../../utils/PhotoEditor";
import { updateAttachmentImage, renameAttachment } from "../../../../services/AttachmentServices";
import { wo_list_image_test_ids } from "../../../../utils/AutomationTestId";
import { normalizeMediaUri, sniffImageMime } from "../../../../utils/MediaUri";
import { SvgUri } from "react-native-svg";
import { isSvgUrl } from "../../../Parts/PartImage";
import { gateStepAction } from "../../../../screens/workflow/components/utils/CompletionUtils/wfCompleteEvaluation";

const ROTATION_DEBOUNCE_MS = 400;

// Pure utility — no component dependencies, stable across renders.
// normalizeMediaUri escapes literal spaces in the file name (iOS NSURL rejects
// them, so the Image silently never loads) and repairs stale iOS container paths.
// Its output is a display/URI-safe string — RNFS calls need the raw filesystem
// path back (see toRnfsPath below), since RNFS does not URL-decode %20 itself.
const getValidUri = (path) => normalizeMediaUri(path);

// RNFS file APIs (readFile/exists/downloadFile's local side) want a literal
// filesystem path, not a URI-encoded one — passing a `%20` straight through
// makes RNFS look for a file literally named with "%20" in it, which never
// exists. Undo just the encoding getValidUri added, keep everything else
// (container rehoming, the file:// scheme) intact.
const toRnfsPath = (uri) => {
  if (!uri) return uri;
  try {
    return decodeURIComponent(uri);
  } catch (_) {
    return uri;
  }
};

const getHighestQualityUri = (item) => {
  if (item?.marked_file_path) return getValidUri(item.marked_file_path);
  if (item?.edited_file_path) return getValidUri(item.edited_file_path);
  const originalPath = item?.original_file_path || item?.original_path_url;
  return getValidUri(originalPath);
};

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
  const uri = getHighestQualityUri(item);
  const declaredSvg = isSvgUrl(uri) || /svg/i.test(item?.file_type ?? "");
  const isImg = isImage(item?.file_type) || declaredSvg;
  const ispdf = isPdf(item?.file_type);
  const fileType = getFileCategory(item?.file_type);
  const [imageLoadError, setImageLoadError] = React.useState(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const [retryKey, setRetryKey] = React.useState(0);
  const localRetryCountRef = React.useRef(0);
  const mountedRef = React.useRef(true);
  useEffect(() => () => { mountedRef.current = false; }, []);
  useEffect(() => {
    localRetryCountRef.current = 0;
    setImageLoadError(null);
  }, [uri, item?.editTime]);
  // item.editTime isn't a real DB column — it's only set on the in-memory object
  // right after an edit, so it's lost the moment a screen re-fetches this
  // attachment fresh from the database (e.g. navigating away and back). The
  // file's own on-disk mtime is the only cache-busting signal that survives
  // that, since it's read straight from the file itself every time — see the
  // effect below.
  const [localMtime, setLocalMtime] = React.useState(null);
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
  // Normalized so the id doesn't flip between "114984.0" / index and "114984"
  // once an edit merges the server record in (Appium testIDs must stay stable).
  const pageKey = normalizeId(item?.id ?? item?.attachment_id) ?? index;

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
        setIsLoading(false);
        setSvgSource(dataUri);
        return;
      }
    }
    const isLocalUri = !!uri && (uri.startsWith("file://") || uri.startsWith("/"));
    if (isLocalUri && localRetryCountRef.current < 1) {
      localRetryCountRef.current += 1;
      setIsLoading(true);
      const cleanPath = toRnfsPath(uri.startsWith("file://") ? uri.slice(7) : uri);
      for (let i = 0; i < 15 && mountedRef.current; i++) {
        if (await RNFS.exists(cleanPath).catch(() => false)) break;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      if (!mountedRef.current) return;
      setRetryKey(k => k + 1);
      return;
    }
    if (!mountedRef.current) return;
    setImageLoadError(errorStr);
    setIsLoading(false);
  }, [uri]);

  const isUriRemote = !!uri && uri.startsWith('http');

  // Read the real mtime for a local file so the cache key is accurate regardless
  // of how this screen got its data. Falls back to editTime/created_date only for
  // the brief moment before this resolves.
  // Editing in place never changes `uri` itself (same ninepack path/filename by
  // design — see feedback_ninepack_filename_stability), so on a screen instance
  // that stays mounted across the edit (no navigation away/back, no app restart)
  // an effect keyed on `uri` alone would never re-fire and localMtime would stay
  // frozen at its pre-edit value forever. item.editTime changes on every edit
  // even though uri doesn't, so include it here to force a re-stat.
  React.useEffect(() => {
    if (!uri || isUriRemote) { setLocalMtime(null); return; }
    let cancelled = false;
    const cleanPath = toRnfsPath(uri.startsWith('file://') ? uri.slice(7) : uri);
    RNFS.stat(cleanPath).then(stat => {
      if (cancelled) return;
      const mtime = stat?.mtime instanceof Date ? stat.mtime.getTime() : stat?.mtime;
      setLocalMtime(mtime ?? null);
    }).catch(() => {
      if (!cancelled) setLocalMtime(null);
    });
    return () => { cancelled = true; };
  }, [uri, isUriRemote, item?.editTime]);

  // Stable cache-bust key: for a remote URL this only changes when the item is
  // edited; for a local file the real mtime takes priority once known.
  const cacheKey = (!isUriRemote && localMtime != null)
    ? localMtime
    : (item?.editTime || item?.created_date || item?.id || item?.attachment_id || '0');
  // buildCacheBustedUri pre-encodes literal spaces (so iOS/NSURLSession doesn't
  // double-encode SAS signatures → 403) and only appends the `?t=` cache-buster
  // to remote URIs — a `?query` on a file:// path makes iOS treat it as part of
  // the filename, so the local "original" rendered blank on iOS.
  const imageUri = buildCacheBustedUri(uri, cacheKey);
  const isRemote = !!imageUri && imageUri.startsWith('http');

  React.useEffect(() => {
    if (isActive && isImg && imageUri) {
      setIsLoading(true);
      // FastImage keeps its own native cache (SDWebImage/Glide) that's much faster
      // to fill and read than the core Image component's, so remote SAS URLs are
      // preloaded (and later rendered) through it instead — that's the difference
      // between a fresh photo taking seconds to display the first time and
      // showing up quickly. Local file:// paths already render fast via the plain
      // Image component below, so they still use Image.prefetch.
      if (isRemote) {
        FastImage.preload([{ uri: imageUri }]);
        setIsLoading(false);
      } else {
        Image.prefetch(imageUri).then(
          () => setIsLoading(false),
          () => setIsLoading(false),
        );
      }
    }
  }, [isActive, imageUri, isImg, isRemote]);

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
            onPress={() => { if (!isRotating) navigation.navigate("FullScreenWithZoom", { uri: imageUri }); }}
            style={styles.zoomableContainer}
          >
            {isRemote ? (
              <FastImage
                source={{
                  uri: imageUri,
                  priority: FastImage.priority.high,
                  cache: FastImage.cacheControl.immutable,
                }}
                style={styles.fullImage}
                resizeMode={FastImage.resizeMode.contain}
                onLoad={() => setIsLoading(false)}
                onError={handleImageError}
              />
            ) : (
              <Image
                key={`${imageUri}:${retryKey}`}
                source={{ uri: imageUri }}
                style={styles.fullImage}
                resizeMode="contain"
                progressiveRenderingEnabled={false} // Load full image at once
                onLoad={() => setIsLoading(false)}
                onError={handleImageError}
              />
            )}
            {isLoading && (
              <View style={{ position: 'absolute', ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.blue7} />
              </View>
            )}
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
  onPageScrollStateChanged,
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
    onPageScrollStateChanged={onPageScrollStateChanged}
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
  const themeColors = useThemeColors();

  const {
    workOrderAttachments,
    Index,
    handleImageIndex,
    deleteAttachment,
    updateAttachment,
    screenName,
    FromLibrary,
    isStepOriginView,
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

  useEffect(() => {
    const syncedFields = ['file_name', 'attachment_name', 'filename', 'file_path', 'path_url', 'original_file_path', 'original_path_url', 'thumbnail_url', 'editTime'];
    const listener = EventRegister.addEventListener('EventListener for Library add', record => {
      const recordId = normalizeId(record?.id ?? record?.attachment_id);
      if (recordId == null) return;
      setAttachments(prev => {
        const index = prev.findIndex(att => normalizeId(att?.id ?? att?.attachment_id) === recordId);
        if (index < 0) return prev;
        const current = prev[index];
        const patch = {};
        syncedFields.forEach(field => {
          if (record[field] != null && record[field] !== current[field]) patch[field] = record[field];
        });
        if (Object.keys(patch).length === 0) return prev;
        const updated = [...prev];
        updated[index] = { ...current, ...patch };
        requestAnimationFrame(() => {
          pagerRef.current?.setPageWithoutAnimation?.(currentIndexRef.current);
        });
        return updated;
      });
    });
    return () => EventRegister.removeEventListener(listener);
  }, []);
  const isUnmountingRef = useRef(false);
  const rotationTimerRef = useRef(null);
  // Replacing an item in `attachments` (rename/edit) gives PagerView's children a
  // new object reference. Android's native ViewPager can react by recomputing its
  // position on its OWN later layout pass — observed anywhere from ~50ms to
  // several seconds afterward — and firing a spurious onPageSelected for a
  // neighboring page with no user swipe involved. A time-based suppression window
  // can't cover an unpredictable delay, so instead onPageSelected only trusts a
  // position change that was actually preceded by a user drag (tracked via
  // onPageScrollStateChanged below); anything else is a native artifact and gets
  // corrected back rather than applied.
  const hasUserDraggedRef = useRef(false);

  const [toastMessage, setToastMessage] = useState("");
  const [toastVisible, setToastVisible] = useState(false);
  const [toastAction, setToastAction] = useState(null);

  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [renameModal, setRenameModal] = useState(false);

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
        currentIndexRef.current = newIndex;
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

  /* Fix pager index sync — keyed on the whole params object, not just Index.
     React Navigation can reuse this screen's existing route instance instead of
     mounting a fresh one (e.g. re-opening it while it's still in the stack), and
     merges the new params in. If the requested Index has the same value as
     before (e.g. re-opening photo 1 at Index 0 after having swiped away to
     photo 2 within the same instance), an effect keyed only on Index never
     re-fires and currentIndex is left pointing at whatever was last swiped to. */
  useEffect(() => {
    if (isUnmountingRef.current || typeof Index !== "number")
      return;

    const lastIndex = Math.max((workOrderAttachments?.length ?? 1) - 1, 0);
    const target = Math.min(Math.max(Index, 0), lastIndex);
    currentIndexRef.current = target;
    setCurrentIndex(target);

    const id = requestAnimationFrame(() => {
      pagerRef.current?.setPageWithoutAnimation?.(target);
    });

    return () => cancelAnimationFrame(id);
  }, [props.route.params]);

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

    // STEP 1: Try API/store data first (no DB wait needed)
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

    // STEP 2: Fallback to DB query (for legacy/unsynced attachments) — resolved strictly
    // via attachment_link; the attachment row's own reference fields are never the
    // source of truth for display. Normalise the id — synced ids can arrive as floats
    // like "43829.0".
    const attachmentId = MathTruncStringHandler(activeAttachment?.id || activeAttachment?.attachment_id);
    if (!attachmentId) return;

    db.transaction((tx) =>
      tx.executeSql(
        `SELECT
           al.reference_id   AS reference_id,
           al.reference_type AS reference_type
         FROM attachment a
         LEFT JOIN attachment_link al
           ON REPLACE(CAST(a.id AS TEXT), '.0', '')
            = REPLACE(CAST(al.attachment_id AS TEXT), '.0', '')
         WHERE a.id = ?
         LIMIT 1`,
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

  const handleSaveRename = useCallback(async (newName) => {
    const current = attachments[currentIndexRef.current];
    const currentId = String(current?.id ?? current?.attachment_id ?? '');
    const refId     = String(current?.reference_id ?? originalRefId ?? '');
    const refType   = current?.reference_type ?? originalRefType;

    // Work order attachments and work order step attachments share the same
    // physical local cache path (keyed by file name — see LocalDeviceStorage.js),
    // so a name that's unique within one reference but collides with an
    // attachment on a different step/the work order itself still overwrites the
    // wrong file on disk. Scope the duplicate check to the whole work order
    // (via work_order_id) instead of just this attachment's own reference.
    const isWoScoped = [notesTagsTypes.work_order, notesTagsTypes.work_order_step].includes(Number(refType));
    const workOrderId = current?.work_order_id
      ?? referenceTypeObj?.work_order_id
      ?? referenceTypeObj?.workOrder?.work_order_id;

    // Compare base names only (extension stripped, case-insensitive) — an edited
    // image can come back as .jpg/.jpeg/.png depending on the editor/compressor, so
    // "one.jpg" vs "one.png" are the same logical name to a user and must collide
    // too, not just an exact full-filename match.
    const stripExt = (name = '') => {
      const lastDot = name.lastIndexOf('.');
      return (lastDot <= 0 ? name : name.slice(0, lastDot)).toLowerCase();
    };
    const newBaseName = stripExt(newName);

    // Scoped strictly via attachment_link, never the attachment row's own
    // reference_type/work_order_id — a step-level attachment also carries a
    // secondary work_order-typed link row (see insertAttachmentLinksfirsttime's
    // fan-out), so filtering attachment_link by (work_order_id, work_order) alone
    // already covers both the WO-level and step-level attachments.
    const nameExists = await new Promise(resolve => {
      db.transaction(tx =>
        tx.executeSql(
          `SELECT DISTINCT a.file_name FROM attachment a
           INNER JOIN attachment_link al
             ON (CAST(a.id AS INTEGER) = al.attachment_id OR CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT))
           WHERE al.reference_id = ? AND al.reference_type = ?
             AND CAST(a.id AS TEXT) != ?`,
          isWoScoped && workOrderId
            ? [Number(workOrderId), notesTagsTypes.work_order, currentId]
            : [Number(refId), refType, currentId],
          (_, rs) => {
            let found = false;
            for (let i = 0; i < rs.rows.length; i++) {
              if (stripExt(rs.rows.item(i)?.file_name) === newBaseName) {
                found = true;
                break;
              }
            }
            resolve(found);
          },
          () => { resolve(false); return true; },
        )
      );
    });

    if (nameExists) {
      Alert.alert('Name already exists', `"${newName}" ${renameText('is already used by another attachment in this work order. Please choose a different name.')}`);
      return;
    }

    try {
      const updatedRecord = await renameAttachment(current, newName);
      setAttachments(prev => {
        const updated = [...prev];
        updated[currentIndexRef.current] = { ...updated[currentIndexRef.current], ...updatedRecord };
        return updated;
      });

      // Same PagerView quirk as the edit/delete flows (see the comment at the
      // hasUserDraggedRef declaration above): replacing this page's entry in
      // `attachments` gives it a new object reference, and Android's native
      // ViewPager can react by recomputing its position on its own later
      // layout pass — firing a spurious onPageSelected for a neighboring page
      // with no swipe involved. The onPageSelected guard corrects that
      // reactively, but only once it fires, which the comment notes can take
      // anywhere from ~50ms to several seconds — in the meantime the wrong
      // image is visibly on screen ("closes and another image opens"). Assert
      // the intended page proactively instead of waiting on the guard.
      requestAnimationFrame(() => {
        pagerRef.current?.setPageWithoutAnimation?.(currentIndexRef.current);
      });

      updateAttachment?.(current?.id ?? current?.attachment_id, { attachment_name: newName, file_name: newName });
      setRenameModal(false);
      showToast('File renamed successfully');
    } catch (err) {
      Alert.alert('Rename failed', err?.message || 'Please try again.');
    }
  }, [attachments, updateAttachment, showToast, originalRefId, originalRefType, referenceTypeObj]);

  const attachmentDownload = useCallback(async () => {
    try {
      const path = activeAttachment?.original_file_path || activeAttachment?.original_path_url;
      if (!path) return showToast("No file to download");

      const uri = getValidUri(path);
      if (!uri) return showToast("Invalid file path");

      // Extension from the URL's last path segment (before any query string) —
      // a web-added image can have a query string with dots in it
      // (e.g. "?v=1.2") which .pop()-ing the whole URL would pick up instead of
      // the real extension, and a URL with no extension at all leaves this
      // empty. Guard both: fall back to "jpg" unless it's a short a-z/0-9 token.
      const rawExt = uri.split("?")[0].split("/").pop().split(".").pop();
      const ext = /^[a-zA-Z0-9]{1,5}$/.test(rawExt) ? rawExt.toLowerCase() : "jpg";

      // attachment_name for a web-added image can be the raw web title/URL
      // segment, which may contain characters the filesystem/MediaStore reject
      // (":","?","*","/","\\","<",">","|", etc.) — writing that straight to
      // disk produces a path Android's own MediaScannerConnection/gallery app
      // can't resolve later ("Invalid URI: The format of the URI could not be
      // determined" when the user tries to rename it from the OS file/gallery
      // app). Strip those out before it ever becomes part of a file path.
      const sanitizeFileName = (raw = "") =>
        raw.replace(/[\\/:*?"<>|\x00-\x1F]/g, "").trim();

      const rawName = activeAttachment.attachment_name || `file_${Date.now()}.${ext}`;
      const sanitizedName = sanitizeFileName(rawName);
      // Sanitizing could have stripped the whole name (e.g. it was just "???"),
      // or removed the extension along with illegal trailing characters —
      // fall back to a generated name rather than writing to an empty path.
      const name = sanitizedName || `file_${Date.now()}.${ext}`;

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
  }, [activeAttachment, showToast]);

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
    const pos = e.nativeEvent.position;
    if (isRotating) return;
    if (pos === currentIndexRef.current) return;
    if (hasUserDraggedRef.current) {
      // A real swipe — consume the flag and accept the new page.
      hasUserDraggedRef.current = false;
      setCurrentIndex(pos);
      handleImageIndex?.(pos);
    } else {
      // No drag preceded this — a native layout artifact (e.g. from a
      // rename/edit replacing a page's content). Snap back to the page we
      // actually intended to be on instead of silently drifting.
      pagerRef.current?.setPageWithoutAnimation?.(currentIndexRef.current);
    }
  }, [isRotating, handleImageIndex]);

  const onPageScrollStateChanged = useCallback((e) => {
    if (e.nativeEvent.pageScrollState === 'dragging') {
      hasUserDraggedRef.current = true;
    }
  }, []);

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

  const handleEditImage = useCallback(async () => {
    const attachment = attachments[currentIndexRef.current];
    if (!attachment || !isImage(attachment?.file_type)) return;

    // Full URI including SAS token (needed for remote download)
    const rawUri = getHighestQualityUri(attachment);
    if (!rawUri) return showToast('No image path available');

    let tempFilePath = null;
    let editedOutputPath = null;
    try {
      setIsEditing(true);

      let editorPath;

      if (rawUri.startsWith('http')) {
        // Remote Azure URL — download to a local temp file the native editor can open
        const ext = (attachment?.file_name || attachment?.attachment_name || 'img.jpg')
          .split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
        tempFilePath = `${RNFS.CachesDirectoryPath}/edit_${Date.now()}.${ext}`;
        const downloadResult = await RNFS.downloadFile({ fromUrl: rawUri, toFile: tempFilePath }).promise;
        if (downloadResult.statusCode < 200 || downloadResult.statusCode >= 300) {
          throw new Error(`Download failed (${downloadResult.statusCode})`);
        }
        editorPath = `file://${tempFilePath}`;
      } else {
        // Local file — PREFER editing a temp COPY so the native editor (which saves
        // over its input path) doesn't overwrite the live display file in place
        // (a failed upload would otherwise leave it half-edited/blank). But RNFS
        // can't reliably copy paths containing '#'/spaces (ENOENT), so this is
        // best-effort: if the copy isn't possible, fall back to editing in place —
        // the original behavior, which the native editor handles fine.
        const localSrc = rawUri.split('?')[0];
        editorPath = localSrc;
        try {
          const cleanSrc = toRnfsPath(localSrc.startsWith('file://') ? localSrc.slice(7) : localSrc);
          if (await RNFS.exists(cleanSrc)) {
            const ext = (cleanSrc.split('.').pop() || 'jpg').toLowerCase();
            const tmp = `${RNFS.CachesDirectoryPath}/edit_${Date.now()}.${ext}`;
            await RNFS.copyFile(cleanSrc, tmp);
            tempFilePath = tmp;
            editorPath = `file://${tmp}`;
          }
        } catch (_) {
          // Copy failed (e.g. '#' in the path) → edit the original in place.
          tempFilePath = null;
          editorPath = localSrc;
        }
      }

      const result = await openNativeEditor(editorPath);
      editedOutputPath = result?.imagePath ?? null;

      const newAttachment = await updateAttachmentImage(
        attachment,
        `file://${result.imagePath}`,
        null,
      );

      // Update local list immediately
      setAttachments(prev => {
        const updated = [...prev];
        updated[currentIndexRef.current] = { ...attachment, ...newAttachment };
        return updated;
      });

      // PagerView resets its native page position to 0 when its children data
      // changes (e.g. the edited page switching between FastImage/Image), so
      // re-assert the current page — same workaround used for the delete and
      // incoming-params-resync flows above.
      requestAnimationFrame(() => {
        pagerRef.current?.setPageWithoutAnimation?.(currentIndexRef.current);
      });

      // Notify parent so its in-memory list (Zustand / TabDataContext) stays in sync
      updateAttachment?.(attachment.id ?? attachment.attachment_id, newAttachment);

      showToast('Image updated successfully');
    } catch (err) {
      if (err?.message?.toLowerCase().includes('cancel')) return;
      showToast(err?.message || 'Failed to update image');
    } finally {
      setIsEditing(false);
      // Clean up temp download file (editor already saved its own output)
      if (tempFilePath) {
        RNFS.unlink(tempFilePath).catch(() => {});
      }
      const editedOutput = editedOutputPath?.startsWith('file://') ? editedOutputPath.slice(7) : editedOutputPath;
      if (editedOutput && editedOutput !== tempFilePath && editedOutput.startsWith(RNFS.CachesDirectoryPath)) {
        RNFS.unlink(editedOutput).catch(() => {});
      }
    }
  }, [attachments, showToast, updateAttachment]);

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
        currentIndexRef.current = nextIndex;
        pagerRef.current?.setPageWithoutAnimation(nextIndex);
        setCurrentIndex(nextIndex);
      });

      return updated;
    });

    deleteAttachment(name);
  }, [currentIndex, navigation, deleteAttachment]);

  return (
    // Neither SafeAreaView nor GestureHandlerRootView is a body-colour
    // wrapper: painted here, or a dark body leaves the header's
    // body-coloured icons and file name white on white.
    // <SafeAreaView style={{ flex: 1, backgroundColor: Colors.white }}>
    //   <GestureHandlerRootView style={styles.pageContainer(isLandscape)}>
    <SafeAreaView style={{ flex: 1, backgroundColor: themeColors.body }}>
      <GestureHandlerRootView style={[styles.pageContainer(isLandscape), {backgroundColor: themeColors.body}]}>
        <RenderModalHeaderFooter
          onBack={ImageModal}
          onDelete={() => HandleAttachmentDeleteModal(attachments[currentIndex])}
          // UserProfileImage: the profile photo isn't an attachment here - view and download only.
          onEdit={screenName !== 'PartsCatalog' && screenName !== 'UserProfileImage' && isImage(currentAttachment?.file_type) ? handleEditImage : undefined}
          workOrderAttachments={attachments?.length}
          onDownload={isVideo(currentAttachment?.file_type) ? undefined : attachmentDownload}
          onRename={screenName !== 'PartsCatalog' && screenName !== 'UserProfileImage' ? () => setRenameModal(true) : undefined}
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
          onPageScrollStateChanged={onPageScrollStateChanged}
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
            isStepOriginView={isStepOriginView}
          />
        )}

        {/* RENAME MODAL */}
        <AttachmentRenameModal
          visible={renameModal}
          currentName={fileName}
          onClose={() => setRenameModal(false)}
          onSave={handleSaveRename}
        />

        {/* TOAST */}
        <Toast visible={toastVisible} message={toastMessage} onPress={toastAction} />

        {/* EDIT UPLOADING OVERLAY */}
        {isEditing && (
          <View
            testID={wo_list_image_test_ids.wo_image_editing_overlay}
            accessibilityLabel={wo_list_image_test_ids.wo_image_editing_overlay}
            style={styles.editingOverlay}>
            <ActivityIndicator size="large" color={Colors.white} />
          </View>
        )}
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

  editingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 99,
  },
});

export default WoListImageScreen;