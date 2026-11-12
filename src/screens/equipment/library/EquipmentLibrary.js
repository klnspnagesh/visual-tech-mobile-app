import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Alert,
  Pressable,
  ActivityIndicator,
  Linking,
  Modal,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import EquipmentLibraryStyles from './EquipmentLibraryStyles';
import Strings from '../../../utils/Strings';
import { getManufacturerItem } from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import {theme} from '../../../theme';

import Loader from '../../../utils/Loader';
import { manufacture_type, notesTagsTypes, PDFCOMVIEW } from '../../../utils/constants';
import { getAttachmentsByReferenceIdAndType } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { useFontSize } from '../../../components/FontSizeContext';
import useEquipmentAttachmentStore from './EquipmentAttachmentStore';
import useEquipmentManualsStore, { equipmentManualsKey } from './EquipmentManualsStore';
import ManualWebDownloadModal from './ManualWebDownloadModal';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { storeLocalDeviceAttachments, downloadAttachmentToCache } from '../../../services/LocalDeviceStorage';
import {
  getEqptManualsAsync,
  getEqptManualsBase64,
} from '../../../services/EquipmentServices';
import { getEquipmentManuals } from '../../../services/AIServices';
import AnchorIcon from '../../../assets/Images/Manuals.svg';
import AiManualsIcon from '../../../assets/Images/Ai Manuals.svg';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import DocFilled from '../../../assets/Images/docImg.png';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { isAudio, isImage, isInAppPreviewFile, isPdf, isVideo, isViewableDocument } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { showGlobalToast } from '../../../utils/GlobalToast';
import Colors from '../../../utils/Colors';
import { useTabData } from '../../../navigation/CreateTopTabContext/TabDataContext';
import { filterAttachmentsByType, getFilePreviewErrorMessage, openDocumentAttachment, openFilePreview } from '../../../components/molecules/AttachmentUtils';
import MoleculeIcon from '../../../assets/Images/Molecule.svg';
import { scale } from '../../../utils/Responsive';
import NetInfo from '@react-native-community/netinfo';
import { EventRegister } from 'react-native-event-listeners';
import { FlashList } from '@shopify/flash-list';
import AttachmentRenderItem from '../../../components/molecules/AttachmentRenderItem';
import AttachmentSectionHeader from '../../../components/molecules/AttachmentSectionHeader';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { getRolePermission } from '../../../utils/rolePermissions';
import { syncEquipmentAttachmentsFromServer } from '../../../services/AttachmentServices';
import useIsConnected from '../../../components/atoms/useIsConnected';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {
  EQUIPMENT_LIBRARY_TOUR_ID,
  EQUIPMENT_LIBRARY_WALKTHROUGH_STEPS,
} from './EquipmentLibraryWalkthrough';

// How long a manual download must run before its progress overlay appears.
const DOWNLOAD_OVERLAY_DELAY_MS = 400;

