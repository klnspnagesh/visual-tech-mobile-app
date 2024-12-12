import React, {useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MediacenterStyles from './MediacenterStyles';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';

import Strings from '../../utils/Strings';
import FileViewer from 'react-native-file-viewer';
import {
  IconSizes,
  IconNames,
  FontsValues,
  FontsFamily,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Loader from '../../utils/Loader';
import {
  getPreviousWoList,
  getWorkorderAttachments,
} from '../../services/WorkOrderService';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {LibraryCategories} from '../../utils/Values';
import {workorderListAsync} from '../../services/AuthService';
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
import Workorderstyles from '../workorder/workorder/WorkorderStyles';
import moment from 'moment';
import {
  DocumentPickerTabs,
  FilterDate,
  Mediacenter_values,
  PDFVIEW,
  PICK_MEDIA,
  ViewType,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import Header from '../../components/molecules/Header';
import {CommunicationsStyles} from '../communication/CommunicationStyles';
import WoListAttachments from '../workorder/workorder/WoListAttachments';
import WorkorderList from '../workorder/workorder/WorkorderList';
import db from '../../sqlDatabase/SqliteMainDb';
import MemoryBoardNoteItem from '../memoryBoard/MemoryBoardNoteItem';
import {fetchSingeResultSet} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
import { SafeAreaView } from 'react-native-safe-area-context';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';

const Mediacenter = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const isFocused = useIsFocused();
  const [pExpanded, setpExpanded] = React.useState(false);
  const [GalleryExpanded, setGalleryExpanded] = React.useState(true);
  const [wExpanded, setwExpanded] = React.useState(false);
  const [dExpanded, setdExpanded] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  // const {memoryBoardNote, setmemoryBoardNote} = useTabData();
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [imageindex, setImageindex] = React.useState(0);
  const [galleryAttachments, setGalleryAttachments] = React.useState('');
  const [docAttachments, setDocAttachments] = React.useState('');
  const [imageViewExpanded, setimageViewExpanded] = React.useState(false);
  const [docViewExpanded, setdocViewExpanded] = React.useState(false);
  const [singeEntity, setSingeEntity] = React.useState([]);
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
          .then(() => {})
          .catch(error => {});
      }
    }
  };

  const getMemoryInfo = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view',
        [],
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteData = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteData.push(results.rows.item(i));
            }

            // Filter memoryNoteData to remove items with reference_type equal to 100
            // const filteredData = memoryNoteData.filter(
            //   item => item.reference_type !== 100,
            // );
            setLoading(true);
            const filteredData = memoryNoteData;

            let res = await fetchSingeResultSet(filteredData);

            // setSingeEntity(res);

            setmemoryBoardNote(res);
            setLoading(false);
          } else {
            // Handle case when there are no results
          }
        },
        (_, error) => {
          // Handle SQL error
        },
      );
    });
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (memoryBoardNote?.length === 0) {
        getMemoryInfo();
      }
    }, [getMemoryInfo]),
  );

  // React.useEffect(() => {
  //   getMemoryInfo();
  // }, [getMemoryInfo]);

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
          // note.view_type !== viewType ||
          // note.reference_id !== referenceId ||
          // note.reference_type !== referenceType ||
          note.recent_view_id !== recentViewId || note.work_order_id !== woId,
      );
    });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await getMemoryInfo();

    setRefreshing(false);
  };

  return (
    <SafeAreaView style={MediacenterStyles.mainView}>
      <Header
        IconWidth={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
        IconHeight={increaseIconSize(IconSizes.SEMILARGE, iconSize)}
        headerText={Strings.FILEROOM}
        headerStyle={CommunicationsStyles.headerStyle}
        textColor={Colors.shadow}
        textSize={increaseFontSize(FontsValues.SEMILARGE, fontSize)}
        navigation={navigation}
      />
      {/* <View style={MediacenterStyles.subView} /> */}
      {/* {!loading ? ( */}

      <ScrollView
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        <Collapse
          isExpanded={GalleryExpanded}
          onToggle={isExpanded => setGalleryExpanded(isExpanded)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => funExpand(LibraryCategories.GALLERY)}>
              <View style={MediacenterStyles.MainIconsContainer}>
                <View style={MediacenterStyles.iconTxt}>
                  <Image
                    source={require('../../assets/Images/MBoardBlue.png')}
                    style={MediacenterStyles.forwardIcon(iconSize)}
                  />
                  <Text style={MediacenterStyles.typeText(fontSize)}>
                    Memory Board
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>

          <CollapseBody>
            {/* {loading && memoryBoardNote?.length === 0 ? (
              <View>
                <WorkOrderSkeleton />
              </View>
            ) :  */}
            {memoryBoardNote?.length > 0 ? (
              <View style={{flex: 1, alignItems: 'center'}}>
                {memoryBoardNote?.map((item, index) => (
                  <MemoryBoardNoteItem
                    key={index}
                    item={item}
                    removeItem={removeItem}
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

          {/* <CollapseBody>
            {loading === false ? (
              memoryBoardNote.length > 0 ? (
                <View style={{flex: 1, alignItems: 'center'}}>
                  {memoryBoardNote?.map((item, index) => (
                    <MemoryBoardNoteItem
                      key={index}
                      item={item}
                      removeItem={removeItem}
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
              )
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
          </CollapseBody> */}
        </Collapse>
        {/*
          <Collapse
            isExpanded={dExpanded}
            onToggle={isExpanded => setdExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.DOCS)}>
                <View style={MediacenterStyles.MainIconsContainer}>
                  <View style={MediacenterStyles.iconTxt}>
                    <Image
                      source={require('../../assets/Images/DocumentLib.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {Strings.DOCUMENTS} ({docAttachments?.length})
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop}>
                {dExpanded && (
                  <View style={Workorderstyles.imagesView}>
                    {docAttachments?.length > 0 && (
                      <View style={Workorderstyles.apiImage}>
                        {docAttachments.map((docitem, index) => (
                          <View style={styles.documentView} key={index}>
                            <TouchableOpacity
                              onPress={() => NavigateToImage(docitem, index)}>
                              <WoListAttachments
                                key={docitem}
                                data={docitem}
                                navigation={navigation}
                              />
                            </TouchableOpacity>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                )}
                {docViewExpanded && docAttachments.length > 6 && (
                  <View style={Workorderstyles.expandimagetagView}>
                    {chunkArray(docAttachments?.slice(6), 6).map(
                      (chunk, rowIndex) => (
                        <View
                          key={rowIndex}
                          style={Workorderstyles.secondimgExpanded}>
                          {chunk.map((docitem, index) => (
                            <View style={styles.documentSubView} key={index}>
                              <TouchableOpacity
                                onPress={() => NavigateToImage(docitem, index)}>
                                <WoListAttachments
                                  key={docitem}
                                  data={docitem}
                                  navigation={navigation}
                                />
                              </TouchableOpacity>
                            </View>
                          ))}
                        </View>
                      ),
                    )}
                    {docViewExpanded === true && (
                      <TouchableOpacity
                        onPress={() => setdocViewExpanded(false)}
                        style={Workorderstyles.newView}>
                        <Icon
                          name={Mediacenter_values.chevron_up_outline}
                          size={IconSizes.MEDIUM}
                          color={Colors.black2}
                          style={Workorderstyles.imgLstIcon}
                        />
                      </TouchableOpacity>
                    )}
                  </View>
                )}
              </View>
            </CollapseBody>
          </Collapse>
 
          <Collapse
            isExpanded={wExpanded}
            onToggle={isExpanded => setwExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(Mediacenter_values.WORKORDERHIST)}>
                <View style={MediacenterStyles.MainIconsContainer}>
                  <View style={MediacenterStyles.iconTxt}>
                    <Image
                      source={require('../../assets/Images/DocumentLib.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {Mediacenter_values.Work_Order_History} (
                      {historyOfWos?.length})
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody>
              <View style={Workorderstyles.newViewTop2}>
                {loading === false ? (
                  <WorkorderList
                    workorderList={historyOfWos}
                    params={{...route?.params, cookies: true}}
                    navigation={navigation}
                  />
                ) : (
                  <Loader />
                )}
              </View>
            </CollapseBody>
          </Collapse>
 
          <Collapse
            isExpanded={!pExpanded}
            onToggle={isExpanded => setpExpanded(isExpanded)}>
            <CollapseHeader>
              <TouchableOpacity
                onPress={() => funExpand(LibraryCategories.PHOTOS)}
                style={MediacenterStyles.innerView}>
                <View style={MediacenterStyles.MainIconsContainer}>
                  <View style={MediacenterStyles.iconTxt}>
                    <Image
                      source={require('../../assets/Images/recent.png')}
                      style={MediacenterStyles.forwardIcon}
                    />
                    <Text style={MediacenterStyles.typeText}>
                      {Strings.RECENTLYVIEWD}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            </CollapseHeader>
            <CollapseBody />
          </Collapse> */}

        <View style={MediacenterStyles.bottomLineTop} />
      </ScrollView>
      {/* ) : (
        <Loader />
      )} */}
      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        workOrderAttachments={galleryAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        handleImageIndex={handleImageIndex}
      />
      <View style={MediacenterStyles.bottomLine} />
    </SafeAreaView>
  );
};

export default Mediacenter;

const styles = StyleSheet.create({
  documentSubView: {paddingHorizontal: 3},
  documentView: {paddingHorizontal: 3},
  gallerySubView: {paddingHorizontal: 4},
  galleryView: {paddingHorizontal: 4},
});
