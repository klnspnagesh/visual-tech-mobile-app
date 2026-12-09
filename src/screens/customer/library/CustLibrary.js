import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  RefreshControl,
  useWindowDimensions
} from 'react-native';
import CustLibraryStyles from './CustLibraryStyles';
import Strings from '../../../utils/Strings';
import {theme} from '../../../theme';
import { scaleIconBox } from '../../../utils/Values';
import {notesTagsTypes, PDF, PDFCOMVIEW} from '../../../utils/constants';
import {dedupeAttachmentList} from '../../../utils/attachmentIdentity';
import { useFontSize } from '../../../components/FontSizeContext';
import { WorkOrderUseContext } from '../../workorder/workorder/createWo/CreateWorkOrderContext/WorkOrderContext';
import AttachmentDeleteModal from '../../workorder/modals/wolistimagemodal/AttachmentDeleteModal';
import { useWebSocket } from '../../WebSocket/WebSocketContext';
import { getAttachmentDetailsByFilenameForCustomer, getAttachmentsByReferenceIdAndType } from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { EventRegister } from 'react-native-event-listeners';
import Loader from '../../../utils/Loader';
import { SubNavigation } from '../../../navigation/SubNavigation';
import { isInAppPreviewFile, isPdf, isViewableDocument } from '../../workorder/workorder/workOrderUtils/WorkOrderUtils';
import { showGlobalToast } from '../../../utils/GlobalToast';
import { filterAttachmentsByType, getFilePreviewErrorMessage, mergeAttachmentsById, normalizeId, openDocumentAttachment, openFilePreview } from '../../../components/molecules/AttachmentUtils';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import { FlashList } from '@shopify/flash-list';
import GalleryIcon from '../../../assets/Images/Gallery.svg';
import DocFilled from '../../../assets/Images/docImg.png';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import AttachmentRenderItem from '../../../components/molecules/AttachmentRenderItem';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { syncCustomerAttachmentsFromServer } from '../../../services/AttachmentServices';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { customer_test_ids } from '../../../utils/AutomationTestId';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { CUST_LIBRARY_TOUR_ID, CUST_LIBRARY_WALKTHROUGH_STEPS } from './CustLibraryWalkthrough';

