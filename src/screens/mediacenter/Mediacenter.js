import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  SectionList,
  Pressable,
  RefreshControl,
  Image,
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
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import MboardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import GalleryIcon from '../../assets/Images/GallerySvg.svg';
import PdfIcon from '../../assets/Images/pdfimg.jpg';
import FileIcon from '../../assets/Images/File.svg';
import { isAudio, isDoc, isImage, isPdf, isText, isVideo } from '../workorder/workorder/workOrderUtils/WorkOrderUtils';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import { SubNavigation } from '../../navigation/SubNavigation';
import { PDF, PDFCOMVIEW } from '../../utils/constants';
import FileViewer from 'react-native-file-viewer';
import { useFocusEffect } from '@react-navigation/native';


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

  const iconSizeValue = increaseIconSize(24, iconSize);

  const galleryPagination = usePagination(galleryAttachments, 10);
  const docsPagination = usePagination(documentView, 10);

  const toggleSection = useCallback((key) => {
    setExpanded(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  }, []);


const getAllAttachments = useCallback(async () => {
  db.transaction(tx => {

    // Gallery (images, videos etc. but NOT application or text)
    tx.executeSql(
      `SELECT * FROM attachment 
       WHERE file_type NOT LIKE 'application%' 
       AND file_type NOT LIKE 'text%' 
       ORDER BY created_date DESC`,
      [],
      (_, results) => {
        const gallery = [];

        for (let i = 0; i < results.rows.length; i++) {
          gallery.push(results.rows.item(i));
        }

        console.log(gallery, 'galleryAttachments');
        setgalleryAttachments(gallery);
      }
    );

    // Documents (application + text)
    tx.executeSql(
      `SELECT * FROM attachment 
       WHERE file_type LIKE 'application%' 
       OR file_type LIKE 'text%' 
       ORDER BY created_date DESC`,
      [],
      (_, results) => {
        const docs = [];

        for (let i = 0; i < results.rows.length; i++) {
          docs.push(results.rows.item(i));
        }

        console.log(docs, 'documentAttachments');
        setdocumentView(docs);
      }
    );

  });
}, []);

  const getMemoryInfo = useCallback(async () => {
    try {
      const user_id = await getUserFromStorageAsync(Strings.USER_ID);
      const loggedInSponsor = await getUserFromStorageAsync(Strings.SPONSOR);
      const today = new Date().toISOString().substring(0, 10);
      db.transaction(tx => {
        tx.executeSql(
          `SELECT *
           FROM recent_view
           WHERE user_id = ?
           AND sponsor_id = ?
           AND view_type = ?
           AND SUBSTR(modified_date,1,10)=?
           ORDER BY recent_view_id DESC
           LIMIT 5`,
          [
            String(MathTruncHandler(user_id)),
            loggedInSponsor,
            10,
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
            console.log(res,'ajsdjasdjasg')
            setmemoryBoardNote(res);
            setLoading(false);
          },
          (_, error) => {
            console.log(error);
            setLoading(false);
          }
        );
      });

    } catch (err) {
      console.log(err);
      setLoading(false);
    }
  }, []);


  useFocusEffect(
  useCallback(() => {
    getMemoryInfo();
    getAllAttachments();
  }, [getMemoryInfo, getAllAttachments])
);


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
            fileName: data?.attachment_name,
            filePath: data?.original_file_path,
            workorder: '',
            action: 'view',
          },
        });
      }
    } catch (err) { }
  };


  const renderGalleryViewItem = useCallback(({ item, index }) => {
    if (!item) return null;

    const uri = `file://${item?.path_url}`;
    let source = null;

    if (isImage(item?.file_type)) {
      source = { uri };
    } else if (isVideo(item?.file_type)) {
      source = require('../../assets/Images/videoimage.png');
    } else if (isAudio(item?.file_type)) {
      source = require('../../assets/Images/audio.png');
    } else {
      return null;
    }

    return (
      <View key={item?.id || index} style={{ padding: 5 }}>
        <Image
          source={source}
          style={Workorderstyles.mediaImageStyle(iconSize)}
          resizeMode="cover"
        />
      </View>
    );
  }, []);



  const renderDocumentViewItem = ({ item, index }) => {
    if (!item?.file_type) return null;
    if (item.file_type.includes('application/pdf')) {
      return (
        <View key={item.id || index} style={{ padding: 5 }}>
          <Image
            source={PdfIcon}
            style={Workorderstyles.mediaImageStyle(iconSize)}
          />
        </View>
      );
    }
        if (item.file_type.includes('text')) {
      return (
        <View key={item.id || index} style={{ padding: 5 }}>
          <Image
            source={require('../../assets/Images/Notes.png')}
            style={Workorderstyles.mediaImageStyle(iconSize)}
          />
        </View>
      );
    }
    return null;
  };


  const renderGalleryItem = () => (
    <View
      style={{
        paddingHorizontal: 10,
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
            paddingHorizontal: 10,
            height: Workorderstyles.mediaImageStyle(iconSize).height,
          }}
        >
          <Text
            style={{
              color: Colors.blue7,
              textDecorationLine: 'underline',
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
            }}
          >
            {galleryPagination.hasMore ? 'Show More' : 'Show Less'}
          </Text>
        </Pressable>
      )}
    </View>
  );
  const renderDocumentItem = () => (
    <View style={{ paddingHorizontal: 10 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {docsPagination.visibleItems.map((item, index) =>
          renderDocumentViewItem({ item, index })
        )}
      </View>

      {docsPagination.showToggle && (
        <Pressable
          onPress={docsPagination.toggle}
          style={{
            justifyContent: 'flex-end',
            paddingHorizontal: 10,
            height: Workorderstyles.mediaImageStyle(iconSize).height,
          }}
        >
          <Text style={{ color: Colors.blue7 }}>
            {docsPagination.hasMore ? 'Show More' : 'Show Less'}
          </Text>
        </Pressable>
      )}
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
    },
    {
      key: 'gallery',
      title: 'Gallery',
      icon: GalleryIcon,
      data: expanded.gallery ? [{}] : [],
    },
    {
      key: 'docs',
      title: 'Documents',
      icon: FileIcon,
      data: expanded.docs ? [{}] : [],
    },
  ], [expanded, memoryBoardNote]);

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

  const renderSectionHeader = ({ section }) => {
    const Icon = section.icon;
    return (
      <Pressable onPress={() => toggleSection(section.key)}>
        <View style={MediacenterStyles.MainIconsContainer}>
          <View style={MediacenterStyles.iconTxt}>
            <Icon width={iconSizeValue} height={iconSizeValue} />
            <Text style={MediacenterStyles.typeText(fontSize)}>
              {section.title}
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