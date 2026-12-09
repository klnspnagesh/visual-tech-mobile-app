import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Pressable,
  RefreshControl,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import MediacenterStyles from './MediacenterStyles';
import Strings from '../../utils/Strings';
import { notesTagsTypes, TIME_LOG_VIEW_PERMISSION } from '../../utils/constants';
import { getRolePermission, useRolePermission } from '../../utils/rolePermissions';
import Colors from '../../utils/Colors';
import Header from '../../components/molecules/Header';
import { CommunicationsStyles } from '../communication/CommunicationStyles';
import { useFontSize } from '../../components/FontSizeContext';
import {theme} from '../../theme';

import { ActivityIndicator } from 'react-native-paper';
import MemoryBoardNoteItem from '../memoryBoard/MemoryBoardNoteItem';
import db from '../../sqlDatabase/SqliteMainDb';
import { fetchSingeResultSet } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import MboardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import GalleryIcon from '../../assets/Images/GallerySvg.svg';
import FileIcon from '../../assets/Images/File.svg';
import TimeLogSvg from '../../assets/Images/TimeLog.svg';
import { buildWorkOrderSections, buildActivitySections } from './TimeLogGroupUtils';
import { TimeLogCards } from '../Labors/DailyTimeLog';
import { isInAppPreviewFile, isPdf, isViewableDocument } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { getDateRelativeToToday } from '../../services/AuthService';
import { getDateRange } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useLoginDetailsStore } from '../../store/globalStore';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { scale } from '../../utils/Responsive';
import { FlashList } from '@shopify/flash-list';
import AttachmentSectionHeader from '../../components/molecules/AttachmentSectionHeader';
import ViewToggle from '../../components/molecules/ViewToggle';
import { AttachmentListItem, AttachmentGridThumb } from '../../components/molecules/AttachmentListGridView';
import { getFilePreviewErrorMessage, openDocumentAttachment, openFilePreview, openPdfAttachment } from '../../components/molecules/AttachmentUtils';
import { showGlobalToast } from '../../utils/GlobalToast';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import useIsConnected from '../../components/atoms/useIsConnected';
import { getActivityLines } from '../../services/StatusChangeService';
import { media_center_test_ids } from '../../utils/AutomationTestId';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { MEDIA_CENTER_TOUR_ID, MEDIA_CENTER_WALKTHROUGH_STEPS } from './MediacenterWalkthrough';
import ProfileMenuWalkthrough from '../../components/organisms/walkthrough/ProfileMenuWalkthrough';
import RecentIcon from '../../assets/Images/RecentOutline.svg';
// Calendar date filter on Recently Viewed Work Orders.
import CalendarIcon from '../../assets/Images/calendarFilled.svg';
// import moment from 'moment'; // only the removed date label used it
import WoCalendarModal from '../workorder/modals/calendarmodal/WoCalendarModal';
import { getRecentViewWorkOrders } from '../../services/RecentViewService';
import RecentWorkOrderRow, { LUNCH_REFERENCE_TYPE } from './RecentWorkOrderRow';
import { useSubscribedPackagesStore } from '../../store/globalStore';
import { TOP_TABS_NAVIGATION } from '../../utils/constants';
import { SubNavigation } from '../../navigation/SubNavigation';
import { fetchDetails } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import {
  buildStoredWorkOrderParams,
  findStoredAssignmentKey,
} from '../workorder/workorder/workOrderUtils/StoredWorkOrderNav';

// Page size of "Recently Viewed Work Orders" - the web File Room's default.
const RECENT_WO_PAGE_SIZE = 10;
// Fix #1: wrap toggle in useCallback so the returned reference is stable
const usePagination = (items, step = 10) => {
  const [limit, setLimit] = useState(step);
  const visibleItems = useMemo(() => items.slice(0, limit), [items, limit]);
  const hasMore = items.length > limit;
  const showToggle = items.length > step;
  const toggle = useCallback(() => {
    setLimit(prev => (prev < items.length ? prev + step : step));
  }, [items.length, step]);
  return { visibleItems, hasMore, showToggle, toggle };
};

// Fix #3: defined outside component — no closure deps, never recreated
const getItemType = (item) => (item.type === 'header' ? 'header' : item.type);


const getTodayAssignedWorkOrderIds = (techId, today) =>
  new Promise(resolve => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT work_order_id FROM assignment WHERE technician_code = ? AND date(scheduled) = date(?)',
        [techId, today],
        (_, results) => {
          const ids = new Set();
          for (let i = 0; i < results.rows.length; i++) {
            ids.add(String(MathTruncHandler(results.rows.item(i).work_order_id)));
          }
          resolve(ids);
        },
        () => {
          resolve(new Set());
          return true;
        },
      );
    });
  });


const idVariants = value => {
  const key = value === null || value === undefined ? '' : String(value).replace(/\.0+$/, '');
  return key && key !== '0' ? [key, `${key}.0`] : [];
};

