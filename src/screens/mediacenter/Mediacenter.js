import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  SectionList,
  Pressable,
  RefreshControl,
  Image,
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
import { getFileCategory, isDoc, isPdf, isText } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PDF, PDFCOMVIEW, PICK_MEDIA } from '../../utils/constants';
import FileViewer from 'react-native-file-viewer';
import Icon from 'react-native-vector-icons/Ionicons';
import { useFocusEffect } from '@react-navigation/native';
import { fileTypeMapping, getThumbnailSource, resolveImageSource } from '../../components/molecules/AttachmentUtils';
import { getDateRelativeToToday } from '../../services/AuthService';
import { getDateRange } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { useLoginDetailsStore } from '../../store/globalStore';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { moderateScale, scale } from '../../utils/Responsive';

const usePagination = (items, step = 10) => {
  const [limit, setLimit] = useState(step);
  const visibleItems = useMemo(() => items.slice(0, limit), [items, limit]);
  const hasMore = items.length > limit;
  const showToggle = items.length > step;

  const toggle = () => {
    if (hasMore) {
      setLimit(prev => prev + step);
    } else {
      setLimit(step);
    }
  };
  return { visibleItems, hasMore, showToggle, toggle };
};

const Mediacenter = ({ navigation }) => {

  const { fontSize, iconSize } = useFontSize();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = useState([]);
  const [galleryAttachments, setgalleryAttachments] = useState([]);
  const [documentView, setdocumentView] = useState([]);

  const [expanded, setExpanded] = useState({
    memory: true,
    gallery: true,
    docs: true,
  });

  const { width } = useWindowDimensions();

const CONTAINER_PADDING = 0; // paddingHorizontal:10 + 10
const MIN_ITEM_SIZE = 48; // your base size

const itemsPerRow = Math.floor((width - CONTAINER_PADDING) / MIN_ITEM_SIZE);

const ITEM_SIZE =
  (width - CONTAINER_PADDING) / itemsPerRow;

  const iconSizeValue = increaseIconSize(24, iconSize);

  const galleryPagination = usePagination(galleryAttachments, 10);
  const docsPagination = usePagination(documentView, 10);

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

useFocusEffect(
  useCallback(() => {
    getMemoryInfo();
    getAllAttachments();
  }, [getMemoryInfo, getAllAttachments])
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

  const onMediaCenterRefresh = async () => {
    setRefreshing(true);
    await getMemoryInfo();
    await getAllAttachments();
    setRefreshing(false);
  };


  const renderMemoryItem = useCallback(({ item }) => (
    <View style={{ justifyContent: 'center', alignItems: 'center' }}>
      <MemoryBoardNoteItem
        item={item}
        removeItem={removeItem}
        onRefresh={onRefresh}
      />
    </View>
  ), []);


  const showPdfFun = async data => {
    try {
      if (data.file_type.includes(PDF)) {
        SubNavigation({
          to: PDFCOMVIEW,
          navigation: navigation,
          params: {
            fileName: data?.file_name,
            filePath: data?.original_path_url,
            workorder: '',
            action: 'view',
          },
        });
      }
    } catch (err) { }
  };

  const NavigateToImage = (it, index, attachments) => {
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
      //This need to be discuss
      navigation.navigate("WoListImageScreen", {
        activeObject,
        workOrderAttachments: attachments,
        Index: activeIndex >= 0 ? activeIndex : index,
        handleImageIndex: () => { },
        // HandleAttachmentDeleteModal: () => { },
        // AttachmentCloseModal: () => { },
        // deleteModal: false,
        // attachmentItem: {},
        deleteAttachment: () => { },
        TotalAttachmentsFilter: () => { },
        screenName: "FileRoom",
        specificStepItem: null,
      });
    }
  };

 


const renderGalleryViewItem = useCallback(
  ({ item, index }) => {
    if (!item?.file_type) return null;

    const fileType = getFileCategory(item?.file_type);
    if (!fileType) return null;


    const handlePress = () => {
      NavigateToImage(item, index,galleryAttachments);
    };

    // const handleLongPress = () => {
    //   HandleAttachmentDeleteModal(item, true);
    // };

    const imageSource = resolveImageSource(item, fileType);
    const isSignature = item?.file_type?.toLowerCase() === 'signature';
    return (
      <View style={Workorderstyles.mediaimageLeft}>
        <Pressable
          onPress={handlePress}
          // onLongPress={handleLongPress}
          delayLongPress={300}
        >
          <Image
            source={imageSource}
             style={styles.excelandText(iconSize,ITEM_SIZE)}
            resizeMode={isSignature ? 'contain' : 'cover'}

          />
        </Pressable>
      </View>
    );
  },
  [ NavigateToImage]
);



  const renderDocumentViewItem = useCallback(
  ({ item, index }) => {
    if (!item) return null;
    const fileType = getFileCategory(item?.file_type);
    if (!fileType) return null;
    const isPdf = fileType === PICK_MEDIA.PDF;
    // const imageSource = isPdf
    //   ? fileTypeMapping[fileType]
    //   : getThumbnailSource(item, fileType);
         const imageSource = resolveImageSource(item, fileType);

    return (
      <View style={Workorderstyles.mediaimageLeft}>
        <Pressable
          onPress={() => NavigateToImage(item, index,documentView)}
          // onLongPress={() => HandleAttachmentDeleteModal(item, true)}
          delayLongPress={300}
        >
          <Image
            source={imageSource}
            style={styles.excelandText(iconSize,ITEM_SIZE)}
            resizeMode="cover"
          />
        </Pressable>
      </View>
    );
  },
  []
);




  const renderGalleryItem = () => (
    <View
      style={{
        paddingHorizontal: scale(8),
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'center',
      }}
    >
      {galleryPagination.visibleItems.map((item, index) =>
        renderGalleryViewItem({ item, index })
      )}

      {galleryPagination.showToggle && (
        <Pressable
          onPress={galleryPagination.toggle}
          style={{
            justifyContent: 'flex-end',
            paddingHorizontal: scale(10),
            height: Workorderstyles.mediaImageStyle(iconSize).height,
          }}
        >
          <Text
            style={{
              color: Colors.blue7,
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
            }}
          >
            {galleryPagination.hasMore ? <Text style={styles.ellipsisText}>...</Text> : <Icon
              name={Strings.UPARROW}
              size={20}
              color={Colors.black2}
              style={Workorderstyles.imgLstIcon}
            />}
          </Text>
        </Pressable>
      )}
    </View>
  );
const renderDocumentItem = () => (
  <View style={{ paddingHorizontal: scale(8) }}>

    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center' }}>
      
      {docsPagination.visibleItems.map((item, index) =>
        renderDocumentViewItem({ item, index })
      )}

      {docsPagination.showToggle && (
        <Pressable
          onPress={docsPagination.toggle}
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            height: Workorderstyles.mediaImageStyle(iconSize).height,
            paddingHorizontal: scale(6),
          }}
        >
          {docsPagination.hasMore ? (
            <Text style={styles.ellipsisText}>...</Text>
          ) : (
            <Icon
              name={Strings.UPARROW}
              size={20}
              color={Colors.black2}
              style={Workorderstyles.imgLstIcon}
            />
          )}
        </Pressable>
      )}

    </View>

  </View>
);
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

  const sections = useMemo(() => [
    {
      key: 'memory',
      title: 'Memory Board',
      icon: MboardIcon,
      data: expanded.memory ? memoryBoardNote : [],
      count: memoryBoardNote?.length,
    },
    {
      key: 'gallery',
      title: 'Gallery',
      icon: GalleryIcon,
      data: expanded.gallery ? [{}] : [],
      count: galleryAttachments?.length,
    },
    {
      key: 'docs',
      title: 'Documents',
      icon: FileIcon,
      data: expanded.docs ? [{}] : [],
        count: documentView?.length,
    },
  ], [expanded, memoryBoardNote, galleryAttachments, documentView]);

  const renderItem = ({ item, section }) => {
    switch (section.key) {
      case 'memory':
        return renderMemoryItem({ item });
      case 'gallery':
        return renderGalleryItem();
      case 'docs':
        return renderDocumentItem();
      default:
        return null;
    }
  };

  const getSectionTitle = (title, count) => {
  if (count > 0) {
    return `${title} (${count})`;
  }
  return title;
};

  const renderSectionHeader = ({ section }) => {
    const Icon = section.icon;
    return (
      <Pressable onPress={() => toggleSection(section.key)}>
        <View style={MediacenterStyles.MainIconsContainer}>
          <View style={MediacenterStyles.iconTxt}>
            <Icon width={iconSizeValue} height={iconSizeValue} />
            <Text style={MediacenterStyles.typeText(fontSize)}>
              {getSectionTitle(section.title, section.count)}
            </Text>
          </View>
        </View>
      </Pressable>
    );
  };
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
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => String(item?.id || index)}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        stickySectionHeadersEnabled={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onMediaCenterRefresh}
          />
        }
        initialNumToRender={5}
        maxToRenderPerBatch={5}
        windowSize={5}
        removeClippedSubviews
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

  excelandText: (size,ITEM_SIZE) => ({
    height: ITEM_SIZE,
    width: ITEM_SIZE,
    borderRadius: moderateScale(4),
  }),
});