// tourActive: TopCustTabsNavigation sets it while Library is the open tab, so
// the page tour only runs there.
const CustLibrary = ({ route, navigation, tourActive = false }) => {

  const { iconSize } = useFontSize();
  const ContextData = WorkOrderUseContext();
  const { getFlagForSocketRender } = useWebSocket();
  // "Latest wins" guard: getCustomerAttachments fires on every live socket event
  // (delete, insert-fanout, ContextData.attachmentTableUpdate). Multiple overlapping
  // calls can resolve out of order (e.g. under SQLite contention from a busy sync
  // batch) — an older, slower call finishing after a newer one silently overwrote
  // galleryAttachments with stale data, resurrecting an already-deleted attachment.
  // Every call gets a ticket; only the result of the most-recently-started call is
  // ever applied.
  const custFetchSeqRef = React.useRef(0);

  const [GalleryExpanded, setGalleryExpanded] = useState(true);
  const [dExpanded, setdExpanded] = useState(true);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const isConnected = useIsConnected();
  const [, SetWoImage] = useState('');
  const [, setImageindex] = useState(0);
  const [galleryAttachments, setGalleryAttachments] = useState([]);
  const [deleteModal, setDeleteModal] = useState(false);
  const [attachmentItem, setAttachmentItem] = useState({});
  const [isItLongPress, setisItLongPress] = useState(false);
  const [galleryViewMode, setGalleryViewMode] = useState('list');
  const [docsViewMode, setDocsViewMode] = useState('list');

  // Page tour targets: the two section headers and the first file in the list.
  const galleryTourRef = useWalkthroughTarget(CUST_LIBRARY_TOUR_ID, 'gallery');
  const docsTourRef = useWalkthroughTarget(CUST_LIBRARY_TOUR_ID, 'documents');
  const fileTourRef = useWalkthroughTarget(CUST_LIBRARY_TOUR_ID, 'file');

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
  const ITEM_SIZE = THUMB_SIZE + 7;

  const GRID_ITEM_WIDTH = THUMB_SIZE;
  const GRID_COLUMNS = Math.max(1, Math.floor((availableWidth - 16) / (GRID_ITEM_WIDTH + 8)));

  // Only the genuine first load for a given customer should show the full-screen
  // spinner. getCustomerAttachments also re-runs on every live websocket sync
  // (ContextData.attachmentTableUpdate) — toggling `loading` there replaced the
  // FlashList with <Loader/> on every sync, producing a visible flash each time a
  // new attachment arrived. Library.js's live-sync effect never touches `loading`
  // at all; mirror that here.
  const hasLoadedOnceRef = React.useRef(false);
  const trackedCustItemRef = React.useRef(route?.params?.custItem);
  if (trackedCustItemRef.current !== route?.params?.custItem) {
    trackedCustItemRef.current = route?.params?.custItem;
    hasLoadedOnceRef.current = false;
  }

  const showCustomerLibraryHandle = React.useCallback(
    async newStatus => {
      setGalleryExpanded(newStatus);
      setdExpanded(newStatus);
    },
    [],
  );

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EXPANDED_LIBRARY',
      newStatus => {
        showCustomerLibraryHandle(newStatus);
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, [showCustomerLibraryHandle]);

  const showPdfFun = useCallback(async dataObj => {
    try {
      if (dataObj?.file_type.includes(PDF)) {
        const attachmentName = dataObj?.attachment_name || dataObj?.filename || dataObj?.file_name || '';
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: attachmentName,
            filePath: dataObj?.original_file_path,
            action: 'view',
          },
        });
      }
    } catch (err) { }
  }, [navigation]);

  // Attachments are matched via attachment_link (reference_id + reference_type), not the
  // attachment's own raw fields — a single attachment can carry several links (e.g. its
  // true home is a work order, but it also fans out to this customer).
  // getAttachmentsByReferenceIdAndType is the same shared, link-aware query every other
  // attachment list screen uses (Library.js, WoListAttachments.js, EquipmentCard.js,
  // EquipmentLibrary.js, RenderWorkFlowAttachments.jsx) — read-only, doesn't touch
  // insert/delete/socket/store.
  const getCustomerAttachments = React.useCallback(async () => {
    // Only show the full-screen spinner on the genuine first load for this
    // customer — a live-sync-triggered refetch (via ContextData.attachmentTableUpdate)
    // should update the list in place, same as Library.js's live-sync effect does.
    const isFirstLoad = !hasLoadedOnceRef.current;
    if (isFirstLoad) {
      setLoading(true);
      hasLoadedOnceRef.current = true;
    }
    const seq = ++custFetchSeqRef.current;
    try {
      const attachments = await getAttachmentsByReferenceIdAndType(
        route?.params?.custItem,
        notesTagsTypes.customer,
      );
      const custAttachments = (attachments || [])
        .filter(a => a?.file_type?.toLowerCase?.() !== 'signature')
        .map(a => ({
          ...a,
          // Downstream list/key/dedup code in this screen keys off `id`/`workorder_id`,
          // not the `attachment_id`/`work_order_id` fields the shared query returns.
          id: a.attachment_id,
          attachment_type: a.file_type,
          workorder_id: a.work_order_id,
        }));
      // DB has no editTime column, so a local or remote-synced edit's cache-bust key
      // would otherwise be lost on every refetch. useWorkOrderListStore.attachmentsById
      // (a generic id-keyed cache, not actually work-order-scoped) gets upserted with
      // editTime by updateAttachmentImage (local edit) and SocketChanges.js (remote
      // edit) for customer-referenced attachments too — merge it on top here exactly
      // like Library.js does for work orders, so buildEditedImageSource can bust
      // Android's stale native image cache for an edited customer attachment.
      const storeAttachments = useWorkOrderListStore.getState().getAttachmentsForCustomer(route?.params?.custItem);
      const merged = mergeAttachmentsById(custAttachments, storeAttachments);
      // A newer call has since started — this result is stale, discard it rather
      // than let it overwrite the newer (more correct) state.
      if (seq !== custFetchSeqRef.current) return;
      setGalleryAttachments(merged);
    } catch (_error) {
      if (seq !== custFetchSeqRef.current) return;
      setGalleryAttachments([]);
    } finally {
      if (isFirstLoad) {
        setLoading(false);
      }
    }
  }, [
    route?.params?.custItem,
    route?.params?.wonum,
    ContextData.attachmentTableUpdate,
  ]);

  // Re-derive when the store changes (local edit completion or a remote-device edit
  // arriving via socket) — same pattern as Library.js's attachmentsById subscription.
  const attachmentsById = useWorkOrderListStore(state => state.attachmentsById);
  useEffect(() => {
    getCustomerAttachments();
  }, [attachmentsById, getCustomerAttachments]);

  useEffect(() => {
    const showInst = EventRegister.addEventListener(
      'EventListener for Customer Library add',
      newStatus => {
        setGalleryAttachments(prevState => {
          if (!newStatus) return prevState;

          // Filter out signature attachments
          if (newStatus?.file_type?.toLowerCase?.() === 'signature') {
            return prevState;
          }

          // Remove optimistic placeholder when upload fails
          if (newStatus._remove && newStatus.local_id) {
            return prevState.filter(item =>
              item?.id !== newStatus.local_id &&
              item?.local_id !== newStatus.local_id
            );
          }
          // Replace the optimistic entry by local_id (first emit → final emit)
          if (newStatus?.local_id != null) {
            const idx = prevState.findIndex(item => item?.local_id === newStatus.local_id);
            if (idx >= 0) {
              const updated = [...prevState];
              updated[idx] = newStatus;
              return updated;
            }
          }
          // Deduplicate by uuid_uuid
          if (newStatus?.uuid_uuid != null) {
            const exists = prevState.some(item => item?.uuid_uuid === newStatus?.uuid_uuid);
            if (exists) {
              return prevState.map(item => item?.uuid_uuid === newStatus?.uuid_uuid ? newStatus : item);
            }
          }
          // Deduped on the way in — same reason as EquipmentAttachmentStore: the
          // local_id/uuid_uuid branches above cannot tie a DB-sourced row (this
          // screen refetches and replaces the list on socket/table updates) to the
          // same row arriving from the upload response, and the append then showed
          // it twice. Normalizing the server id collapses the pair.
          return dedupeAttachmentList([...prevState, newStatus]);
        });
      },
    );
    return () => {
      EventRegister.removeEventListener(showInst);
    };
  }, []);

  useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    setSocketUpdate(fetchFlag, workOrderData);
  }, [getFlagForSocketRender]);

  const setSocketUpdate = React.useCallback(
    async (_fetchFlag, workOrderData) => {
      // SocketDataDeleteFunction (single-link deletes) sends a plain {tableName,
      // objects} object here, not an array like every other socket path — normalize
      // it so the array-shaped handling below also reacts to it.
      if (workOrderData && !Array.isArray(workOrderData)) {
        workOrderData = [workOrderData];
      }
      if (Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [firstEntry] = workOrderData;
        if (
          firstEntry?.operation === 'INSERT' &&
          firstEntry?.tableName === 'attachment'
        ) {
          const newNotes = workOrderData[0]?.objects[0];
          const targetId = newNotes?.id ?? newNotes?.attachment_id;
          // normalizeId, not String(): a DB-read id can come back ".0"-suffixed on iOS.
          const targetIdKey = normalizeId(targetId);
          const attachSocket = await getAttachmentDetailsByFilenameForCustomer(
            newNotes?.reference_type,
            newNotes?.reference_id,
          );
          // Dedup by id — getCustomerAttachments (triggered separately by
          // ContextData.attachmentTableUpdate) can reload the same attachment from
          // DB around the same time; without this check both survive side by side,
          // one with full DB fields (created_date, thumbnail_url) and one without
          // (this query doesn't select them), producing a visible duplicate.
          setGalleryAttachments(prev => {
            // getAttachmentDetailsByFilenameForCustomer returns every attachment for
            // this customer, not just the one this event is about — attachSocket[0]
            // (the oldest, per the query's ORDER BY) had no relation to targetId, so
            // an unrelated attachment could get inserted/updated here instead of the
            // one this INSERT event actually describes. Find the row matching this
            // event's own id.
            const incoming = attachSocket.find(a => normalizeId(a?.id) === targetIdKey) ?? null;
            if (!incoming) return prev;
            const existsIndex = prev.findIndex(item => normalizeId(item?.id) === normalizeId(incoming?.id));
            if (existsIndex !== -1) {
              const updated = [...prev];
              updated[existsIndex] = incoming;
              return updated;
            }
            return [...prev, incoming];
          });
        }
        // An attachment added on a work order/step/equipment (another device) fans out to
        // THIS customer via an attachment_link record — but the server delivers it bundled in
        // the SAME array as the attachment element (e.g. [attachment, attachment_link, ...]),
        // not as a separate socket push. So scan every entry, not just firstEntry/workOrderData[0]
        // — the original attachment-insert branch above carries the work_order/step/equipment
        // reference_type, never customer, so it can never match this page on its own. Without
        // reacting here, the new photo only ever appears after a manual refresh/remount, once
        // getCustomerAttachments re-queries the DB and finds the link that landed in the meantime.
        const linkEntry = workOrderData.find(
          entry => entry?.operation === 'INSERT' && entry?.tableName === 'attachment_link'
        );
        if (linkEntry) {
          const links = linkEntry?.objects ?? [];
          const targetsThisCustomer = links.some(
            link =>
              String(link?.reference_id) === String(route?.params?.custItem) &&
              Number(link?.reference_type) === Number(notesTagsTypes.customer)
          );
          if (targetsThisCustomer) {
            getCustomerAttachments();
          }
        }

        // An attachment deleted on another device fires the same saveFlagForSocketRender
        // signal INSERT does (SocketArrayDeleteFunction), but this handler only ever acted
        // on INSERT — leaving a deleted attachment showing here until a manual remount.
        const deletedAttachmentEntry = workOrderData.find(
          entry => entry?.operation === 'DELETE' && entry?.tableName === 'attachment'
        );
        if (deletedAttachmentEntry) {
          const deletedObjs = deletedAttachmentEntry?.objects ?? [];
          const targetsThisCustomer = deletedObjs.some(
            obj =>
              String(obj?.reference_id) === String(route?.params?.custItem) &&
              Number(obj?.reference_type) === Number(notesTagsTypes.customer)
          );
          if (targetsThisCustomer) {
            getCustomerAttachments();
          }
        }

        const deletedLinkEntry = workOrderData.find(
          entry => entry?.operation === 'DELETE' && entry?.tableName === 'attachment_link'
        );
        if (deletedLinkEntry) {
          // attachment_link delete payloads only carry attachment_link_id, not
          // reference_id/reference_type (unlike the insert payload above), so we can't
          // tell locally whether this link targeted this customer — refetch to stay
          // correct rather than risk dropping a still-valid attachment via a wrong guess.
          getCustomerAttachments();
        }
      }
    },
    [galleryAttachments, route?.params?.custItem, getCustomerAttachments],
  );

  useEffect(() => {
    getCustomerAttachments();
  }, [getCustomerAttachments, route, ContextData.attachmentTableUpdate]);

  const onRefreshAttachments = useCallback(async () => {
    if (!isConnected) return;
    setRefreshing(true);
    try {
      await syncCustomerAttachmentsFromServer(route?.params?.custItem);
      await getCustomerAttachments();
    } catch (error) {
      console.error('CustLibrary onRefreshAttachments error', error);
    } finally {
      setRefreshing(false);
    }
  }, [isConnected, route?.params?.custItem, getCustomerAttachments]);

  const handleImageIndex = useCallback((activeIndex) => {
    setImageindex(activeIndex);
    const currentAttachment = galleryAttachments[activeIndex];
    const isImageOrVideo =
      currentAttachment?.file_type?.startsWith('image/') ||
      currentAttachment?.file_type?.startsWith('video/');
    const indexToUse = isImageOrVideo ? activeIndex : activeIndex + 1;
    SetWoImage(galleryAttachments[indexToUse]);
  }, [galleryAttachments]);

  const HandleAttachmentDeleteModal = useCallback((item, value) => {
    setisItLongPress(value);
    setDeleteModal(true);
    setAttachmentItem(item);
  }, []);

  const AttachmentCloseModal = () => {
    setDeleteModal(false);
  };

  const removeAttachment = useCallback((attachName, options = {}) => {
    const { updateIndex: _updateIndex } = options;
    if (!attachName) return;
    setDeleteModal(false);
    const normalizedId = attachName.toString();
    const currentIndex = galleryAttachments.findIndex(
      item =>
        String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId
    );
    const updatedMaster = galleryAttachments.filter(
      item =>
        !(String(item?.attachment_name ?? item?.file_name ?? item?.filename) === normalizedId)
    );
    setGalleryAttachments(updatedMaster);
    const updatedMedia = updatedMaster.filter(att => {
      const t = att?.file_type?.toLowerCase();
      return (
        t?.includes("image/") ||
        t?.includes("video/") ||
        t?.includes("audio/")
      );
    });
    if (updatedMedia.length === 0) {
      return;
    }
    const newIndex = currentIndex > 0 ? currentIndex - 1 : 0;
    if (!isItLongPress) {
      requestAnimationFrame(() => {
        navigation.navigate("WoListImageScreen", {
          activeObject: updatedMedia[newIndex],
          workOrderAttachments: updatedMedia,
          Index: newIndex,
          handleImageIndex,
          deleteAttachment: removeAttachment,
          TotalAttachmentsFilter: name =>
            removeAttachment(name, { updateIndex: false }),
          screenName: "WorkOrderList",
          specificStepItem: attachmentItem?.reference_id,
          FromLibrary: true,
          assignId: MathTruncHandler(route?.params?.assignmentId)
        });
      });
    }
  }, [galleryAttachments, isItLongPress, attachmentItem, navigation, handleImageIndex, route?.params?.assignmentId]);

  const NavigateToImage = useCallback((attachment) => {
    if (isPdf(attachment.file_type)) {
      showPdfFun(attachment);
      return;
    }
    if (isInAppPreviewFile(attachment.file_type, attachment?.attachment_name ?? attachment?.file_name ?? attachment?.filename)) {
      openFilePreview(navigation, attachment, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
      return;
    }
    if (isViewableDocument(attachment.file_type)) {
      openDocumentAttachment(attachment, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
      return;
    }
    const isMediaType = t => (
      t.includes("image/") ||
      t.includes("video/") ||
      t.includes("audio/") ||
      t.includes("signature")
    );
    if (!isMediaType(attachment?.file_type?.toLowerCase() || '')) {
      // Unrecognized file_type (e.g. an extension Android has no mime mapping
      // for, like .bat) — don't route it into the media gallery, it isn't one.
      showGlobalToast(Strings.UNSUPPORTED_FILE_TYPE_MSG);
      return;
    }
    const mediaOnly = galleryAttachments.filter(att =>
      isMediaType(att?.file_type?.toLowerCase() || '')
    );
    const mediaIndex = mediaOnly.findIndex(
      x => x.attachment_name === attachment.attachment_name
    );
    navigation.navigate("WoListImageScreen", {
      activeObject: attachment,
      workOrderAttachments: mediaOnly,
      Index: mediaIndex >= 0 ? mediaIndex : 0,
      handleImageIndex,
      deleteAttachment: removeAttachment,
      TotalAttachmentsFilter: name =>
        removeAttachment(name, { updateIndex: false }),
      screenName: "WorkOrderList",
      specificStepItem: attachmentItem.reference_id,
      FromLibrary: true,
      assignId: MathTruncHandler(route?.params?.assignmentId)
    });
  }, [galleryAttachments, attachmentItem, navigation, showPdfFun, handleImageIndex, removeAttachment, route?.params?.assignmentId]);

  const mediaAttachments = useMemo(() => {
    return filterAttachmentsByType(galleryAttachments, "media");
  }, [galleryAttachments]);
  const documentAttachments = useMemo(() => {
    return filterAttachmentsByType(galleryAttachments, "document");
  }, [galleryAttachments]);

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
              key: item?.id?.toString() ?? type + "_" + (i + j),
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
          key: type + "_" + (item?.id?.toString() ?? item?.attachment_name ?? index),
          item: item || {},
          index,
        })),
      ];
    };

  return [
    ...buildSection(
      "media",
      Strings.GALLERY,
      mediaAttachments,
      GalleryExpanded,
      galleryViewMode
    ),

    ...buildSection(
      "doc",
      Strings.DOCUMENTS,
      documentAttachments,
      dExpanded,
      docsViewMode
    ),
  ];
}, [
  mediaAttachments,
  documentAttachments,
  GalleryExpanded,
  dExpanded,
  galleryViewMode,
  docsViewMode,
]);

  const stickyHeaderIndices = useMemo(() =>
    listData.reduce((acc, item, index) => {
      if (item.type === 'header') acc.push(index);
      return acc;
    }, []),
  [listData]);

  const overrideItemLayout = useCallback(
    (layout, item, _index, maxColumns) => {
      if (!item) return;

      if (item.type === "header") {
        layout.span = maxColumns;
        layout.size = 30;
      } else if (item.type === "row") {
        layout.span = maxColumns;
        layout.size = GRID_ITEM_WIDTH + 40;
      } else {
        layout.size = ITEM_SIZE;
        layout.span = 1;
      }
    },
    [ITEM_SIZE, GRID_ITEM_WIDTH]
  );

  const firstFileKey = useMemo(
    () => listData.find(entry => entry.type !== 'header')?.key,
    [listData],
  );

  // Every row sits in a plain block View (the same tree for every cell, so
  // FlashList recycling isn't affected); the headers and the first file's
  // register with the page tour.
  const getTourRef = useCallback(item => {
    if (item?.type === 'header') {
      return item.key === 'media_header' ? galleryTourRef : docsTourRef;
    }
    return item?.key === firstFileKey ? fileTourRef : null;
  }, [galleryTourRef, docsTourRef, fileTourRef, firstFileKey]);

  const renderItem = useCallback(({ item }) => {
    const tourRef = getTourRef(item);
    const content = (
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
            // A PNG icon: sized like the gallery header's .svg icon beside it.
            style={{ width: scaleIconBox(theme.iconSize.px25), height: scaleIconBox(theme.iconSize.px25) }}
          />
        )}
        gridItemWidth={GRID_ITEM_WIDTH}
        gridColumns={GRID_COLUMNS}
        thumbSize={THUMB_SIZE}
        onPress={NavigateToImage}
        onLongPress={(it) => HandleAttachmentDeleteModal(it, true)}
        logTag="CustLibrary"
        headerContainerStyle={styles.compactHeaderContainer}
      />
    );
    return (
      <View ref={tourRef ?? undefined} collapsable={false}>{content}</View>
    );
  }, [
    getTourRef,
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

  return (
    <View
      style={CustLibraryStyles.mainView}
      onLayout={e => {
        const w = e.nativeEvent.layout.width;
        if (w > 0 && Math.abs(w - measuredWidth) > 1) setMeasuredWidth(w);
      }}
    >
      <View style={CustLibraryStyles.subView} />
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
          windowSize={5}
          initialNumToRender={12}
          maxToRenderPerBatch={10}
          updateCellsBatchingPeriod={40}
          contentContainerStyle={{ paddingLeft: 0 }}
          extraData={availableWidth}
          testID={customer_test_ids.customer_library_refresh}
          accessibilityLabel={customer_test_ids.customer_library_refresh}
          refreshControl={
            isConnected ? (
              <RefreshControl refreshing={refreshing} onRefresh={onRefreshAttachments} />
            ) : undefined
          }
        />
      ) : (
        <Loader />
      )}
      {deleteModal && <AttachmentDeleteModal
        AttachmentCloseModal={AttachmentCloseModal}
        deleteModal={deleteModal}
        attachmentItem={attachmentItem}
        TotalAttachmentsFilter={(name) => removeAttachment(name, { updateIndex: true })}
        specificStepItem={attachmentItem?.reference_id}
        FromLibrary = {true}
      />}
      <Walkthrough
        tourId={CUST_LIBRARY_TOUR_ID}
        steps={CUST_LIBRARY_WALKTHROUGH_STEPS}
        ready={!loading}
        enabled={tourActive}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  compactHeaderContainer: {
    minHeight: 30,
    paddingVertical: 0,
  },
});

export default CustLibrary;