// walkthroughActive: passed by TopEquipTabsNavigation (true while the Library
// tab is on screen). Left out, the page tour registers nothing and stays off.
const EquipmentLibrary = ({ route, navigation, walkthroughActive }) => {
  const libraryTourId = walkthroughActive == null ? null : EQUIPMENT_LIBRARY_TOUR_ID;
  const galleryTourRef = useWalkthroughTarget(libraryTourId, 'gallery');
  const documentsTourRef = useWalkthroughTarget(libraryTourId, 'documents');
  const manualsTourRef = useWalkthroughTarget(libraryTourId, 'manuals');
  const aiManualsTourRef = useWalkthroughTarget(libraryTourId, 'aiManuals');
  // The tour scrolls with ScrollView's scrollTo; FlashList offers
  // scrollToOffset, so hand the tour a small adapter over the list's ref.
  const libraryListRef = useRef(null);
  const libraryScrollOffsetRef = useRef(0);
  const libraryScrollerRef = useRef({
    scrollTo: ({ y, animated }) =>
      libraryListRef.current?.scrollToOffset({ offset: y, animated }),
  });
  useWalkthroughScroller(libraryTourId, libraryScrollerRef, libraryScrollOffsetRef);
  const { fontSize, iconSize } = useFontSize();
  const canViewManuals = getRolePermission('manuals.view');
  const [manualsError, setManualsError] = useState(false);
  let manufacturecode = route?.params?.equipObj?.manufacturer_code;
  let modalnumber = route?.params?.equipObj?.model_number;
  // Internal manuals live in a session store so returning to this screen doesn't
  // refetch them. AI manuals are searched per visit and stay in local state.
  // A failed load keeps the lists as they are and only raises its own error flag.
  const manualsKey = equipmentManualsKey(route?.params?.equipmentId, manufacturecode, modalnumber);
  const manualsKeyRef = useRef(manualsKey);
  manualsKeyRef.current = manualsKey;
  const internalManuals = useEquipmentManualsStore(state => state.manualsByKey[manualsKey]);
  const setInternalManuals = useEquipmentManualsStore(state => state.setManuals);
  const aiSearchDone = useEquipmentManualsStore(state => !!state.aiSearchedByKey[manualsKey]);
  const markAiSearched = useEquipmentManualsStore(state => state.markAiSearched);
  const [aiManuals, setAiManuals] = useState([]);

  const [GalleryExpanded, setGalleryExpanded] = useState(true);
  const [ManualsExpanded, setManualsExpanded] = useState(true);
  const [AiManualsExpanded, setAiManualsExpanded] = useState(true);
  const [dExpanded, setdExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isNetworkConnected = useIsConnected();
  const [WoImage, SetWoImage] = useState('');
  const [imageindex, setImageindex] = useState(0);
  const galleryAttachments = useEquipmentAttachmentStore(state => state.galleryAttachments);
  const setGalleryAttachments = useEquipmentAttachmentStore(state => state.setGalleryAttachments);
  const syncTrigger = useEquipmentAttachmentStore(state => state.syncTrigger);
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [manualsLoading, setManualsLoading] = useState(false);
  const [aiManualsLoading, setAiManualsLoading] = useState(false);
  const [isItLongPress, setisItLongPress] = useState(false);
  const [alternateManufacturer, setAlternateManufacturer] = useState([]);
  const [manualPressed, setManualPressed] = useState(false);
  // Progress of a direct-link manual download ({ bytesWritten, contentLength })
  // shown in the overlay; null while the overlay is hidden. AI manuals can be
  // tens of MB from slow hosts.
  const [manualDownload, setManualDownload] = useState(null);
  const cancelManualDownloadRef = useRef(null);
  // The overlay only appears for a real download that is still running after a
  // short delay — an already-cached manual opens straight away and a quick
  // download finishes before it would flash on screen.
  const overlayTimerRef = useRef(null);
  const overlayShownRef = useRef(false);
  const latestProgressRef = useRef(null);
  const hideManualDownload = () => {
    clearTimeout(overlayTimerRef.current);
    overlayTimerRef.current = null;
    overlayShownRef.current = false;
    latestProgressRef.current = null;
    cancelManualDownloadRef.current = null;
    setManualDownload(null);
  };
  // Leaving the screen mid-download cancels it rather than navigating to the
  // PDF from an unmounted screen minutes later.
  useEffect(() => () => {
    clearTimeout(overlayTimerRef.current);
    cancelManualDownloadRef.current?.();
  }, []);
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

  const THUMB_SIZE = theme.iconSize.px45;
  const ITEM_SIZE = THUMB_SIZE + 20;

  const GRID_ITEM_WIDTH = THUMB_SIZE;
  const GRID_COLUMNS = Math.max(1, Math.floor((availableWidth - 16) / (GRID_ITEM_WIDTH + 8)));

  // Only the genuine first load for a given equipment should show the full-screen
  // spinner. getWoEquipmentAttachments also re-runs on every live websocket sync
  // (syncTrigger) — toggling `loading` there replaced the FlashList with <Loader/>
  // on every sync, producing a visible flash each time a new attachment arrived.
  // Library.js's live-sync effect never touches `loading` at all; mirror that here.
  const hasLoadedOnceRef = React.useRef(false);
  // "Latest wins" guard: getWoEquipmentAttachments fires on every live websocket
  // sync (syncTrigger). Multiple overlapping calls can resolve out of order (e.g.
  // under SQLite contention from a busy sync batch) — an older, slower call
  // finishing after a newer one silently overwrote galleryAttachments with stale
  // data, resurrecting an already-deleted attachment. Every call gets a ticket;
  // only the result of the most-recently-started call is ever applied.
  const eqFetchSeqRef = React.useRef(0);
  const trackedEquipmentIdRef = React.useRef(route?.params?.equipmentId);
  if (trackedEquipmentIdRef.current !== route?.params?.equipmentId) {
    trackedEquipmentIdRef.current = route?.params?.equipmentId;
    hasLoadedOnceRef.current = false;
  }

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

  const isCertificateError = error =>
    /CertPathValidator|Trust anchor|SSLHandshake|certificate/i.test(String(error?.message ?? error ?? ''));

  // The host answered but refused the file, typically a bot check such as
  // Cloudflare's "Just a moment..." page (403/503) that only a browser engine
  // can pass. Thrown by downloadToPath as "Download failed (HTTP <code>)".
  const isHttpRefusal = error =>
    /Download failed \(HTTP (401|403|429|503)\)/.test(String(error?.message ?? error ?? ''));

  const openManualPdf = (fileName, filePath) =>
    SubNavigation({
      to: PDFCOMVIEW,
      navigation: navigation,
      params: { fileName, filePath, action: 'view' },
    });

  const openManualInBrowser = async url => {
    const opened = await Linking.openURL(url).then(() => true, () => false);
    if (!opened) Alert.alert('Error', 'Failed to fetch manual.');
  };

  // Manual being fetched through ManualWebDownloadModal: { url, fileName, title }.
  const [webManual, setWebManual] = useState(null);
  const closeWebManual = () => setWebManual(null);
  const onWebManualDone = localPath => {
    const title = webManual?.title || '';
    setWebManual(null);
    openManualPdf(title, localPath);
  };
  const onWebManualFailed = error => {
    console.error('[EquipmentLibrary] web manual fetch failed:', error?.message ?? error);
    const url = webManual?.url;
    setWebManual(null);
    if (url) openManualInBrowser(url);
  };
  const onWebManualOpenInBrowser = () => {
    const url = webManual?.url;
    setWebManual(null);
    if (url) openManualInBrowser(url);
  };

  const openManuals = async (manual) => {
    // Android caps file names at 255 bytes, so truncate long manual names
    // and append the manual_id to keep truncated names unique.
    const safeBaseName = (manual?.manual_name || 'manual')
      .replace(/\.pdf$/i, '')
      .replace(/[\/\\?%*:|"<>]/g, '-')
      .replace(/\s+/g, '_')
      .slice(0, 100);
    const finalFileName = `${safeBaseName}${
      manual?.manual_id != null ? `_${manual.manual_id}` : ''
    }.pdf`;
    try {
      let manualBase64;
      if (manual?.manual_link) {
        setManualPressed(true);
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
        const isDirectFileLink = /\.(pdf|docx?|xlsx?|pptx?)(\?.*)?$/i.test(url);
        if (isDirectFileLink) {
          setManualPressed(true);
          // onStart/onProgress only fire when the file isn't already cached.
          const localFilePath = await downloadAttachmentToCache(url, finalFileName, null, false, {
            onStart: job => {
              cancelManualDownloadRef.current = job.cancel;
              overlayTimerRef.current = setTimeout(() => {
                overlayShownRef.current = true;
                setManualDownload(latestProgressRef.current ?? { bytesWritten: 0, contentLength: 0 });
              }, DOWNLOAD_OVERLAY_DELAY_MS);
            },
            onProgress: progress => {
              latestProgressRef.current = progress;
              if (overlayShownRef.current) setManualDownload(progress);
            },
          });
          hideManualDownload();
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
          const supported = await Linking.canOpenURL(url);
          if (supported) {
            await Linking.openURL(url);
          } else {
            Alert.alert('Error', 'Unable to open this manual URL.');
          }
        }
      }
    } catch (error) {
      setManualPressed(false);
      hideManualDownload();
      if (error?.cancelled) return;
      console.error('[EquipmentLibrary] openManuals failed:', error?.message ?? error);
      // AI manuals link to third-party sites.
      const url = manual?.manual_url;
      if (!manual?.manual_link && url) {
        // Some sit behind a bot check (e.g. Cloudflare on webstaurantstore.com)
        // that refuses the native download but lets a browser engine through:
        // fetch PDFs through a WebView so they still open in PDFCOMVIEW.
        if (isHttpRefusal(error) && /\.pdf(\?.*)?$/i.test(url)) {
          setWebManual({ url, fileName: finalFileName, title: manual?.manual_name || '' });
          return;
        }
        // Others serve an incomplete TLS chain (no intermediate certificate),
        // which Android's downloader rejects but a browser completes on its
        // own. Those, and refused non-PDF files, open in the browser.
        if (isCertificateError(error) || isHttpRefusal(error)) {
          await openManualInBrowser(url);
          return;
        }
      }
      Alert.alert('Error', 'Failed to fetch manual.');
    }
  };

  const cancelManualDownload = () => cancelManualDownloadRef.current?.();

  const formatMb = bytes => (bytes / (1024 * 1024)).toFixed(1);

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

  // Attachments are matched via attachment_link (reference_id + reference_type), not the
  // attachment's own raw fields — a single attachment can carry several links (e.g. its
  // true home is a workflow step, but it also fans out to this equipment), and the old
  // WHERE a.reference_id=?/a.reference_type=? filtered on the attachment's own column
  // alone, silently missing any attachment reached only through a link.
  // getAttachmentsByReferenceIdAndType is the same shared, link-aware query every other
  // attachment list screen uses (Library.js, WoListAttachments.js, EquipmentCard.js,
  // RenderWorkFlowAttachments.jsx) — read-only, doesn't touch insert/delete/socket/store.
  const getWoEquipmentAttachments = React.useCallback(async () => {
    // Only show the full-screen spinner on the genuine first load for this
    // equipment — a live-sync-triggered refetch (via syncTrigger below) should
    // update the list in place, same as Library.js's live-sync effect does.
    const isFirstLoad = !hasLoadedOnceRef.current;
    if (isFirstLoad) {
      setLoading(true);
      hasLoadedOnceRef.current = true;
    }
    const equipmentId = MathTruncHandler(route.params.equipmentId);
    const seq = ++eqFetchSeqRef.current;

    try {
      const attachments = await getAttachmentsByReferenceIdAndType(
        equipmentId,
        notesTagsTypes.equipment,
      );
      const woEqptAttachments = (attachments || [])
        .filter(a => a?.file_type?.toLowerCase?.() !== 'signature')
        .map(a => ({
          ...a,
          // Downstream list/key/render code in this screen keys off `id`, not the
          // `attachment_id` field the shared query returns.
          id: a.attachment_id,
          attachment_type: a.file_type,
          equipment_id: route.params.equipmentId,
        }));
      // A newer call has since started — this result is stale, discard it rather
      // than let it overwrite the newer (more correct) state.
      if (seq !== eqFetchSeqRef.current) return;
      setGalleryAttachments(woEqptAttachments);
    } catch (_err) {
      if (seq !== eqFetchSeqRef.current) return;
      setGalleryAttachments([]);
    } finally {
      if (isFirstLoad) {
        setLoading(false);
      }
    }
  }, [route.params.equipmentId]);

  React.useEffect(() => {
    getWoEquipmentAttachments();
    if (canViewManuals) {
      getManuals();
    }
  }, [route?.params?.equipmentId, canViewManuals]);

  // AI manuals found for one equipment don't belong to the next one.
  React.useEffect(() => {
    setAiManuals([]);
    setAiManualsError(false);
  }, [manualsKey]);

  // Refetch when equipment attachments sync from WebSocket
  React.useEffect(() => {
    getWoEquipmentAttachments();
  }, [syncTrigger]);

  // Immediately reflect a local photo edit (editTime, updated path) without waiting
  // for the next syncTrigger-driven DB refetch — same mechanism Library.js uses.
  // useEquipmentAttachmentStore's galleryAttachments is persistent across this
  // screen's remounts, so patching editTime in here (rather than only a one-shot
  // local state update) lets buildEditedImageSource (in AttachmentListGridView, via
  // AttachmentRenderItem) keep cache-busting past Android's stale native image
  // cache even after navigating away and back.
  React.useEffect(() => {
    const listener = EventRegister.addEventListener(
      'EventListener for Library add',
      updated => {
        if (!updated) return;
        const updatedId = updated?.attachment_id ?? updated?.id;
        if (updatedId == null) return;
        const current = useEquipmentAttachmentStore.getState().galleryAttachments;
        const idx = current.findIndex(a => String(a?.attachment_id ?? a?.id) === String(updatedId));
        if (idx < 0) return;
        const next = [...current];
        next[idx] = { ...next[idx], ...updated };
        setGalleryAttachments(next);
      },
    );
    return () => EventRegister.removeEventListener(listener);
  }, []);
  // Pull to refresh: attachments only, manuals keep their own cache.
  const onRefreshAttachments = useCallback(async () => {
    if (!isNetworkConnected) return;
    setRefreshing(true);
    try {
      await syncEquipmentAttachmentsFromServer(route?.params?.equipmentId);
      await getWoEquipmentAttachments();
    } catch (error) {
      console.error('EquipmentLibrary onRefreshAttachments error', error);
    } finally {
      setRefreshing(false);
    }
  }, [isNetworkConnected, route?.params?.equipmentId, getWoEquipmentAttachments]);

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

  const manualKey = manual => manual?.manual_link || manual?.manual_url || manual?.manual_name;

  // Appends `incoming` to `existing`, skipping manuals already in the list.
  const mergeManuals = (existing = [], incoming = []) => {
    const seen = new Set(existing.map(manualKey));
    const added = incoming.filter(manual => {
      const key = manualKey(manual);
      if (!key) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    return [...existing, ...added];
  };

  const loadMoreManuals = async () => {
    setManualsLoading(true);
    const requestKey = manualsKey;
    const internalCount = internalManuals?.manuals?.length ?? 0;
    const pageNo = Math.round(internalCount / 10);
    let eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber, alternateManufacturer ? alternateManufacturer : manufacturecode, pageNo + 1);
    if (eqptManuals?.success) {
      const current = useEquipmentManualsStore.getState().manualsByKey[requestKey];
      setInternalManuals(requestKey, {
        ...current,
        manuals: mergeManuals(
          current?.manuals || [],
          (eqptManuals?.manuals || []).map(m => ({ ...m, source: 'internal' })),
        ),
      });
    }
    setManualsLoading(false);
  };

  const getManuals = async () => {
    const requestKey = manualsKey;
    // Read the store directly: manuals already loaded this session, so don't call
    // the API again. An empty result is fetched again on the next visit.
    const cached = useEquipmentManualsStore.getState().manualsByKey[requestKey];
    if (cached?.internal_loaded && cached?.manuals?.length > 0) {
      return;
    }
    setManualsError(false);
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    if (!isConnected) {
      setManualsError(true);
      return;
    }
    setManualsLoading(true);
    try {
      const alternateMfg = getAlternateManufacturer();
      let eqptManuals = await getEqptManualsAsync(manufacturecode, modalnumber, alternateMfg ? alternateMfg : manufacturecode, 1);
      if (eqptManuals?.success) {
        setInternalManuals(requestKey, {
          equipment_id: route?.params?.equipmentId,
          database_type: eqptManuals?.database || '',
          manuals: mergeManuals(
            [],
            (eqptManuals?.manuals || []).map(m => ({ ...m, source: 'internal' })),
          ),
          total_count: eqptManuals?.total_count,
          internal_loaded: true,
        });
      } else {
        setManualsError(true);
      }
    } catch (error) {
      setManualsError(true);
    } finally {
      setManualsLoading(false);
    }
  };

  const loadAiManuals = async () => {
    const requestKey = manualsKey;
    try {
      setAiManualsLoading(true);
      setAiManualsError(false);
      // The equipment holds the manufacturer's code ("AAG"). The server saves the
      // manuals it finds under the code it is sent, and the Manuals section looks
      // them up by that code, so send the code and pass the readable name
      // separately for the AI to search with.
      const manufacturerRow = manufacturecode
        ? await getManufacturerItem(manufacturecode).catch(() => null)
        : null;
      const manufacturerName =
        manufacturerRow?.manufacturer_name || manufacturerRow?.manufacturer_description || '';
      const aiManualsResponse = await getEquipmentManuals(manufacturecode, modalnumber, manufacturerName);
      // The screen moved to another equipment while this was loading.
      if (manualsKeyRef.current !== requestKey) return;
      if (aiManualsResponse?.success && aiManualsResponse?.manuals?.length > 0) {
        // AI manuals are kept in their own section regardless of whether they
        // also appear in the Manuals section above — only dedupe against AI
        // manuals already found by a prior search (e.g. a repeat retry).
        const newAi = aiManualsResponse.manuals.map(m => ({ ...m, source: 'ai' }));
        setAiManuals(prev => mergeManuals(prev, newAi));
        markAiSearched(requestKey);
        // Manuals found by the AI search are saved on the server. If any of them
        // isn't in the cached Manuals list yet, that list is out of date: keep
        // showing it, but refetch on the next visit.
        const cached = useEquipmentManualsStore.getState().manualsByKey[requestKey];
        if (cached) {
          const cachedKeys = new Set((cached.manuals || []).map(manualKey));
          const hasNewManual = newAi.some(manual => !cachedKeys.has(manualKey(manual)));
          if (hasNewManual) {
            setInternalManuals(requestKey, { ...cached, internal_loaded: false });
          }
        }
      } else {
        // A search that ran and found nothing is not a failure.
        setAiManualsError(aiManualsResponse?.success ? 'none' : true);
      }
    } catch (error) {
      setAiManualsError(true);
    } finally {
      setAiManualsLoading(false);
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
    } else if (isInAppPreviewFile(it?.file_type, it?.attachment_name || it?.filename || it?.file_name)) {
      openFilePreview(navigation, it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    } else if (isViewableDocument(it?.file_type)) {
      openDocumentAttachment(it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    } else if (!isImage(it?.file_type) && !isVideo(it?.file_type) && !isAudio(it?.file_type)) {
      // Unrecognized file_type (e.g. an extension Android has no mime mapping
      // for, like .bat) — don't route it into the image/video gallery, it isn't one.
      showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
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
        layout.size = 30;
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

  const renderItem = useCallback(({ item }) => {
    const row = (
    <AttachmentRenderItem
      item={item}
      galleryViewMode={galleryViewMode}
      docsViewMode={docsViewMode}
      setGalleryViewMode={setGalleryViewMode}
      setDocsViewMode={setDocsViewMode}
      onGalleryHeaderPress={() => setGalleryExpanded(prev => !prev)}
      onDocsHeaderPress={() => setdExpanded(prev => !prev)}
      renderGalleryIcon={() => <GalleryIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />}
      renderDocsIcon={() => (
        <Image
          source={DocFilled}
          resizeMode="contain"
          style={{ width: 25, height: 25 }}
        />
      )}
      gridItemWidth={GRID_ITEM_WIDTH}
      gridColumns={GRID_COLUMNS}
      thumbSize={THUMB_SIZE}
      onPress={NavigateToImage}
      onLongPress={(it) => HandleAttachmentDeleteModal(it, true)}
      logTag="EquipmentLibrary"
      headerContainerStyle={styles.compactHeaderContainer}
    />
    );
    if (item?.type !== 'header') return row;
    // Page tour target for the section header. The header's own container is
    // flex: 1, so the wrapper carries the same flex and the layout is unchanged.
    return (
      <View
        ref={item.key === 'media_header' ? galleryTourRef : documentsTourRef}
        collapsable={false}
        style={styles.headerTourTarget}>
        {row}
      </View>
    );
  }, [
    galleryViewMode,
    docsViewMode,
    iconSize,
    GRID_ITEM_WIDTH,
    GRID_COLUMNS,
    THUMB_SIZE,
    NavigateToImage,
    HandleAttachmentDeleteModal,
    galleryTourRef,
    documentsTourRef,
  ]);

  const getItemType = (item) => {
    if (item?.type === "header") return "header";
    if (item?.type === "row") return "row";
    return "item";
  };

  const manualOpenTestId = (item, index) =>
    item?.source === 'ai'
      ? equipment_test_ids.equipment_library_ai_manual_open(item?.manual_id ?? index)
      : equipment_test_ids.equipment_library_manual_open(item?.manual_id ?? index);

  // Shown as two separate sections: internal manuals (store), and AI manuals (local state).
  const internalManualItems = internalManuals?.manuals || [];
  const aiManualItems = aiManuals;

  const renderManualGroup = (label, items, viewMode = 'grid') => (
    <>
      {label ? <Text style={styles.manualTypeText(fontSize)}>{label}</Text> : null}
      {viewMode === 'list' ? (
        <View>
          {items.map((item, index) => (
            <Pressable
              key={`${item?.source}_${manualKey(item) ?? index}`}
              testID={manualOpenTestId(item, index)}
              accessible={true}
              accessibilityLabel={manualOpenTestId(item, index)}
              onPress={() => openManuals(item)}
              style={({ pressed }) => [styles.manualListRow, { opacity: pressed ? 0.5 : 1 }]}
            >
              <Image
                source={require('../../../assets/Images/pdfimg.jpg')}
                style={styles.manualListThumb}
              />
              <Text
                style={styles.manualListName}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {item?.manual_name}
              </Text>
            </Pressable>
          ))}
        </View>
      ) : (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {items.map((item, index) => (
          <Pressable
            key={`${item?.source}_${manualKey(item) ?? index}`}
            testID={manualOpenTestId(item, index)}
            accessible={true}
            accessibilityLabel={manualOpenTestId(item, index)}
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
            <Text
              style={styles.manualName}
              numberOfLines={4}
              ellipsizeMode="tail"
            >
              {item?.manual_name}
            </Text>
          </Pressable>
        ))}
      </View>
     )}
    </>
  );
  // Same message as before: an empty internal list points the user at the AI icon.
  const showManualsError = manualsError || (internalManualItems.length === 0 && !manualsLoading);

  const ManualsFooter = useMemo(() => (
    <View ref={manualsTourRef} collapsable={false}>
      <AttachmentSectionHeader
        testID={equipment_test_ids.equipment_library_manuals_toggle}
        onPress={() => setManualsExpanded(prev => !prev)}
        renderIcon={() => <AnchorIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />}
        title={Strings.MANUALS}
        count={internalManualItems.length}
        containerStyle={styles.manualsHeaderContainer}
        iconWrapStyle={styles.manualsIconWrap}
      />

      {ManualsExpanded && (
        <View style={{ padding: scale(4) }}>
          {internalManualItems.length > 0 && renderManualGroup(null, internalManualItems, galleryViewMode)}
          {manualsLoading && (
            <View style={styles.aiManualsLoadingContainer}>
              <ActivityIndicator size="small" color={Colors.blue7} />
              <Text style={styles.aiManualsLoadingText(fontSize)}>
                Loading manuals...
              </Text>
            </View>
          )}
          {!manualsLoading && showManualsError && (
            <View style={styles.retryContainer}>
              <Text style={styles.retryText(fontSize)}>
                {Strings.MANUALSERROR}
              </Text>
            </View>
          )}
        </View>
      )}
    </View>
  ), [ManualsExpanded, internalManuals, manualsLoading, manualsError, internalManualItems, fontSize, iconSize, galleryViewMode, manualsTourRef]);

  const AiManualsFooter = useMemo(() => (
    <View ref={aiManualsTourRef} collapsable={false}>
      <AttachmentSectionHeader
        testID={equipment_test_ids.equipment_library_ai_manuals_toggle}
        onPress={() => setAiManualsExpanded(prev => !prev)}
        renderIcon={() => <AiManualsIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />}
        title={Strings.AI_MANUALS}
        count={aiManualItems.length}
        containerStyle={styles.manualsHeaderContainer}
        iconWrapStyle={styles.manualsIconWrap}
        rightContent={
          <Pressable
            testID={equipment_test_ids.equipment_library_ai_manuals_retry}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_library_ai_manuals_retry}
            onPress={loadAiManuals}
            style={[styles.retryButton, { opacity: aiManualsLoading || aiSearchDone ? 0.5 : 1 }]}
            // Disabled for good once a search for this equipment returned manuals.
            disabled={aiManualsLoading || manualPressed || aiSearchDone}
            accessibilityState={{ disabled: aiManualsLoading || manualPressed || aiSearchDone }}
          >
            <MoleculeIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          </Pressable>
        }
      />

      {AiManualsExpanded && (
        <View style={{ padding: scale(4) }}>
          {aiManualItems.length > 0 && renderManualGroup(null, aiManualItems, galleryViewMode)}
          {aiManualsLoading && (
            <View style={styles.aiManualsLoadingContainer}>
              <ActivityIndicator size="small" color={Colors.blue7} />
              <Text style={styles.aiManualsLoadingText(fontSize)}>
                Loading manuals...
              </Text>
            </View>
          )}
          {!aiManualsLoading && aiManualsError && (
            <View style={styles.retryContainer}>
              <Text style={styles.retryText(fontSize)}>
                {aiManualsError === 'none' ? Strings.AI_MANUALS_NONE : Strings.AI_MANUALS_ERROR}
              </Text>
            </View>
          )}
        </View>
      )}
      <View style={EquipmentLibraryStyles.bottomLineTop} />
    </View>
  ), [AiManualsExpanded, aiManualItems, aiManualsLoading, aiManualsError, aiSearchDone, fontSize, iconSize, manualPressed, galleryViewMode, aiManualsTourRef]);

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
          ref={libraryListRef}
          onScroll={e => {
            libraryScrollOffsetRef.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) => item.key}
          estimatedItemSize={ITEM_SIZE}
          numColumns={1}
          overrideItemLayout={overrideItemLayout}
          getItemType={getItemType}
          stickyHeaderIndices={stickyHeaderIndices}
          extraData={availableWidth}
          contentContainerStyle={{ paddingLeft: 0 }}
          testID={equipment_test_ids.equipment_library_refresh}
          accessibilityLabel={equipment_test_ids.equipment_library_refresh}
          refreshControl={
            isNetworkConnected ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefreshAttachments} />
            ) : undefined
          }
          ListFooterComponent={
            canViewManuals ? (
              <>
                {ManualsFooter}
                {AiManualsFooter}
              </>
            ) : null
          }
        />
      ) : (
        <Loader />
      )}

      <Modal
        transparent
        animationType="fade"
        visible={!!manualDownload}
        onRequestClose={cancelManualDownload}
      >
        <View style={styles.manualDownloadBackdrop}>
          <View
            style={styles.manualDownloadCard}
            testID={equipment_test_ids.equipment_library_manual_download_progress}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_library_manual_download_progress}
          >
            <ActivityIndicator size="small" color={Colors.blue7} />
            <Text style={styles.manualDownloadTitle}>Downloading manual...</Text>
            <Text style={styles.manualDownloadProgress}>
              {manualDownload?.contentLength > 0
                ? `${formatMb(manualDownload.bytesWritten)} of ${formatMb(manualDownload.contentLength)} MB`
                : `${formatMb(manualDownload?.bytesWritten ?? 0)} MB`}
            </Text>
            <Pressable
              testID={equipment_test_ids.equipment_library_manual_download_cancel}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_library_manual_download_cancel}
              onPress={cancelManualDownload}
              style={styles.manualDownloadCancel}
            >
              <Text style={styles.manualDownloadCancelText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ManualWebDownloadModal
        request={webManual}
        onDone={onWebManualDone}
        onFailed={onWebManualFailed}
        onCancel={closeWebManual}
        onOpenInBrowser={onWebManualOpenInBrowser}
      />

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
      {libraryTourId && (
        <Walkthrough
          tourId={libraryTourId}
          steps={EQUIPMENT_LIBRARY_WALKTHROUGH_STEPS}
          ready={!loading}
          enabled={walkthroughActive}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  headerTourTarget: {
    flex: 1,
  },
  compactHeaderContainer: {
    minHeight: 30,
    paddingVertical: 0,
  },
  manualsHeaderContainer: {
    minHeight: 30,
    // paddingVertical: 2,
    // paddingLeft: 10,
    // paddingRight: 4,
  },
  manualsIconWrap: {},
  manualDownloadBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  manualDownloadCard: {
    minWidth: '60%',
    // At large text the card wraps its lines instead of reaching the screen edges.
    maxWidth: '90%',
    alignItems: 'center',
    padding: theme.spacing.base,
    borderRadius: theme.radius.base,
    backgroundColor: Colors.white,
  },
  manualDownloadTitle: {
    textAlign: 'center',
    marginTop: theme.spacing.sm,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
  manualDownloadProgress: {
    textAlign: 'center',
    marginTop: theme.spacing.xs,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
  },
  manualDownloadCancel: {
    marginTop: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    paddingHorizontal: theme.spacing.base,
  },
  manualDownloadCancelText: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7,
  },
  aiManualsLoadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    marginTop: 10,
  },
  aiManualsLoadingText: fontSize => ({
    marginLeft: 10,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
  }),
  retryContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: fontSize => ({
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
    textAlign: 'center',
  }),
  retryButton: {
    paddingHorizontal: scale(2),
    borderRadius: 5,
  },
  manualTypeText: fontSize => ({
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    paddingLeft: 5,
  }),
  manualGroupSpacing: {
    marginTop: theme.spacing.md,
  },
  manualAttachmentView: {
    height: 60,
    width: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  manualName: {
    width: 60,
    textAlign: 'center',
    fontSize: theme.fontSize.xxs,
    color: 'blue',
    textDecorationLine: 'underline',
  },
  manualListRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  manualListThumb: {
    height: 40,
    width: 40,
    flexShrink: 0,
  },
  // flex: 1 alone does not reliably shrink a Text in a row at large sizes.
  manualListName: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    marginLeft: 12,
    fontSize: theme.fontSize.px13,
    color: 'blue',
    textDecorationLine: 'underline',
  },
});

export default EquipmentLibrary;
