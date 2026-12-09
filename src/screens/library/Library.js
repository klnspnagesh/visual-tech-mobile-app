 

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  RefreshControl,
  useWindowDimensions,
} from 'react-native';
import LibraryStyles from './LibraryStyles';
import Strings from '../../utils/Strings';
import {theme} from '../../theme';
import Loader from '../../utils/Loader';
import {
  SMALLIMAGE,
  SMALLVIDEO,
  SMALLAUDIO,
  SIGNATURE,
  notesTagsTypes,
} from '../../utils/constants';
import { deleteWoAttachmentsMissingFromServer, getWorkOrderAttachments } from '../../sqlDatabase/LocalDbComponents/DbAttachments';
import GalleryIcon from '../../assets/Images/Gallery.svg';
import FileIcon from '../../assets/Images/File.svg';
import { useFontSize } from '../../components/FontSizeContext';
import { EventRegister } from 'react-native-event-listeners';
import AttachmentDeleteModal from '../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import {
  isAudio,
  isImage,
  isInAppPreviewFile,
  isPdf,
  isVideo,
  isViewableDocument,
} from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { showGlobalToast } from '../../utils/GlobalToast';
import useWorkflowDataStore from '../workflow/WorkflowStore/stores/WorkflowDataStore';
import { filterAttachmentsByType, getFilePreviewErrorMessage, mergeAttachmentsById, normalizeId, openDocumentAttachment, openFilePreview, openPdfAttachment } from '../../components/molecules/AttachmentUtils';
import { FlashList } from '@shopify/flash-list';
import AttachmentRenderItem from '../../components/molecules/AttachmentRenderItem';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { getWoAttachmentsWithLinks, originalWoDownLoadAttachments } from '../../services/AuthService';
import { insertAttachmentLinks } from '../../services/AttachmentServices';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
import { getRolePermission } from '../../utils/rolePermissions';
import { WORK_ORDER_PARENT, mediaPermission } from '../workflow/WorkflowParent';
import TabWalkthrough from '../../components/organisms/walkthrough/TabWalkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { MEDIA_TOUR_ID, MEDIA_WALKTHROUGH_STEPS } from './LibraryWalkthrough';

// Registers a list row as a page tour target. Each row needs its own hook (a
// tour ref holds one element), so the wrapper is a component. It is a plain
// block child of the FlashList cell, so the row lays out as before, and every
// row gets it (registering nothing without a step) so a recycled cell keeps
// the same tree.
const MediaTourTarget = ({ stepId, children }) => {
  const tourRef = useWalkthroughTarget(stepId ? MEDIA_TOUR_ID : null, stepId);
  return <View ref={tourRef} collapsable={false}>{children}</View>;
};

// Which tour step a list row is, if any: the section headers, and the first
// file of either section (a list row, or the first grid row).
const mediaTourStepFor = item => {
  if (item?.type === 'header') return item.key === 'media_header' ? 'gallery' : 'documents';
  if (item?.type === 'row') return item.items?.[0]?.index === 0 ? 'item' : null;
  return item?.index === 0 ? 'item' : null;
};


// The 'Library add' channel is app-wide: every open Library hears events for every
// work order (e.g. background download completions from login sync). Only append an
// attachment when it positively belongs to this parent; one that carries no owner
// fields at all used to slip through and show up under Documents.
const provablyBelongsToParent = (attachment, parentId, parentRefType) => {
  const parentKey = normalizeId(parentId);
  if (parentKey == null || parentKey === '') return false;
  const attachmentWo = normalizeId(attachment?.work_order_id ?? attachment?.workorder_id);
  if (attachmentWo != null && attachmentWo !== '' && attachmentWo !== '0') {
    return attachmentWo === parentKey;
  }
  if (Number(attachment?.reference_type) === Number(parentRefType ?? notesTagsTypes.work_order)) {
    return normalizeId(attachment?.reference_id) === parentKey;
  }
  return false;
};