// The device's copy of a recently viewed work order (this technician's assignment first), or null.
const findLocalRecentWorkOrder = (row, techId) =>
  new Promise(resolve => {
    const numbers = idVariants(row?.work_order_interface_number);
    const ids = idVariants(row?.work_order_id);
    const clauses = [
      numbers.length && `wo.interface_number IN (${numbers.map(() => '?').join(',')})`,
      ids.length && `wo.work_order_id IN (${ids.map(() => '?').join(',')})`,
    ].filter(Boolean);
    if (!clauses.length) {
      resolve(null);
      return;
    }
    db.transaction(tx => {
      tx.executeSql(
        `SELECT wo.work_order_id, wo.customer_id, wo.interface_number, asgn.assignment_id
         FROM work_order wo
         INNER JOIN assignment asgn ON asgn.work_order_id = wo.work_order_id
         WHERE ${clauses.join(' OR ')}
         ORDER BY CASE WHEN asgn.technician_code = ? THEN 0 ELSE 1 END, asgn.scheduled DESC
         LIMIT 1`,
        [...numbers, ...ids, techId],
        (_, results) => resolve(results.rows.length ? results.rows.item(0) : null),
        () => {
          resolve(null);
          return true;
        },
      );
    });
  });

const Mediacenter = ({ navigation }) => {

  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = useState([]);
  const [galleryAttachments, setgalleryAttachments] = useState([]);
  const [documentView, setdocumentView] = useState([]);
  const [timeLogData, setTimeLogData] = useState([]);
  // Daily Time Log group: same key as web's File Room (workOrders.details.timeLog.view).
  const canViewTimeLog = useRolePermission(TIME_LOG_VIEW_PERMISSION);
  const [recentWorkOrders, setRecentWorkOrders] = useState([]);
  const [recentTotal, setRecentTotal] = useState(0);
  const [recentPage, setRecentPage] = useState(1);
  const [recentHasMore, setRecentHasMore] = useState(false);
  const [recentLoading, setRecentLoading] = useState(true);
  const [recentLoadingMore, setRecentLoadingMore] = useState(false);
  // Only the latest recent-work-order request may write the list (a refresh
  // while the next page is loading drops the slower reply).
  const recentRequestRef = useRef(0);
  // onEndReached can fire again before recentLoadingMore state lands; this ref
  // keeps it to one next-page request at a time.
  const recentLoadingMoreRef = useRef(false);

  const [expanded, setExpanded] = useState({
    memory: true,
    gallery: true,
    docs: true,
    recent: true,
    timelog: true,
  });
  const [galleryViewMode, setGalleryViewMode] = useState('grid');
  const [docsViewMode, setDocsViewMode] = useState('grid');

  // Page tour targets: one per section header, keyed by its sectionKey.
  const timelogTourRef = useWalkthroughTarget(MEDIA_CENTER_TOUR_ID, 'timelog');
  const memoryTourRef = useWalkthroughTarget(MEDIA_CENTER_TOUR_ID, 'memory');
  const galleryTourRef = useWalkthroughTarget(MEDIA_CENTER_TOUR_ID, 'gallery');
  const docsTourRef = useWalkthroughTarget(MEDIA_CENTER_TOUR_ID, 'docs');
  const sectionTourRefs = useMemo(
    () => ({ timelog: timelogTourRef, memory: memoryTourRef, gallery: galleryTourRef, docs: docsTourRef }),
    [timelogTourRef, memoryTourRef, galleryTourRef, docsTourRef],
  );

  const { width } = useWindowDimensions();

  const CONTAINER_PADDING = 0;
  const MIN_ITEM_SIZE = 48;
  const itemsPerRow = Math.max(1, Math.floor((width - CONTAINER_PADDING) / MIN_ITEM_SIZE));
  const ITEM_SIZE = (width - CONTAINER_PADDING) / itemsPerRow;

  const iconSizeValue = 24;
  const THUMB_SIZE = theme.iconSize.px50;

  // Fix #1: destructure individual stable values instead of passing the object as a dep
  const {
    visibleItems: galleryVisibleItems,
    hasMore: galleryHasMore,
    showToggle: galleryShowToggle,
    toggle: galleryToggle,
  } = usePagination(galleryAttachments, 10);

  const {
    visibleItems: docsVisibleItems,
    hasMore: docsHasMore,
    showToggle: docsShowToggle,
    toggle: docsToggle,
  } = usePagination(documentView, 10);

  const toggleSection = useCallback((key) => {
    setExpanded(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);

  const toggleAllSections = useCallback(() => {
    setExpanded(prev => {
      const next = !Object.values(prev).every(Boolean);
      return { memory: next, gallery: next, docs: next, recent: next, timelog: next };
    });
  }, []);

  const getAllAttachments = useCallback(() => {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
    const { startDate, endDate } = getDateRange(getDateRelativeToToday(viewLimit));

    const linkToWorkOrder = `
      SELECT al.attachment_id, al.reference_id AS wo_id, al.sponsor_id
        FROM attachment_link al
       WHERE CAST(al.reference_type AS INTEGER) = ${notesTagsTypes.work_order}
      UNION ALL
      SELECT al.attachment_id, st.work_order_id AS wo_id, al.sponsor_id
        FROM attachment_link al
        JOIN work_order_workflow_step st
          ON REPLACE(CAST(st.work_order_workflow_step_id AS TEXT), '.0', '')
           = REPLACE(CAST(al.reference_id AS TEXT), '.0', '')
       WHERE CAST(al.reference_type AS INTEGER) = ${notesTagsTypes.work_order_step}
      UNION ALL
      SELECT al.attachment_id, we.work_order_id AS wo_id, al.sponsor_id
        FROM attachment_link al
        JOIN work_order_equipment we
          ON REPLACE(CAST(we.equipment_id AS TEXT), '.0', '')
           = REPLACE(CAST(al.reference_id AS TEXT), '.0', '')
       WHERE CAST(al.reference_type AS INTEGER) = ${notesTagsTypes.equipment}
    `;

    const buildQuery = fileTypeClause => `
      SELECT DISTINCT a.* FROM attachment a
      INNER JOIN (${linkToWorkOrder}) al
        ON REPLACE(CAST(a.id AS TEXT), '.0', '')
         = REPLACE(CAST(al.attachment_id AS TEXT), '.0', '')
      INNER JOIN assignment asgn
        ON REPLACE(CAST(asgn.work_order_id AS TEXT), '.0', '')
         = REPLACE(CAST(al.wo_id AS TEXT), '.0', '')
      WHERE al.sponsor_id = ?
      AND asgn.technician_code = ?
      AND date(asgn.scheduled) BETWEEN date(?) AND date(?)
      AND ${fileTypeClause}
      AND a.file_type NOT LIKE 'signature%'
    `;

    const params = [String(sponsor_id), Tech_Id, startDate, endDate];

    return new Promise((resolve) => {
      db.transaction(tx => {
        tx.executeSql(
          buildQuery(`(a.file_type LIKE 'image%'
             OR a.file_type LIKE 'video%'
             OR a.file_type LIKE 'audio%')`),
          params,
          (_, results) => {
            const gallery = [];
            for (let i = 0; i < results.rows.length; i++) {
              gallery.push(results.rows.item(i));
            }
            setgalleryAttachments(gallery);
          }
        );

        tx.executeSql(
          buildQuery(`(a.file_type LIKE 'application%'
             OR a.file_type LIKE 'text/plain%')`),
          params,
          (_, results) => {
            const docs = [];
            for (let i = 0; i < results.rows.length; i++) {
              docs.push(results.rows.item(i));
            }
            setdocumentView(docs);
          }
        );
      }, null, resolve);
    });
  }, []);

  const getMemoryInfo = useCallback(async () => {
    try {
      const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
      const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
      const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const today = getDateRange('today').startDate; // local date, as the work order list uses
      db.transaction(tx => {
        tx.executeSql(
          `SELECT DISTINCT rv.*
           FROM recent_view rv
           INNER JOIN assignment asgn ON (
             CAST(asgn.work_order_id AS INTEGER) = CAST(rv.work_order_id AS INTEGER) OR
             CAST(asgn.work_order_id AS TEXT) = CAST(rv.work_order_id AS TEXT) OR
             asgn.work_order_id = rv.work_order_id
           )
           WHERE rv.user_id = ?
           AND rv.sponsor_id = ?
           AND rv.view_type = ?
           AND asgn.technician_code = ?
           AND date(asgn.scheduled) = date(?)
           ORDER BY rv.recent_view_id DESC
           LIMIT 5`,
          [
            String(MathTruncHandler(user_id)),
            loggedInSponsor,
            10,
            Tech_Id,
            today,
          ],
          async (_, results) => {
            const memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }
            if (memoryNoteData.length === 0) {
              setmemoryBoardNote([]);
              setLoading(false);
              return;
            }
            const res = await fetchSingeResultSet(memoryNoteData);
            setmemoryBoardNote(res);
            setLoading(false);
          },
          (_, error) => {
            console.error(error);
            setLoading(false);
          }
        );
      });

    } catch (err) {
      console.error(err);
      setLoading(false);
    }
  }, []);

  const getDailyTimeLog = useCallback(async () => {
    // No time log permission: the section is hidden, so skip the activity-lines call.
    if (!getRolePermission(TIME_LOG_VIEW_PERMISSION)) {
      setTimeLogData([]);
      return;
    }
    const network = await InternetConnectionCheck();
    const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const today = getDateRange('today').startDate; // local date, as the work order list uses
     let payload = {}
          payload = {
            TechnicianCode: String(Tech_Id),
            SponsorId: sponsor_id,
            WorkOrderId: 0,
            FromDate: new Date().toISOString(),
            ToDate: new Date().toISOString(),
            // HasActivity: true,
          }
    let res = [];
    if (network) {
      try {
        res = await getActivityLines(payload);
      } catch (error) {
        console.error(error);
        setTimeLogData([]);
        return;
      }
      const todayWorkOrderIds = await getTodayAssignedWorkOrderIds(Tech_Id, today);
      // iOS stores numeric ids as "91610.0" in the local DB; normalise both sides
      const scopedData = (res?.data ?? []).filter(item =>
        todayWorkOrderIds.has(String(MathTruncHandler(item?.work_order_id))),
      );
      setTimeLogData(scopedData);
      return;
    }
    else {setTimeLogData([])}
  }, []);

  // Dates picked from the Recently Viewed calendar - the work order list's WoCalendarModal,
  // 'YYYY-MM-DD' strings ([] = all dates). The ref feeds the request so getRecentWorkOrders
  // stays stable; the state shows the selection in the header.
  const [recentDates, setRecentDates] = useState([]);
  const recentDatesRef = useRef([]);
  const [recentCalendarVisible, setRecentCalendarVisible] = useState(false);

  // Same paged list as the web File Room. Online only, like the Daily Time Log:
  // the views are recorded and kept on the server. page > 1 appends (scrolled to the end).
  const getRecentWorkOrders = useCallback(async (page = 1) => {
    const requestSeq = ++recentRequestRef.current;
    const isFirstPage = page === 1;
    const network = await InternetConnectionCheck();
    if (!network) {
      if (isFirstPage && requestSeq === recentRequestRef.current) {
        setRecentWorkOrders([]);
        setRecentTotal(0);
        setRecentPage(1);
        setRecentHasMore(false);
        setRecentLoading(false);
      }
      return;
    }
    if (!isFirstPage) setRecentLoadingMore(true);
    try {
      // Per-date requests (one TechDate each, replies merged) - replaced by the Dates payload below.
      // // The endpoint filters on one TechDate ('' = every date), so each selected date is
      // // its own request for this page, newest date first, and the replies are merged.
      // // Nothing can have been viewed on a future date, so those dates are never sent (the
      // // endpoint ignores TechDate and would return the whole list); only future dates = no rows.
      // const pickedDates = recentDatesRef.current;
      // const today = moment().format('YYYY-MM-DD');
      // const pastDates = pickedDates.filter(date => date <= today);
      // if (pickedDates.length && !pastDates.length) {
      //   if (requestSeq !== recentRequestRef.current) return;
      //   setRecentWorkOrders([]);
      //   setRecentTotal(0);
      //   setRecentPage(1);
      //   setRecentHasMore(false);
      //   return;
      // }
      // const techDates = pickedDates.length ? [...pastDates].sort().reverse() : [''];
      // const replies = await Promise.all(
      //   techDates.map(techDate =>
      //     getRecentViewWorkOrders({
      //       TechnicianCode: String(useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? ''),
      //       TechDate: techDate,
      //       SponsorId: String(useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? ''),
      //       Page: page,
      //       PageSize: RECENT_WO_PAGE_SIZE,
      //     }),
      //   ),
      // );
      // const okReplies = replies.filter(res => res?.success);
      // if (requestSeq !== recentRequestRef.current || !okReplies.length) return;
      // let rows = [];
      // let total = 0;
      // okReplies.forEach(res => {
      //   const dateRows = Array.isArray(res?.data) ? res.data : [];
      //   const dateTotal = Number(res?.total_count ?? res?.total_records) || 0;
      //   rows = rows.concat(dateRows);
      //   total += dateTotal;
      // });
      // rows = rows.slice(0, RECENT_WO_PAGE_SIZE);

      // Dates picked in the calendar: one request with every date ('YYYY-MM-DD'), as
      // { SponsorId, Dates, Page, PageSize }. No dates: the list for every date -
      // strings, as the web sends them (its session storage returns strings); the
      // middleware does not bind a JSON number to SponsorId there.
      const pickedDates = recentDatesRef.current;
      const sponsorId = useLoginDetailsStore.getState()?.[Strings.SPONSOR] ?? '';
      const payload = pickedDates.length
        ? {
            SponsorId: Number(sponsorId),
            Dates: [...pickedDates].sort(),
            Page: page,
            PageSize: RECENT_WO_PAGE_SIZE,
          }
        : {
            TechnicianCode: String(useLoginDetailsStore.getState()?.[Strings.TECH_ID] ?? ''),
            TechDate: '',
            SponsorId: String(sponsorId),
            Page: page,
            PageSize: RECENT_WO_PAGE_SIZE,
          };
      const res = await getRecentViewWorkOrders(payload);
      if (requestSeq !== recentRequestRef.current || !res?.success) return;
      const rows = (Array.isArray(res?.data) ? res.data : []).slice(0, RECENT_WO_PAGE_SIZE);
      const total = Number(res?.total_count ?? res?.total_records) || 0;
      setRecentWorkOrders(prev => (isFirstPage ? rows : [...prev, ...rows]));
      // Only the top RECENT_WO_PAGE_SIZE (10) records are shown: the list and the count stop there.
      setRecentTotal(Math.min(total, RECENT_WO_PAGE_SIZE));
      setRecentPage(page);
      // Top 10 only: no next page, so scrolling to the end doesn't load more.
      setRecentHasMore(false);
    } catch (error) {
      console.error(error);
    } finally {
      if (isFirstPage) setRecentLoading(false);
      else setRecentLoadingMore(false);
    }
  }, []);

  const loadMoreRecentWorkOrders = useCallback(async () => {
    if (recentLoadingMoreRef.current) return;
    recentLoadingMoreRef.current = true;
    try {
      await getRecentWorkOrders(recentPage + 1);
    } finally {
      recentLoadingMoreRef.current = false;
    }
  }, [getRecentWorkOrders, recentPage]);

  // Recently Viewed lives on the server, so the section is shown only while online.
  const isConnected = useIsConnected();
  // Coming back online reloads it (the focus load found no network); the first
  // run is skipped because the focus effect below already loads it.
  const wasConnectedRef = useRef(isConnected);
  useEffect(() => {
    if (isConnected && !wasConnectedRef.current) getRecentWorkOrders();
    wasConnectedRef.current = isConnected;
  }, [isConnected, getRecentWorkOrders]);

  // New dates (or clearing them) reload the list from page 1.
  const applyRecentDates = useCallback(async (dates = []) => {
    recentDatesRef.current = dates;
    setRecentDates(dates);
    setRecentCalendarVisible(false);
    setRecentLoading(true);
    await getRecentWorkOrders(1);
  }, [getRecentWorkOrders]);

  const openRecentCalendar = useCallback(() => setRecentCalendarVisible(true), []);
  const closeRecentCalendar = useCallback(() => setRecentCalendarVisible(false), []);
  // Clear (x) removed from the header.
  // const clearRecentDates = useCallback(() => applyRecentDates([]), [applyRecentDates]);

  // Recently Viewed is the last section, so reaching the end of the list loads its next page.
  const onListEndReached = useCallback(() => {
    if (!isConnected || !expanded.recent || recentLoading || !recentHasMore) return;
    loadMoreRecentWorkOrders();
  }, [isConnected, expanded.recent, recentLoading, recentHasMore, loadMoreRecentWorkOrders]);

  useFocusEffect(
    useCallback(() => {
      setExpanded(prev => ({ ...prev, timelog: true }));
      getMemoryInfo();
      getAllAttachments();
      getDailyTimeLog();
      getRecentWorkOrders();
    }, [getMemoryInfo, getAllAttachments, getDailyTimeLog, getRecentWorkOrders])
  );

  const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();

  useEffect(() => {
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
    if (!fetchFlag || !workOrderData) return;

    try {
      const record = Array.isArray(workOrderData) ? workOrderData?.[0] : workOrderData;
      const first = Array.isArray(record) ? record?.[0] : record;
      const table = first?.tableName;
      const operation = first?.operation;

      if (table === 'attachment' && (operation === 'INSERT' || operation === 'DELETE')) {
        getAllAttachments();
      }
    } catch (error) {
      console.error('Error processing socket update in Mediacenter:', error);
    } finally {
      resetFlagForSocketRender();
    }
  }, [getFlagForSocketRender, getAllAttachments, resetFlagForSocketRender]);

  // Fix #2: memoize so RefreshControl doesn't re-render on every parent render
  const onMediaCenterRefresh = useCallback(async () => {
    setRefreshing(true);
    await getMemoryInfo();
    await getAllAttachments();
    await getDailyTimeLog();
    await getRecentWorkOrders();
    setRefreshing(false);
  }, [getMemoryInfo, getAllAttachments, getDailyTimeLog, getRecentWorkOrders]);

  // Fix #5: moved removeItem/onRefresh above renderMemoryItem and added to deps
  const removeItem = useCallback((woId, recentViewId) => {
    setmemoryBoardNote(prev =>
      prev.filter(note =>
        String(MathTruncHandler(note.recent_view_id)) !==
        String(MathTruncHandler(recentViewId)) ||
        String(MathTruncHandler(note.work_order_id)) !==
        String(MathTruncHandler(woId))
      )
    );
  }, []);

  const onRefresh = useCallback((editedNote) => {
    setmemoryBoardNote(prev =>
      prev.map(note =>
        String(MathTruncHandler(note.recent_view_id)) ===
          String(MathTruncHandler(editedNote.recent_view_id))
          ? { ...note, ...editedNote }
          : note
      )
    );
  }, []);

  const renderMemoryItem = useCallback(({ item }) => (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <MemoryBoardNoteItem
        item={item}
        removeItem={removeItem}
        onRefresh={onRefresh}
      />
    </View>
  ), [removeItem, onRefresh]);

  // One open at a time: the lookups are async, so a double tap would open the work order twice.
  const openingRecentRef = useRef(false);

  // Opens a recently viewed work order's details when the device has it - from the work order
  // store (same params as WoCard), else from the local DB like GlobalSearch. Otherwise nothing.
  const openRecentWorkOrder = useCallback(async row => {
    if (openingRecentRef.current || row?.reference_type === LUNCH_REFERENCE_TYPE) return;
    openingRecentRef.current = true;
    try {
      const match = { work_order_id: row?.work_order_id, interface_number: row?.work_order_interface_number };
      let assignmentKey = findStoredAssignmentKey(match);
      if (!assignmentKey) {
        const local = await findLocalRecentWorkOrder(row, useLoginDetailsStore.getState()?.[Strings.TECH_ID]);
        if (!local) return;
        const navWoData = await fetchDetails(
          local.work_order_id,
          local.customer_id,
          local.interface_number,
          '',
          local.assignment_id,
          null,
        );
        if (!navWoData) return;
        await useWorkOrderListStore.getState().addAssignmentWithDetails(navWoData);
        assignmentKey = findStoredAssignmentKey({ ...match, assignments: [{ assignment_id: local.assignment_id }] });
        if (!assignmentKey) return;
      }
      const params = await buildStoredWorkOrderParams(
        assignmentKey,
        useSubscribedPackagesStore.getState().subscribedPackages,
      );
      SubNavigation({
        to: TOP_TABS_NAVIGATION,
        params: { ...params, screen: Strings.DETAILS, from_screen: 'FileRoom' },
        navigation,
      });
    } catch (error) {
      console.error('[Mediacenter] openRecentWorkOrder failed:', error);
    } finally {
      openingRecentRef.current = false;
    }
  }, [navigation]);

  const showPdfFun = useCallback(data => {
    openPdfAttachment(navigation, data);
  }, [navigation]);

  const NavigateToImage = useCallback((it, index, attachments) => {
    const activeIndex = attachments.findIndex(
      x => x.path_url === it.path_url
    );

    const activeObject = attachments[activeIndex >= 0 ? activeIndex : index];

    if (isPdf(it.file_type)) {
      showPdfFun(it);
    }
    else if (isInAppPreviewFile(it?.file_type, it?.attachment_name ?? it?.file_name ?? it?.filename)) {
      openFilePreview(navigation, it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    }
    else if (isViewableDocument(it?.file_type)) {
      openDocumentAttachment(it, (reason) => showGlobalToast(getFilePreviewErrorMessage(reason)));
    }
    else {
      navigation.navigate("WoListImageScreen", {
        activeObject,
        workOrderAttachments: attachments,
        Index: activeIndex >= 0 ? activeIndex : index,
        handleImageIndex: () => { },
        deleteAttachment: () => { },
        TotalAttachmentsFilter: () => { },
        screenName: "FileRoom",
        specificStepItem: null,
      });
    }
  }, [navigation, showPdfFun]);

  // Fix #1 + #4: use destructured stable values as deps; add missing iconSize dep
  const renderGalleryItem = useCallback(() => {
    if (galleryViewMode === 'list') {
      return (
        <View>
          {galleryAttachments.map((item, index) => {
            const galleryKey = item.id ?? item.attachment_id ?? index;
            return (
              <AttachmentListItem
                key={galleryKey}
                testID={media_center_test_ids.media_center_gallery_item(galleryKey)}
                item={item}
                thumbSize={THUMB_SIZE}
                onPress={() => NavigateToImage(item, index, galleryAttachments)}
              />
            );
          })}
        </View>
      );
    }
    return (
      <View style={{ paddingHorizontal: scale(8), flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        {galleryVisibleItems.map((item, index) => {
          const galleryKey = item.id ?? item.attachment_id ?? index;
          return (
            <View key={galleryKey} style={Workorderstyles.mediaimageLeft}>
              <AttachmentGridThumb
                testID={media_center_test_ids.media_center_gallery_item(galleryKey)}
                item={item}
                itemSize={ITEM_SIZE}
                showFileName
                onPress={() => NavigateToImage(item, index, galleryAttachments)}
                delayLongPress={300}
              />
            </View>
          );
        })}
        {galleryShowToggle && (
          <Pressable
            testID={media_center_test_ids.media_center_gallery_toggle}
            accessible={true}
            accessibilityLabel={media_center_test_ids.media_center_gallery_toggle}
            onPress={galleryToggle}
            style={{ justifyContent: 'flex-end', paddingHorizontal: scale(10), height: Workorderstyles.mediaImageStyle(iconSize).height }}
          >
            {galleryHasMore
              ? <Text style={styles.ellipsisText} allowFontScaling={false}>...</Text>
              : <Icon name={Strings.UPARROW} size={theme.iconSize.sm} color={Colors.black2} style={Workorderstyles.imgLstIcon} />}
          </Pressable>
        )}
      </View>
    );
  }, [galleryViewMode, galleryVisibleItems, galleryHasMore, galleryShowToggle, galleryToggle, THUMB_SIZE, ITEM_SIZE, NavigateToImage, galleryAttachments, iconSize]);

  // Fix #1 + #4: use destructured stable values as deps; add missing iconSize dep
  const renderDocumentItem = useCallback(() => {
    if (docsViewMode === 'list') {
      return (
        <View>
          {documentView.map((item, index) => {
            const docKey = item.id ?? item.attachment_id ?? index;
            return (
              <AttachmentListItem
                key={docKey}
                testID={media_center_test_ids.media_center_docs_item(docKey)}
                item={item}
                thumbSize={THUMB_SIZE}
                onPress={() => NavigateToImage(item, index, documentView)}
              />
            );
          })}
        </View>
      );
    }
    return (
      <View style={{ paddingHorizontal: scale(8) }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
          {docsVisibleItems.map((item, index) => {
            const docKey = item.id ?? item.attachment_id ?? index;
            return (
              <View key={docKey} style={Workorderstyles.mediaimageLeft}>
                <AttachmentGridThumb
                  testID={media_center_test_ids.media_center_docs_item(docKey)}
                  item={item}
                  itemSize={ITEM_SIZE}
                  showFileName
                  onPress={() => NavigateToImage(item, index, documentView)}
                  delayLongPress={300}
                />
              </View>
            );
          })}
          {docsShowToggle && (
            <Pressable
              testID={media_center_test_ids.media_center_docs_toggle}
              accessible={true}
              accessibilityLabel={media_center_test_ids.media_center_docs_toggle}
              onPress={docsToggle}
              style={{ justifyContent: 'center', alignItems: 'center', height: Workorderstyles.mediaImageStyle(iconSize).height, paddingHorizontal: scale(6) }}
            >
              {docsHasMore
                ? <Text style={styles.ellipsisText} allowFontScaling={false}>...</Text>
                : <Icon name={Strings.UPARROW} size={theme.iconSize.sm} color={Colors.black2} style={Workorderstyles.imgLstIcon} />}
            </Pressable>
          )}
        </View>
      </View>
    );
  }, [docsViewMode, docsVisibleItems, docsHasMore, docsShowToggle, docsToggle, THUMB_SIZE, ITEM_SIZE, NavigateToImage, documentView, iconSize]);

  const workOrderTimeLogSections = useMemo(
    () => buildWorkOrderSections(timeLogData || []),
    [timeLogData]
  );
  const activityTimeLogSections = useMemo(
    () => buildActivitySections(timeLogData || []),
    [timeLogData]
  );

  const timeLogDataSlice = useMemo(() => [...(timeLogData || [])].reverse().slice(0, 5), [timeLogData]);
  const woTimeLogSlice = useMemo(() => [...(workOrderTimeLogSections || [])].reverse().slice(0, 5), [workOrderTimeLogSections]);
  const activityTimeLogSlice = useMemo(() => [...(activityTimeLogSections || [])].reverse().slice(0, 5), [activityTimeLogSections]);

  const renderTimeLogItem = useCallback(() => (
    <TimeLogCards
      timeLogData={timeLogDataSlice}
      woSections={woTimeLogSlice}
      activitySections={activityTimeLogSlice}
      navigation={navigation}
    />
  ), [timeLogDataSlice, woTimeLogSlice, activityTimeLogSlice, navigation]);

  const listData = useMemo(() => {
    const result = [];

    if (canViewTimeLog) {
      result.push({ type: 'header', key: 'timelog_header', sectionKey: 'timelog', title: 'Daily Time Log', icon: TimeLogSvg });
      if (expanded.timelog) {
        result.push({ type: 'timelog', key: 'timelog_content' });
      }
    }

    result.push({ type: 'header', key: 'memory_header', sectionKey: 'memory', title: 'Memory Board', icon: MboardIcon, count: memoryBoardNote?.length });
    if (expanded.memory) {
      memoryBoardNote.forEach((item, index) => {
        result.push({ type: 'memory', key: `memory_${item?.id ?? index}`, item, index });
      });
    }

    result.push({ type: 'header', key: 'gallery_header', sectionKey: 'gallery', title: 'Gallery', icon: GalleryIcon, count: galleryAttachments?.length });
    if (expanded.gallery) {
      result.push({ type: 'gallery', key: 'gallery_content' });
    }

    result.push({ type: 'header', key: 'docs_header', sectionKey: 'docs', title: 'Documents', icon: FileIcon, count: documentView?.length });
    if (expanded.docs) {
      result.push({ type: 'docs', key: 'docs_content' });
    }

    // After Documents, as on the web File Room. Online only: hidden while offline.
    if (isConnected) {
      result.push({
        type: 'header',
        key: 'recent_header',
        sectionKey: 'recent',
        title: Strings.RECENTLYVIEWED_WOS,
        icon: RecentIcon,
        count: recentTotal || recentWorkOrders?.length,
      });
    }
    if (isConnected && expanded.recent) {
      if (recentLoading) {
        result.push({ type: 'recent_loading', key: 'recent_loading' });
      } else if (recentWorkOrders.length === 0) {
        result.push({ type: 'recent_empty', key: 'recent_empty' });
      } else {
        recentWorkOrders.forEach((item, index) => {
          result.push({ type: 'recent', key: `recent_${item?.recent_view_id ?? item?.work_order_id}_${index}`, item });
        });
        if (recentHasMore) {
          result.push({ type: 'recent_more', key: 'recent_more' });
        }
      }
    }

    return result;
  }, [expanded, memoryBoardNote, galleryAttachments, documentView, recentWorkOrders, recentTotal, recentHasMore, recentLoading, isConnected, canViewTimeLog]);

  const overrideItemLayout = useCallback((layout, item) => {
    if (item.type === 'header') {
      layout.span = 1;
      layout.size = 44;
    } else if (item.type === 'memory') {
      layout.span = 1;
      layout.size = 100;
    } else if (item.type === 'recent') {
      layout.span = 1;
      layout.size = 80;
    } else if (item.type === 'recent_more' || item.type === 'recent_empty' || item.type === 'recent_loading') {
      layout.span = 1;
      layout.size = 44;
    } else {
      layout.span = 1;
      layout.size = ITEM_SIZE * 2;
    }
  }, [ITEM_SIZE]);

  const renderItem = useCallback(({ item }) => {
    if (item.type === 'header') {
      const SectionIcon = item.icon;
      const isGallery = item.sectionKey === 'gallery';
      const isDocs = item.sectionKey === 'docs';
      const sectionViewMode = isGallery ? galleryViewMode : docsViewMode;
      const setSectionViewMode = isGallery ? setGalleryViewMode : setDocsViewMode;
      let rightContent;
      if ((isGallery || isDocs) && item.count > 0) {
        rightContent = <ViewToggle viewMode={sectionViewMode} onChangeMode={setSectionViewMode} />;
      }
      else if (item.sectionKey === 'recent') {
        // Calendar at the header's edge: filters Recently Viewed by the dates picked in the
        // work order list's calendar.
        rightContent = (
          <View style={styles.recentDateRow}>
            {/* Picked date label and clear (x) - removed from the header.
            {recentDates.length ? (
              <>
                <Text style={styles.recentDateText}>
                  {recentDates.length === 1
                    ? moment(recentDates[0], 'YYYY-MM-DD').format('MM/DD/YYYY')
                    : `${recentDates.length} dates`}
                </Text>
                <Pressable
                  testID={media_center_test_ids.media_center_recent_wo_date_clear}
                  accessible={true}
                  accessibilityLabel={media_center_test_ids.media_center_recent_wo_date_clear}
                  hitSlop={8}
                  onPress={clearRecentDates}>
                  <Icon name="close-circle" size={iconSizeValue} color={Colors.gray6} />
                </Pressable>
              </>
            ) : null}
            */}
            <Pressable
              testID={media_center_test_ids.media_center_recent_wo_calendar}
              accessible={true}
              accessibilityLabel={media_center_test_ids.media_center_recent_wo_calendar}
              style={styles.recentCalendarBtn}
              hitSlop={8}
              onPress={openRecentCalendar}>
              <CalendarIcon width={iconSizeValue} height={iconSizeValue} />
            </Pressable>
          </View>
        );
      }

      // The wrapper takes the header's flex: 1, so the header lays out as before.
      return (
        <View ref={sectionTourRefs[item.sectionKey]} collapsable={false} style={styles.sectionTourWrap}>
          <AttachmentSectionHeader
            testID={media_center_test_ids.media_center_section_toggle(item.sectionKey)}
            onPress={() => toggleSection(item.sectionKey)}
            renderIcon={() => <SectionIcon width={iconSizeValue} height={iconSizeValue} />}
            title={item.title}
            count={item.count > 0 ? item.count : undefined}
            containerStyle={{ backgroundColor: 'transparent', paddingLeft: 5, paddingRight: 5, paddingVertical: 2, minHeight: 34 }}
            iconWrapStyle={{ width: iconSizeValue, height: iconSizeValue }}
            titleStyle={MediacenterStyles.typeText(fontSize)}
            rightContent={rightContent}
          />
        </View>
      );
    }
    switch (item.type) {
      case 'memory':
        return renderMemoryItem({ item: item.item });
      case 'gallery':
        return renderGalleryItem();
      case 'docs':
        return renderDocumentItem();
      case 'timelog':
        return renderTimeLogItem();
      case 'recent':
        // OLD: return <RecentWorkOrderRow item={item.item} />;
        return <RecentWorkOrderRow item={item.item} onPress={openRecentWorkOrder} />;
      case 'recent_loading':
        return (
          <View style={styles.recentStatusRow}>
            <ActivityIndicator size={'small'} color={Colors.gray6} />
          </View>
        );
      case 'recent_empty':
        return (
          <View style={styles.recentStatusRow}>
            <Text testID={media_center_test_ids.media_center_recent_wo_empty} style={styles.recentStatusText}>
              {Strings.NO_DATA_FOUND}
            </Text>
          </View>
        );
      case 'recent_more':
        return (
          <View
            testID={media_center_test_ids.media_center_recent_wo_load_more}
            accessible={true}
            accessibilityLabel={media_center_test_ids.media_center_recent_wo_load_more}
            style={styles.recentStatusRow}
          >
            {recentLoadingMore ? <ActivityIndicator size={'small'} color={Colors.gray6} /> : null}
          </View>
        );
      default:
        return null;
    }
  }, [toggleSection, iconSizeValue, fontSize, galleryViewMode, docsViewMode, renderMemoryItem, renderGalleryItem, renderDocumentItem, renderTimeLogItem, sectionTourRefs, recentLoadingMore, openRecentWorkOrder, openRecentCalendar]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size={'small'} color={Colors.blue7} />
      </View>
    );
  }
  return (
    <View style={MediacenterStyles.mainView}>
      <Header
        IconWidth={theme.iconSize.px23}
        IconHeight={theme.iconSize.px23}
        headerText={Strings.FILEROOM}
        pageKey="fileRoom"
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={theme.fontSize.xl}
        navigation={navigation}
        onTitlePress={toggleAllSections}
        walkthroughTourId={MEDIA_CENTER_TOUR_ID}
      />
      <FlashList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item) => item.key}
        estimatedItemSize={100}
        overrideItemLayout={overrideItemLayout}
        getItemType={getItemType}
        onEndReached={onListEndReached}
        onEndReachedThreshold={0.5}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onMediaCenterRefresh}
          />
        }
      />
      <View style={MediacenterStyles.bottomLine} />
      {/* ProfileMenuWalkthrough: "Your menu" lists this user's settings drawer. */}
      <ProfileMenuWalkthrough
        tourId={MEDIA_CENTER_TOUR_ID}
        steps={MEDIA_CENTER_WALKTHROUGH_STEPS}
        ready={!loading}
      />
      {/* Same calendar as the work order list; mounted only while open, as it is there. */}
      {recentCalendarVisible && (
        <WoCalendarModal
          visible={recentCalendarVisible}
          initialDates={recentDates}
          onApply={applyRecentDates}
          onClose={closeRecentCalendar}
        />
      )}
    </View>
  );
};
export default React.memo(Mediacenter);

const styles = StyleSheet.create({
  sectionTourWrap: {
    flex: 1,
  },
  ellipsisText: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    marginTop: scale(4),
    color: 'black',
  },
  clockInBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: Colors.white,
    marginRight: 4,
  },
  clockInText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  recentDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
  },
  recentDateText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  recentCalendarBtn: {
    paddingHorizontal: scale(4),
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentStatusRow: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: scale(4),
  },
  recentStatusText: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  showMoreBtn: {
    minHeight: 32,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 4,
    backgroundColor: Colors.white,
  },
});
