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
import Colors from '../../utils/Colors';
import Header from '../../components/molecules/Header';
import { CommunicationsStyles } from '../communication/CommunicationStyles';
import { useFontSize } from '../../components/FontSizeContext';
import {
  increaseFontSize,
  increaseIconSize,
  IconSizes,
  FontsValues,
  FontsFamily,
} from '../../utils/Values';
import { ActivityIndicator } from 'react-native-paper';
import MemoryBoardNoteItem from '../memoryBoard/MemoryBoardNoteItem';
import db from '../../sqlDatabase/SqliteMainDb';
import { fetchSingeResultSet } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import MboardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import GalleryIcon from '../../assets/Images/GallerySvg.svg';
import FileIcon from '../../assets/Images/File.svg';
import TimeLogSvg from '../../assets/Images/TimeLog.svg';
import DailyTimeLog from '../Labors/DailyTimeLog';
import { buildWorkOrderSections, buildActivitySections } from './TimeLogGroupUtils';
import { WorkOrderTimeLogView, ActivityTimeLogView } from './TimeLogGroupedViews';
import { isDoc, isPdf, isText } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import FileViewer from 'react-native-file-viewer';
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
import { openPdfAttachment } from '../../components/molecules/AttachmentUtils';
import { LABORTIMESHEET } from '../../utils/constants';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import { getActivityLines } from '../../services/StatusChangeService';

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

  const { width } = useWindowDimensions();

  const CONTAINER_PADDING = 0;
  const MIN_ITEM_SIZE = 48;
  const itemsPerRow = Math.max(1, Math.floor((width - CONTAINER_PADDING) / MIN_ITEM_SIZE));
  const ITEM_SIZE = (width - CONTAINER_PADDING) / itemsPerRow;

  const iconSizeValue = increaseIconSize(24, iconSize);
  const THUMB_SIZE = increaseIconSize(IconSizes.SIZE50, iconSize);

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


  const getAllAttachments = useCallback(() => {
    const sponsor_id = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
    const { startDate, endDate } = getDateRange(getDateRelativeToToday(viewLimit));

    return new Promise((resolve) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT DISTINCT a.* FROM attachment a
           INNER JOIN attachment_link al ON (
             CAST(a.id AS INTEGER) = CAST(al.attachment_id AS INTEGER) OR
             CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT) OR
             a.id = al.attachment_id
           )
           INNER JOIN assignment asgn ON (
             CAST(asgn.work_order_id AS INTEGER) = CAST(al.reference_id AS INTEGER) OR
             CAST(asgn.work_order_id AS TEXT) = CAST(al.reference_id AS TEXT) OR
             asgn.work_order_id = al.reference_id
           )
           WHERE al.sponsor_id = ?
           AND asgn.technician_code = ?
           AND date(asgn.scheduled) BETWEEN date(?) AND date(?)
           AND (a.file_type LIKE 'image%'
             OR a.file_type LIKE 'video%'
             OR a.file_type LIKE 'signature%'
             OR a.file_type LIKE 'audio%')`,
          [String(sponsor_id), Tech_Id, startDate, endDate],
          (_, results) => {
            const gallery = [];
            for (let i = 0; i < results.rows.length; i++) {
              gallery.push(results.rows.item(i));
            }
            setgalleryAttachments(gallery);
          }
        );

        tx.executeSql(
          `SELECT DISTINCT a.* FROM attachment a
           INNER JOIN attachment_link al ON (
             CAST(a.id AS INTEGER) = CAST(al.attachment_id AS INTEGER) OR
             CAST(a.id AS TEXT) = CAST(al.attachment_id AS TEXT) OR
             a.id = al.attachment_id
           )
           INNER JOIN assignment asgn ON (
             CAST(asgn.work_order_id AS INTEGER) = CAST(al.reference_id AS INTEGER) OR
             CAST(asgn.work_order_id AS TEXT) = CAST(al.reference_id AS TEXT) OR
             asgn.work_order_id = al.reference_id
           )
           WHERE al.sponsor_id = ?
           AND asgn.technician_code = ?
           AND date(asgn.scheduled) BETWEEN date(?) AND date(?)
           AND (a.file_type LIKE 'application%'
             OR a.file_type LIKE 'text/plain%')`,
          [String(sponsor_id), Tech_Id, startDate, endDate],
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
      const viewLimit = useLoginDetailsStore.getState()?.[Strings.VIEWLIMIT];
      const { startDate, endDate } = getDateRange(getDateRelativeToToday(viewLimit));
      db.transaction(tx => {
        tx.executeSql(
          `SELECT *
           FROM recent_view
           WHERE user_id = ?
           AND sponsor_id = ?
           AND view_type = ?
           AND date(datetime(SUBSTR(modified_date,1,19), 'localtime')) BETWEEN ? AND ?
           ORDER BY recent_view_id DESC
           LIMIT 5`,
          [
            String(MathTruncHandler(user_id)),
            loggedInSponsor,
            10,
            startDate,
            endDate,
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
    const today = new Date().toISOString().split('T')[0];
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
      res = await getActivityLines(payload);
      setTimeLogData(res?.data)
      return;
    } else {
      return new Promise((resolve) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT al.*, wo.interface_number AS work_order_interface_number, wo.name AS work_order_name,
                  wf.workflow_name
             FROM timesheet al
             LEFT JOIN work_order wo ON CAST(wo.work_order_id AS TEXT) = CAST(al.work_order_id AS TEXT)
             LEFT JOIN work_order_workflow wow
               ON CAST(al.reference_type AS TEXT) = '101'
               AND CAST(wow.work_order_workflow_id AS TEXT) = CAST(al.reference_id AS TEXT)
             LEFT JOIN work_Flows wf ON CAST(wf.workflow_id AS TEXT) = CAST(wow.workflow_id AS TEXT)
             WHERE al.technician_code=? AND al.sponsor_id=? AND date(al.start_time) = ?`,
            [Tech_Id, sponsor_id, today],
            (_, results) => {
              const rows = [];
              for (let i = 0; i < results.rows.length; i++) {
                rows.push(results.rows.item(i));
              }
              console.log(rows,'ajsdhkjshadjasdkjah')
              setTimeLogData(rows);
              resolve();
            },
            (_, error) => {
              console.error('getDailyTimeLog error:', error);
              resolve();
              return false;
            }
          );
        });
      });
    }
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
    else if (isText(it.file_type) || isDoc(it?.file_type)) {
      FileViewer.open(it?.original_file_path || it?.original_path_url).catch(() => { });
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
          {galleryAttachments.map((item, index) => (
            <AttachmentListItem
              key={item.id ?? item.attachment_id ?? index}
              item={item}
              thumbSize={THUMB_SIZE}
              onPress={() => NavigateToImage(item, index, galleryAttachments)}
            />
          ))}
        </View>
      );
    }
    return (
      <View style={{ paddingHorizontal: scale(8), flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
        {galleryVisibleItems.map((item, index) => (
          <View key={item.id ?? item.attachment_id ?? index} style={Workorderstyles.mediaimageLeft}>
            <AttachmentGridThumb
              item={item}
              itemSize={ITEM_SIZE}
              showFileName
              onPress={() => NavigateToImage(item, index, galleryAttachments)}
              delayLongPress={300}
            />
          </View>
        ))}
        {galleryShowToggle && (
          <Pressable
            onPress={galleryToggle}
            style={{ justifyContent: 'flex-end', paddingHorizontal: scale(10), height: Workorderstyles.mediaImageStyle(iconSize).height }}
          >
            {galleryHasMore
              ? <Text style={styles.ellipsisText}>...</Text>
              : <Icon name={Strings.UPARROW} size={20} color={Colors.black2} style={Workorderstyles.imgLstIcon} />}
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
          {documentView.map((item, index) => (
            <AttachmentListItem
              key={item.id ?? item.attachment_id ?? index}
              item={item}
              thumbSize={THUMB_SIZE}
              onPress={() => NavigateToImage(item, index, documentView)}
            />
          ))}
        </View>
      );
    }
    return (
      <View style={{ paddingHorizontal: scale(8) }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
          {docsVisibleItems.map((item, index) => (
            <View key={item.id ?? item.attachment_id ?? index} style={Workorderstyles.mediaimageLeft}>
              <AttachmentGridThumb
                item={item}
                itemSize={ITEM_SIZE}
                showFileName
                onPress={() => NavigateToImage(item, index, documentView)}
                delayLongPress={300}
              />
            </View>
          ))}
          {docsShowToggle && (
            <Pressable
              onPress={docsToggle}
              style={{ justifyContent: 'center', alignItems: 'center', height: Workorderstyles.mediaImageStyle(iconSize).height, paddingHorizontal: scale(6) }}
            >
              {docsHasMore
                ? <Text style={styles.ellipsisText}>...</Text>
                : <Icon name={Strings.UPARROW} size={20} color={Colors.black2} style={Workorderstyles.imgLstIcon} />}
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

  const renderTimeLogItem = useCallback(() => (
    <View style={{ paddingHorizontal: scale(8), paddingBottom: scale(8), gap: scale(10) }}>
      <DailyTimeLog
        data={[...timeLogData].reverse()}
        showHeader={false}
        onPressArrow={() => {
          const first = timeLogData?.[0];
          navigation.navigate(LABORTIMESHEET, {
            sono: first?.work_order_id,
            assignmentId: first?.assignment_id,
            initialFilterType: "time",
          });
        }}
        onPressJob={(group) => {
          navigation.navigate(LABORTIMESHEET, {
            sono: group?.work_order_id,
            assignmentId: group?.entries?.[0]?.assignment_id,
            initialFilterType: "time",
          });
        }}
      />

      <WorkOrderTimeLogView
        title="Work Order"
        sections={[...workOrderTimeLogSections].reverse()}
        onPressWorkOrder={(wo) => {
          navigation.navigate(LABORTIMESHEET, {
            sono: wo?.work_order_id,
            assignmentId: wo?.workflows?.[0]?.dates?.[0]?.items?.[0]?.assignment_id,
            initialFilterType: "work_order",
          });
        }}
        onPressArrow={() => {
          const first = timeLogData?.[0];
          navigation.navigate(LABORTIMESHEET, {
            sono: first?.work_order_id,
            assignmentId: first?.assignment_id,
            initialFilterType: "work_order",
          });
        }}
      />

      <ActivityTimeLogView
        title="Activity"
        sections={[...activityTimeLogSections].reverse()}
        onPressWorkOrder={(wo) => {
          navigation.navigate(LABORTIMESHEET, {
            sono: wo?.work_order_id,
            assignmentId: wo?.dates?.[0]?.items?.[0]?.assignment_id,
            initialFilterType: "activities",
          });
        }}
        onPressArrow={() => {
          const first = timeLogData?.[0];
          navigation.navigate(LABORTIMESHEET, {
            sono: first?.work_order_id,
            assignmentId: first?.assignment_id,
            initialFilterType: "activities",
          });
        }}
      />
    </View>
  ), [timeLogData, workOrderTimeLogSections, activityTimeLogSections, navigation]);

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
  }, [expanded, memoryBoardNote, galleryAttachments, documentView, timeLogData]);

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
      } else if (item.sectionKey === 'timelog') {
        rightContent = (
          <Pressable style={styles.clockInBtn}>
            <Text style={styles.clockInText}>Clock In</Text>
            <Icon name="time-outline" size={20} color={Colors.black} />
          </Pressable>
        );
      }
      return (
        <AttachmentSectionHeader
          onPress={() => toggleSection(item.sectionKey)}
          renderIcon={() => <SectionIcon width={iconSizeValue} height={iconSizeValue} />}
          title={item.title}
          count={item.count > 0 ? item.count : undefined}
          containerStyle={{ backgroundColor: 'transparent', paddingHorizontal: 5 }}
          titleStyle={MediacenterStyles.typeText(fontSize)}
          rightContent={rightContent}
        />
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
  }, [toggleSection, iconSizeValue, fontSize, galleryViewMode, docsViewMode, renderMemoryItem, renderGalleryItem, renderDocumentItem, renderTimeLogItem]);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size={'small'} />
      </View>
    );
  }
  return (
    <View style={MediacenterStyles.mainView}>
      <Header
        IconWidth={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
        IconHeight={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
        headerText={Strings.FILEROOM}
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={increaseFontSize(FontsValues.SEMILARGE, fontSize)}
        navigation={navigation}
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
    </View>
  );
};
export default React.memo(Mediacenter);


const styles = StyleSheet.create({
  ellipsisText: {
    fontSize: 20,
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
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  },
});