const toMediaList = attachments => {
  const valid = attachments?.filter(item => item != null && Object.keys(item).length > 0);
  const media = filterAttachmentsByType(valid, "media").filter(
    item => item?.file_type?.toLowerCase() !== 'signature',
  );
  return Array.from(
    new Map(media.map(item => [String(item?.id ?? item?.attachment_id), item])).values(),
  );
};

// walkthroughEnabled: false turns the page tour off. In work order details the
// tour runs only while the Media tab is on show (TabWalkthrough).
const Library = ({ route, navigation, isReadOnly, onReadOnlyPress, parent, reloadKey, walkthroughEnabled = true }) => {
  const woIdRef = useRef(route?.params?.sono);
  woIdRef.current = route?.params?.sono;
  // Work order (default) or estimate Media tab: which reference types count as this
  // parent's media (100 + 102, or 110 + 113) and which permission keys apply
  const libraryParent = parent ?? route?.params?.parent ?? WORK_ORDER_PARENT;
  const refTypes = libraryParent.referenceTypes;
  const { iconSize } = useFontSize();
  const { workorderAttachments, setWorkorderAttachments } = useTabData();
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [dExpanded, setdExpanded] = React.useState(true);
  const [loading, setLoading] = React.useState(true);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [deleteModal, setDeleteModal] = React.useState(false);
  const [isItLongPress, setisItLongPress] = React.useState(false);
  const [attachmentItem, setAttachmentItem] = React.useState({});
  const [refreshing, setRefreshing] = useState(false);
  const [galleryViewMode, setGalleryViewMode] = useState('list');
  const [docsViewMode, setDocsViewMode] = useState('list');
  // State, not a ref: mutating a ref doesn't re-run effects, so a store update
  // (e.g. a delete propagating from another device) landing in the brief window
  // before getPreviousWorkorders' initial fetch finishes was silently dropped by
  // the reactive effect below — with no automatic catch-up, since nothing about a
  // ref change triggers a re-render. Real state re-fires that effect the instant
  // this flips true, picking up whatever the store currently holds.
  const [hasLoaded, setHasLoaded] = useState(false);
  const iconSizeValue = 22;
  const canDeleteMediaCenterAttachment = getRolePermission(mediaPermission('delete', libraryParent));
 
 
  const { width: screenWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Measure the real container width. useWindowDimensions can report a stale
  // (portrait) width inside the Media top-tab scene, so the grid rows — which
  // stretch to their actual container via space-between — ended up with far
  // fewer columns than fit in landscape, leaving huge gaps between items.
  // The measured width always matches the box the rows are laid out in.
  const [measuredWidth, setMeasuredWidth] = useState(0);
  // When measured, the width already reflects the real (inset-adjusted) box the
  // rows live in, so use it directly; fall back to the window width otherwise.
  const availableWidth = measuredWidth > 0
    ? measuredWidth
    : screenWidth - insets.left - insets.right;
  const THUMB_SIZE = theme.iconSize.px45;
  const ITEM_SIZE = THUMB_SIZE + 8;
  // Grid items match list thumb size; pack as many columns as fit
  const GRID_ITEM_WIDTH = THUMB_SIZE;
  const GRID_COLUMNS = Math.max(1, Math.floor((availableWidth - 16) / (GRID_ITEM_WIDTH + 8)));

  const showWorkOrderMediaHandle = useCallback(() => {
    const shouldExpandAll = !(GalleryExpanded && dExpanded);
    setGalleryExpanded(shouldExpandAll);
    setdExpanded(shouldExpandAll);
  }, [GalleryExpanded, dExpanded]);
 
  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_ALL_MEDIA',
      _newStatus => {
        showWorkOrderMediaHandle();
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showWorkOrderMediaHandle]);
 
  const showPdfFun = useCallback(data => {
    openPdfAttachment(navigation, data, route?.params?.sono);
  }, [navigation, route?.params?.sono]);
 
  const getPreviousWorkorders = React.useCallback(async () => {
    // Clear stale data from the previous workorder before fetching the new one
    setWorkorderAttachments([]);
    setLoading(true);
    const woId = route?.params?.sono;
    try {
      // DB is the complete history for this work order; the store is only a partial,
      // incrementally-built cache (whatever arrived via this session's login-sync or
      // live socket pushes) — merge it on top instead of trusting it alone, otherwise
      // a store that only has 1 recent attachment would hide the other 3 from DB.
      const workOrderAttachments = await getWorkOrderAttachments(woId, refTypes.parent);
      let storeAttachments = useWorkOrderListStore.getState().getAttachmentsForWorkOrder(woId) || [];

      // Additional safety filter: exclude non-work-order attachments (equipment, customer, etc)
      // to handle any stale store data that might still have wrong reference_type
      storeAttachments = storeAttachments.filter(att =>
        att.reference_type === refTypes.parent ||
        att.reference_type === refTypes.step
      );

      const merged = mergeAttachmentsById(workOrderAttachments, storeAttachments);

      // Deduplicate at source (fixes iOS race condition where same data flows twice)
      const deduped = Array.from(
        new Map((merged || []).map(item => [
          String(item?.id ?? item?.attachment_id),
          item
        ])).values()
      );

      setWorkorderAttachments(deduped);
      setHasLoaded(true);
    } catch (err) {
      console.error('[Library] Error fetching attachments:', err);
    }
    finally {
      setLoading(false);
    }
  }, [route?.params?.sono, refTypes]);
  // reloadKey: optional; a parent bumps it after adding media (the estimate Media tab).
  // Work order callers leave it undefined, so this runs exactly as before.
  React.useEffect(() => {
    getPreviousWorkorders();
  }, [getPreviousWorkorders, reloadKey]);

  // Re-sync when WebSocket attachment event updates the shared Zustand store.
  // Recompute fresh from DB + store every time (same pattern as WoListAttachments.js)
  // instead of merging onto `prev` — merging onto our own previously-derived state
  // is a union-only accumulation that can never drop a stale/incomplete entry once
  // it's in there, which showed up as a lingering duplicate after sync. A fresh
  // DB+store recompute is a pure function of current ground truth every time.
  //
  // NOTE (2026-08-24): a 400ms debounce was tried here to fix a live-render-only
  // glitch (blank gaps / missing timestamp on the newest row while staying on
  // screen during an active sync — self-corrects on refresh, so the underlying
  // DB/store data was never wrong). Confirmed via device testing that debouncing
  // did NOT fix it, so it was reverted back to firing immediately. See
  // [[project_attachment_sync_display_bugs]] memory for full history — the glitch
  // is still unresolved; don't re-try debouncing without a new theory.
  const attachmentsById = useWorkOrderListStore(state => state.attachmentsById);
  useEffect(() => {
    if (!hasLoaded) return; // skip the pre-initial-load snapshot
    const woId = route?.params?.sono;
    if (!woId) return;

    (async () => {
      try {
        const dbAttachments = await getWorkOrderAttachments(woId, refTypes.parent);
        let storeAttachments = useWorkOrderListStore.getState().getAttachmentsForWorkOrder(woId) || [];

        // Additional safety filter: exclude non-work-order attachments (equipment, customer, etc)
        // to handle any stale store data that might still have wrong reference_type
        storeAttachments = storeAttachments.filter(att =>
          att.reference_type === refTypes.parent ||
          att.reference_type === refTypes.step
        );

        const merged = mergeAttachmentsById(dbAttachments, storeAttachments);

        // Deduplicate at source (fixes iOS race condition)
        const deduped = Array.from(
          new Map((merged || []).map(item => [
            String(item?.id ?? item?.attachment_id),
            item
          ])).values()
        );

        setWorkorderAttachments(deduped);
      } catch (err) {
        console.error('[Library] Error re-syncing attachments from store update:', err);
      }
    })();
  }, [attachmentsById, route?.params?.sono, hasLoaded, refTypes]);

  useEffect(() => {
    const listener = EventRegister.addEventListener(
      'EventListener for Library add',
      newAttachment => {
        setWorkorderAttachments(prev => {
          if (!newAttachment) return prev;
          // Remove optimistic placeholder when upload fails
          if (newAttachment._remove && newAttachment.local_id) {
            return prev.filter(item =>
              item?.id !== newAttachment.local_id &&
              item?.local_id !== newAttachment.local_id
            );
          }
          // A synced offline upload arrives with its server id AND local_id (the
          // offline id), and can already be in the list as both its offline row and
          // the server row the socket echo added. DB rows carry only attachment_id
          // and store/socket rows carry id (string or number), so compare both,
          // normalized — matching on item.id alone missed both and appended a copy.
          const keyOf = item => normalizeId(item?.id ?? item?.attachment_id);
          const newKey = keyOf(newAttachment);
          const localKey = normalizeId(newAttachment?.local_id);
          const isSameAttachment = item => {
            const itemKey = keyOf(item);
            return (
              (newKey != null && newKey !== '' && itemKey === newKey) ||
              (localKey != null && localKey !== '' &&
                (itemKey === localKey || normalizeId(item?.local_id) === localKey))
            );
          };
          // Replace the first copy, drop any other copy of the same attachment.
          const replaceAt = index => [
            ...prev.slice(0, index),
            newAttachment,
            ...prev.slice(index + 1).filter(item => !isSameAttachment(item)),
          ];
          const sameIdIndex = prev.findIndex(item => item?.id && item.id === newAttachment.id);
          if (sameIdIndex !== -1) {
            return replaceAt(sameIdIndex);
          }
          const newRefType = newAttachment?.reference_type;
          const isForeignRefType = newRefType != null &&
            Number(newRefType) !== Number(refTypes.parent) &&
            Number(newRefType) !== Number(refTypes.step);
          if (isForeignRefType) return prev;
          if (!provablyBelongsToParent(newAttachment, woIdRef.current, refTypes.parent)) {
            const ownerWo = normalizeId(newAttachment?.work_order_id ?? newAttachment?.workorder_id);
            const hasOwner = newRefType != null || (ownerWo != null && ownerWo !== '' && ownerWo !== '0');
            if (hasOwner) return prev;
            if (newKey == null || newKey === '') return prev;
            const cachedIndex = prev.findIndex(item => keyOf(item) === newKey);
            if (cachedIndex === -1) return prev;
            const updated = [...prev];
            updated[cachedIndex] = { ...prev[cachedIndex], ...newAttachment };
            return updated;
          }
          const existsIndex = prev.findIndex(item =>
            isSameAttachment(item) ||
            (item?.attachment_name && item.attachment_name === newAttachment.attachment_name)
          );
          if (existsIndex !== -1) {
            return replaceAt(existsIndex);
          }
          return [...prev, newAttachment];
        });
      }
    );
    return () => {
      EventRegister.removeEventListener(listener);
    };
  }, [refTypes]);
 
 
 
  const mediaAttachments = useMemo(() => toMediaList(workorderAttachments), [workorderAttachments]);
  const documentAttachments = useMemo(() => {
    const validAttachments = workorderAttachments?.filter(item => item != null && Object.keys(item).length > 0);
    const filtered = filterAttachmentsByType(validAttachments, "document");

    // Deduplicate by id to ensure no duplicates in display (iOS-specific race condition fix)
    const deduped = Array.from(
      new Map(filtered.map(item => [
        String(item?.id ?? item?.attachment_id),
        item
      ])).values()
    );
    return deduped;
  }, [workorderAttachments]);
 
  const handleImageIndex = useCallback(activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(mediaAttachments[activeIndex]);
  }, [mediaAttachments]);

  const NavigateToImage = useCallback((it, index) => {
    if (isPdf(it.file_type)) {
      showPdfFun(it);
    } else if (isInAppPreviewFile(it?.file_type, it?.attachment_name ?? it?.file_name ?? it?.filename)) {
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
        workOrderAttachments: mediaAttachments,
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
  }, [
    mediaAttachments,
    attachmentItem,
    removeAttachment,
    showPdfFun,
    handleImageIndex,
  ]);
 
  const HandleAttachmentDeleteModal = useCallback((item, value) => {
    if (!canDeleteMediaCenterAttachment) return;
    setisItLongPress(value);
    setDeleteModal(true);
    setAttachmentItem(item);
  }, [canDeleteMediaCenterAttachment]);
 
  // Read-only is enforced per item rather than with a full-screen overlay: an
  // overlay on top of the FlashList swallowed every touch on iOS, so a gated
  // work order's attachments couldn't even be scrolled through. Presses on
  // items inside the list still get cancelled by the scroll view on a drag.
  const handleItemPress = useCallback((it, index) => {
    if (isReadOnly) return onReadOnlyPress?.();
    NavigateToImage(it, index);
  }, [isReadOnly, onReadOnlyPress, NavigateToImage]);

  const handleItemLongPress = useCallback(it => {
    if (isReadOnly) return onReadOnlyPress?.();
    HandleAttachmentDeleteModal(it, true);
  }, [isReadOnly, onReadOnlyPress, HandleAttachmentDeleteModal]);

  const AttachmentCloseModal = () => setDeleteModal(false);
 
  const removeAttachment = useCallback((attachName, options = {}) => {
  const updateStepArray = useWorkflowDataStore.getState().updateStepArray;
  if (!attachName) return;
  setDeleteModal(false);

  const normalizedId = attachName.toString();

  const nameOf = item => String(item?.attachment_name ?? item?.file_name ?? item?.filename);
  const source = workorderAttachments ?? [];
  const currentIndex = toMediaList(source).findIndex(item => nameOf(item) === normalizedId);
  const updatedMaster = source.filter(item => nameOf(item) !== normalizedId);
  setWorkorderAttachments(updatedMaster);

  const updatedMedia = toMediaList(updatedMaster);

  const refId = MathTruncStringHandler(attachmentItem?.reference_id);

  if (refId) {
    requestAnimationFrame(() => {
      updateStepArray(refId, "attachment_list", current =>
        current.filter(
          att =>
            !(
              String(att?.attachment_name ?? att?.file_name ?? att?.filename) === normalizedId
            )
        )
      );
    });
  }

  if (updatedMedia.length === 0) {
    return;
  }

  const newIndex = Math.min(currentIndex > 0 ? currentIndex - 1 : 0, updatedMedia.length - 1);

  if (!isItLongPress) {
    setTimeout(() => {
      navigation.navigate("WoListImageScreen", {
        activeObject: updatedMedia[newIndex],
        workOrderAttachments: updatedMedia,
        Index: newIndex,
        handleImageIndex,
        deleteAttachment: removeAttachment,
        TotalAttachmentsFilter: name =>
          removeAttachment(name, { updateIndex: false }),
        screenName: "WorkOrderList",
        specificStepItem: attachmentItem.reference_id,
        FromLibrary : true
      });
    }, 0);
  }
}, [workorderAttachments, attachmentItem, isItLongPress, navigation]);
 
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
              // Stringify — attachment_id is a string when the item came from DB
              // (VARCHAR column) but a number when it came from the socket/store,
              // and the same photo flips between those shapes across syncs. An
              // unstable key type confuses FlashList's cell recycling (one item
              // renders twice, another drops) even though the underlying data is
              // correctly deduped.
              key: String(item?.attachment_id ?? type + "_" + (i + j)),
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
          key: String(item?.attachment_id ?? type + "_" + index),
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
  (layout, item, index, maxColumns) => {
    if (item.type === "header") {
      layout.span = maxColumns;
      layout.size = 30;
    } else if (item.type === "row") {
      layout.span = maxColumns;
      layout.size = GRID_ITEM_WIDTH + 24;
    } else {
      layout.span = 1;
      layout.size = ITEM_SIZE;
    }
  },
  [ITEM_SIZE, THUMB_SIZE, GRID_ITEM_WIDTH, GRID_COLUMNS]
);
 

  const onRefreshAttachments = useCallback(async () => {
    const woId = route?.params?.sono;
    setRefreshing(true);
    try {
      const result = await getWoAttachmentsWithLinks(woId, refTypes.parent);
      const resultArr = Array.isArray(result) ? result : [];
      const attachments = (resultArr.find(t => t.tableName === 'attachment')?.objects ?? [])
        .map(a => ({ ...a, work_order_id: MathTruncStringHandler(woId) }));
      const links = resultArr.find(t => t.tableName === 'attachment_link')?.objects ?? [];

      // Drop attachments deleted on web before re-inserting, and clear them from
      // the store too — the store re-sync effect would otherwise merge them back in.
      await deleteWoAttachmentsMissingFromServer(woId, resultArr)
        .then(removedIds => {
          const { removeAttachmentById } = useWorkOrderListStore.getState();
          removedIds.forEach(id => removeAttachmentById(id));
        })
        .catch(error => console.error('[Library] Error removing attachments deleted on server:', error));

      // forceRefresh: this is an explicit "get me the latest" pull-to-refresh — an
      // attachment edited elsewhere since we last cached it must actually be
      // re-fetched here, not skipped because a (now stale) file already exists.
      const newUpdatedAttachments = await originalWoDownLoadAttachments(attachments, woId, undefined, { forceRefresh: true });
      await insertAttachmentLinks(links);
      setWorkorderAttachments(newUpdatedAttachments);
      // Recount the work order card's media count.
      useWorkOrderListStore.getState().getWoStatsBasedOnId(MathTruncStringHandler(woId), { attachment: true });
    } catch (error) {
      console.error('onRefreshAttachments error', error);
    } finally {
      setRefreshing(false);
    }
  }, [route?.params?.sono, refTypes]);
 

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
      renderDocsIcon={() => <FileIcon width={theme.iconSize.px25} height={theme.iconSize.px25} />}
      gridItemWidth={GRID_ITEM_WIDTH}
      gridColumns={GRID_COLUMNS}
      thumbSize={THUMB_SIZE}
      onPress={handleItemPress}
      onLongPress={handleItemLongPress}
      logTag="Library"
    />
    );
    return <MediaTourTarget stepId={mediaTourStepFor(item)}>{row}</MediaTourTarget>;
  }, [
    galleryViewMode,
    docsViewMode,
    iconSize,
    GRID_ITEM_WIDTH,
    GRID_COLUMNS,
    THUMB_SIZE,
    handleItemPress,
    handleItemLongPress,
  ]);
 
  const getItemType = (item) => {
    if (item?.type === "header") return "header";
    if (item?.type === "row") return "row";
    return "item";
  };
 
  return (
    <>
    <View
      style={LibraryStyles.mainView}
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - measuredWidth) > 1) setMeasuredWidth(w);
      }}
    >

      {!loading ? (
        <FlashList
          data={listData}
          renderItem={renderItem}
          keyExtractor={(item) => item.key.toString()}
          estimatedItemSize={ITEM_SIZE}
          numColumns={1}
          overrideItemLayout={overrideItemLayout}
          getItemType={getItemType}
          stickyHeaderIndices={stickyHeaderIndices}
          extraData={availableWidth}
          contentContainerStyle={{ paddingLeft: 0 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefreshAttachments} />
          }
        />
 
      ) : (
        <Loader />
      )}
      {deleteModal && (
        <AttachmentDeleteModal
          AttachmentCloseModal={AttachmentCloseModal}
          deleteModal={deleteModal}
          attachmentItem={attachmentItem}
          TotalAttachmentsFilter={name =>
            removeAttachment(name, { updateIndex: true })
          }
          specificStepItem={attachmentItem?.reference_id}
          FromLibrary = {true}
        />
      )}
      <View style={LibraryStyles.bottomLine} />
    </View>
    <TabWalkthrough
      tabKey="media"
      tourId={MEDIA_TOUR_ID}
      steps={MEDIA_WALKTHROUGH_STEPS}
      ready={!loading}
      enabled={walkthroughEnabled}
    />
    </>
  );
};
export default Library;
