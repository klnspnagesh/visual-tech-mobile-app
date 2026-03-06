import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  RefreshControl,
  Pressable
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import MediacenterStyles from './MediacenterStyles';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import Strings from '../../utils/Strings';
import FileViewer from 'react-native-file-viewer';
import {
  IconSizes,
  FontsValues,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import { getWorkorderAttachments } from '../../services/WorkOrderService';
import { LibraryCategories } from '../../utils/Values';
import { WoListImageScreen } from '../workorder/modals/wolistimagemodal/WoListImageScreen';
import {
  DocumentPickerTabs,
  Mediacenter_values,
  PDFVIEW,
  PICK_MEDIA,
  WINDOWWIDTH,
} from '../../utils/constants';
import { SubNavigation } from '../../navigation/SubNavigation';
import Header from '../../components/molecules/Header';
import { CommunicationsStyles } from '../communication/CommunicationStyles';
import db from '../../sqlDatabase/SqliteMainDb';
import MemoryBoardNoteItem from '../memoryBoard/MemoryBoardNoteItem';
import { fetchSingeResultSet } from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import { useFontSize } from '../../components/FontSizeContext';
import MboardIcon from '../../assets/Images/BlueMemoryBoard.svg';
import ClipboardIcon from '../../assets/Images/clipboard.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { ActivityIndicator } from 'react-native-paper';
import { useLoginDetailsStore } from '../../store/globalStore';

const Mediacenter = ({ route, navigation }) => {
  const { fontSize, iconSize } = useFontSize();
  const isFocused = useIsFocused();
  const [pExpanded, setpExpanded] = React.useState(false);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [wExpanded, setwExpanded] = React.useState(false);
  const [dExpanded, setdExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
 
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState('');
 
  const [memoryBoardNote, setmemoryBoardNote] = React.useState([]);
  const [refreshing, setRefreshing] = useState(false);
 
  const funExpand = item => {
    switch (item) {
      case LibraryCategories.PHOTOS:
        setpExpanded(!pExpanded);
        break;
      case LibraryCategories.GALLERY:
        setGalleryExpanded(!GalleryExpanded);
        break;
      case Mediacenter_values.WORKORDERHIST:
        setwExpanded(!wExpanded);
        break;
      default:
        break;
    }
  };
 
  const showPdfFun = async data => {
    const res = await getWorkorderAttachments(
      data.id,
      data.workorder_step_id,
      data.workorder_workflow_id,
      data.customer_id,
      data.workorder_id,
      data.equipment_id,
      data.created_by,
    );
    if (res.success) {
      if (res.data.file_type.includes(DocumentPickerTabs.PDF)) {
        SubNavigation({
          to: PDFVIEW,
          params: {
            uri: res.data?.attachment,
            file_type: res.data?.file_type,
          },
          navigation: navigation,
        });
      } else {
        FileViewer.open(res.data.attachment)
          .then(() => { })
          .catch(error => { });
      }
    }
  };
 
const getMemoryInfo = React.useCallback(async () => {
  try {
    const user_id = useLoginDetailsStore.getState()?.[Strings.USER_ID];
    const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
    const today = new Date().toISOString().substring(0, 10);

    setLoading(true);

    db.transaction(tx => {
      tx.executeSql(
        `
        SELECT *
        FROM recent_view
        WHERE user_id = ?
          AND sponsor_id = ?
          AND view_type = ?
          AND SUBSTR(modified_date, 1, 10) = ?
        ORDER BY recent_view_id DESC
        LIMIT 5
        `,
        [
          String(MathTruncHandler(user_id)),
          loggedInSponsor,
          10,
          today,
        ],
        async (_, results) => {
          try {
            const memoryNoteData = [];

            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }


            if (memoryNoteData.length === 0) {
              setmemoryBoardNote([]);
              return;
            }

            const res = await fetchSingeResultSet(memoryNoteData);
            setmemoryBoardNote(res);
          } catch (err) {
            console.error('SQL success callback error:', err);
          } finally {
            setLoading(false);
          }
        },
        (_, error) => {
          console.error('SQL execution error:', error);
          setLoading(false);
        }
      );
    });
  } catch (err) {
    console.error('getMemoryInfo error:', err);
    setLoading(false);
  }
}, []);
 
 
  useFocusEffect(
    React.useCallback(() => {
      // if (memoryBoardNote?.length === 0) {
        getMemoryInfo();
      // }
    }, [getMemoryInfo]),
  );
 
  function chunkArray(arr, size) {
    const chunkedArr = [];
    let index = 0;
    while (index < arr.length) {
      const chunk = arr.slice(index, index + size);
      chunkedArr.push(chunk);
      index += size;
    }
    return chunkedArr;
  }
 
  const NavigateToImage = (it, index) => {
    if (it.file_type?.startsWith(PICK_MEDIA.APPLICATION)) {
      showPdfFun(it);
    } else {
      setImageModalVisible(true);
      setImageindex(index);
      SetWoImage(it);
      setGalleryAttachments(galleryAttachments);
    }
  };
 
  const handleImageIndex = activeIndex => {
    setImageindex(activeIndex);
    SetWoImage(galleryAttachments[activeIndex]);
    setGalleryAttachments(galleryAttachments);
  };
 
  const removeItem = (woId, recentViewId) => {
    setmemoryBoardNote(prevNotes => {
      return prevNotes.filter(
        note =>
          MathTruncHandler(note.recent_view_id) !==
          MathTruncHandler(recentViewId) ||
          MathTruncHandler(note.work_order_id) !== MathTruncHandler(woId),
      );
    });
  };
 
  const onMediaCenterRefresh = () => {
    setRefreshing(true);
    getMemoryInfo();
    setRefreshing(false);
  };
 
  const onRefresh = async editedNote => {
    setmemoryBoardNote(prevNotes =>
      prevNotes.map(note =>
        MathTruncHandler(note.recent_view_id) ===
          MathTruncHandler(editedNote.recent_view_id)
          ? { ...note, ...editedNote }
          : note,
      ),
    );
  };
 
  const iconSizeValue = increaseIconSize(24, iconSize);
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

     {loading ? <View style={{flex:1,justifyContent:'center',alignItems:'center'}}><ActivityIndicator size={'small'}/></View>:
   <ScrollView
        keyboardShouldPersistTaps="always"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onMediaCenterRefresh}
          />
        }>
          

        <Collapse
          isExpanded={GalleryExpanded}
          onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
          <CollapseHeader>
            <Pressable
              onPress={() => funExpand(LibraryCategories.GALLERY)}>
              <View style={MediacenterStyles.MainIconsContainer}>
                <View style={MediacenterStyles.iconTxt}>
                  <MboardIcon width={iconSizeValue} height={iconSizeValue} />
                  <Text style={MediacenterStyles.typeText(fontSize)}>
                    Memory Board
                  </Text>
                </View>
              </View>
            </Pressable>
          </CollapseHeader>
 
          <CollapseBody>
            {memoryBoardNote?.length > 0 ? (
              <View style={{ flex: 1, alignItems: 'center' }}>
                {memoryBoardNote?.map((item, index) => (
                  <MemoryBoardNoteItem
                    key={index}
                    item={item}
                    removeItem={removeItem}
                    onRefresh={onRefresh}
                  />
                ))}
              </View>
            ) : (
              <View
                style={{
                  flex: 1,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginTop: (WINDOWWIDTH * 80) / 100,
                }}>
                <Text>No Memory Board data</Text>
              </View>
            )}
          </CollapseBody>
        </Collapse>
 
        <View style={MediacenterStyles.bottomLineTop} />
      </ScrollView>
          }
      {ImageModalVisible && <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        workOrderAttachments={galleryAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />}
      <View style={MediacenterStyles.bottomLine} />
    </View>
  );
};
 
export default Mediacenter;
 
const styles = StyleSheet.create({
  documentSubView: { paddingHorizontal: 3 },
  documentView: { paddingHorizontal: 3 },
  gallerySubView: { paddingHorizontal: 4 },
  galleryView: { paddingHorizontal: 4 },
});