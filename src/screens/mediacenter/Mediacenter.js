import React, { useState, useCallback, useMemo, useEffect } from 'react';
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
import { notesTagsTypes } from '../../utils/constants';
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
import { getActivityLines } from '../../services/StatusChangeService';
import { media_center_test_ids } from '../../utils/AutomationTestId';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { MEDIA_CENTER_TOUR_ID, MEDIA_CENTER_WALKTHROUGH_STEPS } from './MediacenterWalkthrough';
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

const Mediacenter = ({ navigation }) => {

  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = useState([]);
  const [galleryAttachments, setgalleryAttachments] = useState([]);
  const [documentView, setdocumentView] = useState([]);
  const [timeLogData, setTimeLogData] = useState([]);

  const [expanded, setExpanded] = useState({
    memory: true,
    gallery: true,
    docs: true,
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
      return { memory: next, gallery: next, docs: next, timelog: next };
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

  useFocusEffect(
    useCallback(() => {
      setExpanded(prev => ({ ...prev, timelog: true }));
      getMemoryInfo();
      getAllAttachments();
      getDailyTimeLog();
    }, [getMemoryInfo, getAllAttachments, getDailyTimeLog])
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
    setRefreshing(false);
  }, [getMemoryInfo, getAllAttachments, getDailyTimeLog]);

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

    result.push({ type: 'header', key: 'timelog_header', sectionKey: 'timelog', title: 'Daily Time Log', icon: TimeLogSvg });
    if (expanded.timelog) {
      result.push({ type: 'timelog', key: 'timelog_content' });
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

    return result;
  }, [expanded, memoryBoardNote, galleryAttachments, documentView]);

  const overrideItemLayout = useCallback((layout, item) => {
    if (item.type === 'header') {
      layout.span = 1;
      layout.size = 44;
    } else if (item.type === 'memory') {
      layout.span = 1;
      layout.size = 100;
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
      //  else if (item.sectionKey === 'timelog') {
      //   rightContent = (
      //     <Pressable style={styles.clockInBtn}>
      //       <Text style={styles.clockInText}>Clock In</Text>
      //       <Icon name="time-outline" size={theme.iconSize.sm} color={Colors.black} />
      //     </Pressable>
      //   );
      // }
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
      default:
        return null;
    }
  }, [toggleSection, iconSizeValue, fontSize, galleryViewMode, docsViewMode, renderMemoryItem, renderGalleryItem, renderDocumentItem, renderTimeLogItem, sectionTourRefs]);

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
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onMediaCenterRefresh}
          />
        }
      />
      <View style={MediacenterStyles.bottomLine} />
      <Walkthrough
        tourId={MEDIA_CENTER_TOUR_ID}
        steps={MEDIA_CENTER_WALKTHROUGH_STEPS}
        ready={!loading}
      />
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
});
