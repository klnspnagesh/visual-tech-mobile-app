import React, {useState, useCallback, useEffect, useMemo} from 'react';
import {
  View,
  FlatList,
  Text,
  StyleSheet,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import {useFocusEffect, useIsFocused} from '@react-navigation/native';
import Strings from '../../utils/Strings';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import NotesStyles from '../notes/notesStyles';
import NotesItem from '../workorderdetails/NotesItem';
import Colors from '../../utils/Colors';
import {theme, useThemeColors} from '../../theme';
import EmptyListView from '../../components/molecules/EmptyListView';
import {
  SearchDimensions,
  NoteDifferentiation,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import NoteSearchHeaderModal from './modals/NoteSearchHeaderModal';
import {getStatusColor} from '../../utils/StatusColors';
import Search from '../workorder/search/Search';
import {getRolePermission} from '../../utils/rolePermissions';
import {useNodeText} from '../../Hooks/usePageNames';
import {getWorkFlowsAsync} from '../../services/WorkFlowService';
import {NOTES, TOP_TABS_NAVIGATION, WINDOWWIDTH, notesTagsTypes} from '../../utils/constants';
import NetInfo from '@react-native-community/netinfo';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../../components/FontSizeContext';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import AddEditNoteNewModal from './AddEditNoteNewModal';
import {useWebSocket} from '../WebSocket/WebSocketContext';
import ArrowIcon from '../../assets/Images/arrow.svg';
import AddIcon from '../../assets/Images/plus.svg';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useAssignmentNotes } from '../workorderdetails/WorkorderContainer/AssignSectionData/useAssignSplitData';
import { useWorkOrderListStore } from '../workorder/Store/WorkOrderListStore';
import { useLoginDetailsStore } from '../../store/globalStore';
import { notes_test_ids } from '../../utils/AutomationTestId';
import { MathTruncStringHandler } from '../../components/MathTruncHandler';
import useWoStepNotes, { compareNotesNewestFirst, stepNoteLabel } from './useWoStepNotes';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../components/organisms/walkthrough/walkthroughRegistry';
import { NOTES_TOUR_ID, NOTES_WALKTHROUGH_STEPS } from './NotesWalkthrough';

// Registers a note row as a page tour target. Each row needs its own hook (a
// tour ref holds one element), so the wrapper is a component; it is a plain
// block child of the list cell, so the row lays out as before.
const NoteTourTarget = ({ children }) => {
  const tourRef = useWalkthroughTarget(NOTES_TOUR_ID, 'note');
  return <View ref={tourRef} collapsable={false}>{children}</View>;
};

const noteMatchesSearch = (item, text) => {
  if (!text) return true;
  const query = text.toLowerCase();
  return [item?.[Strings.NOTE], item?.[Strings.TITLE], stepNoteLabel(item)].some(
    value => value != null && value.toString().toLowerCase().includes(query),
  );
};

const Notes = ({route, navigation}) => {
  const themeColors = useThemeColors();
  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const {
    sono,
    navigateTwoStop,
    custNo,
    customerName,
    selectedNoteId,
    action,
    EsLintIssue,
    custnotes,
    isCustomerNotes,
    isDetailsNotes,
    handleCustomerSelectedNoteId,
    assignmentId
  } = route.params;

  const canCreateNote = isCustomerNotes
    ? getRolePermission('customers.details.notes.create')
    : getRolePermission('workOrders.details.notes.create');
  const canViewNotes = isCustomerNotes
    ? getRolePermission('customers.details.notes.view')
    : getRolePermission('workOrders.details.notes.view');
  // Title follows the sponsor's name for the same notes node (e.g. "Dairy"), else "Notes".
  const nt = useNodeText();
  const notesTitle = nt(
    isCustomerNotes ? 'customers.details.notes' : 'workOrders.details.notes',
    'Notes',
  );

  // const {serviceOrderNotes, setServiceOrderNotes} = useTabData();
  const notesByIdMap = useAssignmentNotes(assignmentId);
  const upsertNotesById = useWorkOrderListStore(state => state.upsertNotesById);
  const deleteNoteById = useWorkOrderListStore(state => state.deleteNoteById);
  const prevStatus = useWorkOrderListStore(
    (state) => state.workOrdersById[assignmentId]?.status);

  const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();

  const {fontSize, iconSize} = useFontSize();
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;
  const [WoData, setWoData] = useState(null);
  const [loading, setLoading] = useState(false);

  const [notesSearchModalVisible, setNotesSearchModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState(0);

  const [search, setSearch] = React.useState('');
  const [noteList, setNoteList] = React.useState([]);
  const [noteListforFilter, setNoteListforFilter] = React.useState([]);
  const [id, setId] = React.useState(null);
  const [work_order_workflow_id, setWorkOrderWorkFlowId] = React.useState(0);
  const [workorder_step_id, setWorkOrderStepId] = React.useState(0);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);
  const isWorkOrderNotes = !isCustomerNotes && !custnotes;
  const { stepNotes } = useWoStepNotes(isWorkOrderNotes ? sono : null, !!canViewNotes && isWorkOrderNotes);
  const visibleStepNotes = useMemo(
    () => stepNotes.filter(item => noteMatchesSearch(item, search)),
    [stepNotes, search],
  );
  const displayedNotes = useMemo(() => {
    const merged = [...(noteList || []), ...visibleStepNotes];
    return merged.sort((a, b) => {
      if (custnotes) {
        const dateA = new Date(a.modified_date || a.created_date);
        const dateB = new Date(b.modified_date || b.created_date);
        return dateB - dateA;
      }
      return compareNotesNewestFirst(a, b);
    });
  }, [noteList, visibleStepNotes, custnotes]);
  const hasAnyNotes = noteListforFilter?.length > 0 || stepNotes.length > 0;

  const addTourRef = useWalkthroughTarget(NOTES_TOUR_ID, 'add');
  // The name only opens the customer from work order notes, with permission.
  const customerTourRef = useWalkthroughTarget(
    !isCustomerNotes && canViewCustomerDetails ? NOTES_TOUR_ID : null,
    'customer',
  );
  const searchTourRef = useWalkthroughTarget(hasAnyNotes ? NOTES_TOUR_ID : null, 'search');

  const handleOpenModal = position => {
    setIconPosition(position);
    setNotesSearchModalVisible(false);
  };
  EsLintIssue && handleOpenModal(null);

  const handleCloseModal = () => {
    setNotesSearchModalVisible(false);
  };

  const toggleModal = () => {
    setNoteModalVisible(!isNoteModalVisible);
  };
  const handleDeletedNotePush = deletedNoteId => {
    notesByIdMap.length > 0 && deleteNoteById(deletedNoteId, sono);
    setNoteList(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
    setNoteListforFilter(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
  };

  const handleinstantNotePush = (instantnote, isEdited) => {
    const noteData = instantnote?.data?.note;

    if (isEdited) {
      setSelectedNoteId2(noteData?.id);
      const updatedNoteList = noteList.map(note => {
        if (MathTruncStringHandler(note.note_id) === MathTruncStringHandler(noteData?.id)) {
          return {...note, note: noteData?.note,created_date:noteData?.created_date,modified_date:noteData?.modified_date}; // Replace the old note with the edited instantNote
        } else {
          return note;
        }
      });
      setNoteList(updatedNoteList);
      !custnotes && upsertNotesById(updatedNoteList, sono);
      setNoteListforFilter(updatedNoteList);
    } else {
      setSelectedNoteId2(noteData?.id);
      !custnotes && upsertNotesById([mapSourceToTarget(instantnote)], sono);
      setNoteList(prevNotes => [...prevNotes, mapSourceToTarget(instantnote)]);
      setNoteListforFilter(prevNotes => [
        ...prevNotes,
        mapSourceToTarget(instantnote),
      ]);
    }
  };

  function mapSourceToTarget(sourceObj) {
    const noteData = sourceObj.data.note;
    const targetObj = {
      work_order_id: noteData.workorder_id,
      reference_id: noteData.reference_id,
      reference_type: noteData.reference_type,
      uuid_id: noteData.uuid_id,
      created_date: noteData.created_date,
      title: noteData.title,
      modified_date: noteData.modified_date,
      modified_by: noteData.modified_by,
      transaction_id: noteData.transaction_id,
      created_by: noteData.created_by,
      note: noteData.note,
      type: noteData.type,
      note_id: noteData.id,
      userDetails:noteData.userDetails,
    };
    return targetObj;
  }

  function mapSourceToTargetEdit(sourceObj, refType) {
    const targetObj = {
      work_order_id: sourceObj.data.workorder_id,
      reference_id: sourceObj.data.workorder_id, // Assuming workorder_id is the reference_id
      reference_type: refType, // Assuming reference_type is always 100
      uuid_id: 'test', // Assuming uuid_id is always "test"
      created_date: new Date().toISOString(), // Assuming created_date is current date/time
      title: sourceObj.data.title,
      modified_date: new Date().toISOString(), // Assuming modified_date is current date/time
      modified_by: 1, // Assuming modified_by is always 1
      transaction_id: 0, // Assuming transaction_id is always 0
      created_by: sourceObj.data.created_by || 1, // Assuming created_by defaults to 1 if not provided
      note: sourceObj.data.note,
      type: '', // Assuming type is always an empty string
      note_id: sourceObj.data.id, // Assuming id corresponds to note_id
    };

    return targetObj;
  }

  // Example source object

  const getWorkOrdersDetails = useCallback(async () => {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const res = await getWorkorderDetailsasync(sono, user, custNo);

    const responseWorkFlows = await getWorkFlowsAsync(sono);
    if (action === NoteDifferentiation.WONOTE) {
      setWoData(res?.WorkOrderDetails?.notes);
      setNoteListforFilter(res?.WorkOrderDetails?.notes);
      setNoteList(res?.WorkOrderDetails?.notes);
    }
    if (action === NoteDifferentiation.WOSTEPNOTE) {
      setWorkOrderWorkFlowId(route?.params?.work_order_workflow_id);
      setWorkOrderStepId(route?.params?.workorder_step_id);
      setNoteListforFilter(target);
      setNoteList(target);
    }
    setId(user);
    // prevStatus is read from useWorkOrderListStore now; there is no setter (was a ReferenceError).
    // setPrevStatus(res?.WorkOrderDetails?.status);

    const source =
      responseWorkFlows?.data?.workorder_workflow
        ?.find(
          workflow =>
            workflow?.work_order_workflow_id ===
            route?.params?.work_order_workflow_id,
        )
        ?.Workflows_steps.find(
          step => step?.workorder_step_id === route?.params?.workorder_step_id,
        )?.notes?.workorder_workflow_step_notes || [];

    // mappingProperties source to target optimized
    const mappingProperties = [
      {sourceKey: Strings.ID, targetKey: Strings.ID},
      {sourceKey: Strings.MODIFIEDDATE, targetKey: Strings.DATECREATED},
      {sourceKey: Strings.CREATEDBY, targetKey: Strings.OWNER},
      {sourceKey: Strings.NOTES1, targetKey: Strings.CONTENT},
      {sourceKey: Strings.TITLE, targetKey: Strings.TITLE},
      {sourceKey: Strings.WOSID, targetKey: Strings.WOSID},
      {sourceKey: Strings.WOWFID, targetKey: Strings.WOWFID},
      {sourceKey: Strings.TYPE, targetKey: Strings.TYPE},
    ];

    const target = source.map(item =>
      mappingProperties.reduce((acc, {sourceKey, targetKey}) => {
        acc[targetKey] = item[sourceKey];
        return acc;
      }, {}),
    );
  }, [
    sono,
    custNo,
    action,
    route?.params?.work_order_workflow_id,
    route?.params?.workorder_step_id,
  ]);

  const getColor = () => {
    const color = getStatusColor(prevStatus);
    return color;
  };

  const searchFilterFunction = text => {
    const searchResults = text
      ? noteListforFilter.filter(item => noteMatchesSearch(item, text))
      : noteListforFilter;
    setSearch(text);
    setNoteList(searchResults);
  };

  const getdetailspageNotes = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE reference_id = ? AND reference_type = ?',
        [sono, notesTagsTypes.work_order],
        (_, results) => {
          if (results.rows.length > 0) {
            let detailnotes = [];
            for (let i = 0; i < results.rows.length; i++) {
              detailnotes.push(results.rows.item(i));
            }
            setNoteListforFilter(detailnotes);
            setNoteList(detailnotes);
             upsertNotesById(detailnotes, sono);
          } else {
            setLoading(false);
          }
        },
        (_, error) => {},
      );
    });
  }, [sono]);

  const handleCustSelectedNoteId = (noteObj, isEdited) => {
    const targetObj = {
      work_order_id: noteObj?.workorder_id,
      reference_id: noteObj?.reference_id,
      reference_type: noteObj?.reference_type,
      uuid_id: noteObj?.uuid_id,
      created_date: noteObj?.created_date,
      title: noteObj?.title,
      modified_date: noteObj?.modified_date,
      modified_by: noteObj?.modified_by,
      transaction_id: noteObj?.transaction_id,
      created_by: noteObj?.created_by,
      note: noteObj?.note,
      type: noteObj?.type,
      note_id: noteObj?.id,
      userDetails:noteObj?.userDetails,
    };
    setSelectedNoteId2(noteObj?.id);
    if (isEdited) {
      const updatedNoteList = noteList.map(note => {
        if (MathTruncStringHandler(note.note_id) == MathTruncStringHandler(noteObj?.id)) {
          return {...note, note: noteObj?.note,created_date:noteObj?.created_date,modified_date:noteObj?.modified_date}; // Replace the old note with the edited instantNote
        } else {
          return note;
        }
      });
      setNoteList(updatedNoteList);
      !custnotes && upsertNotesById(updatedNoteList, sono);
      setNoteListforFilter(updatedNoteList);
    } else {
      setNoteList(prev => {
        const updated = [targetObj, ...prev];

        !custnotes && upsertNotesById(updated, sono);
        setNoteListforFilter(updated);
        return updated;
      })
    }
 
  };

  const getcustomerpageNotes = React.useCallback(() => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE reference_id =? ORDER BY COALESCE(modified_date, created_date) DESC',
        [custNo],
        (_, results) => {
          if (results.rows.length > 0) {
            let detailnotes = [];
            for (let i = 0; i < results.rows.length; i++) {
              detailnotes.push(results.rows.item(i));
            }
            setNoteList(detailnotes);
            setNoteListforFilter(detailnotes);
          } else {
            setLoading(false);
          }
        },
        (_, error) => {},
      );
    });
  }, [custNo]);

  useFocusEffect(
    React.useCallback(() => {
      const {fetchFlag, workOrderData} = getFlagForSocketRender();
      if (!notesByIdMap?.length) {
        if (custnotes) {
          getcustomerpageNotes();
        } else {
          getdetailspageNotes();
        }
      } else if (workOrderData) {
        getdetailspageNotes();
        setTimeout(() => {
          resetFlagForSocketRender();
        }, 2000);
      }
    }, [
      custnotes,
      getcustomerpageNotes,
      getdetailspageNotes,
      getFlagForSocketRender,
    ]),
  );
  React.useEffect(() => {
    if (custnotes) {
      getcustomerpageNotes();
    } else {
      setNoteList(notesByIdMap);
      setNoteListforFilter(notesByIdMap);
    }
  }, []);

  const navigateToCustomerScreen = () => {
    navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
      screen: 'INFO_CUSTOMER',
      custItem: route?.params?.custNo,
      wonum: route?.params?.sono,
      assignmentId: route?.params?.assignmentId,
      interfacenumber: route?.params?.interface_number,
      custName: route?.params?.customerName,
      woName: route?.woName ?? '',
      from_screen: NOTES,
      on_Press: route?.params?.on_Press,
    });
  }
  const handleBackNavigation = () => {
    const params = route?.params || '';
    if(params?.on_Press === Strings.WONOTES){
      SubNavigation({
        to: TOP_TABS_NAVIGATION,
        screen: Strings.DETAILS,
        params: {
          sono: params?.sono,
          interfacenumber: params?.interface_number,
          custNo: params?.custNo,
          customerName: params?.customerName,
          assignmentId: params?.assignmentId,
        },
        navigation,
      });
    }else{
      navigation.goBack();
    }
  };

  const openNewNoteModal = () => {
    if (!canCreateNote) return;
    setNoteModalVisible(!isNoteModalVisible);
  }

  useEffect(() => {
    if (!canViewNotes) {
      navigation.goBack();
    }
  }, [canViewNotes]);

  if (!canViewNotes) {
    return null;
  }

  return (
    <View style={NotesStyles.mainView}>
      <View>
        <View style={NotesStyles.iconMainView}>
          {navigateTwoStop ? (
            <Pressable
             testID={notes_test_ids.notes_page}
             accessible={true}
             accessibilityLabel={notes_test_ids.notes_page}
             onPress={() => navigation.goBack()}
             hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
              <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </Pressable>
          ) : (
            <Pressable
              testID={notes_test_ids.notes_page}
              accessible={true}
              accessibilityLabel={notes_test_ids.notes_page}
              onPress={handleBackNavigation}
               hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
              <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </Pressable>
          )}
          <View style={NotesStyles.headerMainView}>
            <Text
              style={NotesStyles.headerText(fontSize)}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              {notesTitle} ({displayedNotes.length})
            </Text>
          </View>

          {canCreateNote && (
          <Pressable
            ref={addTourRef}
            testID={notes_test_ids.note_add_button}
            accessible={true}
            accessibilityLabel={notes_test_ids.note_add_button}
            hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}
            onPress={openNewNoteModal}>
            <View style={NotesStyles.iconViewTopMargin}>
              <AddIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
            </View>
          </Pressable>
          )}
        </View>

        {/* The status drops under the customer name at large text. */}
        <View style={[NotesStyles.woView, styles.wrapRow]}>
          <View style={NotesStyles.direction}>
            {/* {isCustomerNotes === true ? ( */}
              <View>
              <Pressable
              ref={customerTourRef}
              testID={notes_test_ids.notes_customer_name_link}
              accessible={true}
              accessibilityLabel={notes_test_ids.notes_customer_name_link}
              onPress={navigateToCustomerScreen}
              disabled={isCustomerNotes || !canViewCustomerDetails}
              >
                <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
                  <Text
                    numberOfLines={isLandscape ? undefined : 1}
                    style={[
                      styles.custname(fontSize, isCustomerNotes, isLandscape),
                      !isCustomerNotes && { color: themeColors.link },
                    ]}>{`${customerName} `}</Text>

                  {isCustomerNotes && (<Text
                    style={styles.workOrderText(
                      fontSize,
                    )}>{`#${route?.params?.interface_number || route?.params?.custNo}`}</Text>
                  )}
                </View>
              </Pressable>
              </View>
          </View>
          {!isCustomerNotes && (<View style={styles.pushRight}>
            <Text
              style={{
                alignSelf: alignProps.FLEXEND,
                marginRight: 1,
                fontSize: theme.fontSize.sm,
                color: Colors.blue7,
              }}>
              {prevStatus}
            </Text>
          </View>)}
        </View>
        <View
          style={[NotesStyles.bottomLine, {borderBottomColor: Colors.blue7}]}
        />
      </View>
      <View ref={searchTourRef} collapsable={false} style={NotesStyles.mainViewButtom}>
        {hasAnyNotes && (
          <Search
            onChangeText={text => searchFilterFunction(text)}
            value={search}
            width={SearchDimensions.WIDTH}
            height={SearchDimensions.HEIGHT}
            backgroundColor={Colors.white}
            borderWidth={1}
            elevation={5}
            borderColor={Colors.gray4}
            placeholder={Strings.SEARCH}
            inputStyle={{fontFamily: theme.fontFamily.medium}}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
          />
        )}
      </View>
      <View style={NotesStyles.flaListView}>
        {!hasAnyNotes ? (
          <EmptyListView message={Strings.NONOTES} style={styles.centeredEmptyView} />
        ) : (
          <>
            {displayedNotes.length === 0 && search?.length > 0 && (
          <EmptyListView message={Strings.NO_NOTES_FOUND} style={{paddingTop: 32}} />
        )}
        <FlatList
          data={displayedNotes}
          keyExtractor={item => `${item.reference_type}-${item.note_id}`}
          initialNumToRender={displayedNotes.length}
          renderItem={({item}) => (
            <NoteTourTarget>
            <NotesItem
              item={item}
              params={route.params}
              action={false}
              custNo={custNo}
              isCustomerNotes={isCustomerNotes}
              selectedNoteId={selectedNoteId2}
              id={id}
              when={handleDeletedNotePush}
              handleinstantNotePush={handleinstantNotePush}
              isDetailsNotes={isDetailsNotes}
              isEdited={true}
              handleCustomerSelectedNoteId={handleCustSelectedNoteId}
              numberOfLinesTwo={false}
              customerName={
                route?.params?.custItem?.Customer?.name
                  ? route?.params?.custItem?.Customer?.name
                  : customerName
              }
              onReCreateNote={openNewNoteModal}
            />
            </NoteTourTarget>
          )}
          keyboardShouldPersistTaps="always"
        />
          </>
        )}
      </View>
      <NoteSearchHeaderModal
        visible={notesSearchModalVisible}
        onClose={handleCloseModal}
        params={{...route?.params, work_order_workflow_id, workorder_step_id}}
        action={true}
        iconPosition={iconPosition}
        screenName={action}
      />

      {isNoteModalVisible && (<AddEditNoteNewModal
        NoteModalVisible={isNoteModalVisible}
        handleNoteModal={toggleModal}
        sono={sono}
        interfacenumber={sono}
        custNo={custNo}
        customerName={
          route?.params?.custItem?.Customer?.name
            ? route?.params?.custItem?.Customer?.name
            : customerName
        }
        action={Strings.WORKORDERNOTE}
        flag={true}
        isCustomerNotes={isCustomerNotes}
        isWorkflowsAdd={true}
        newFigmaScreens={true}
        isdetailsDel={true}
        handleinstantNotePush={handleinstantNotePush}
        isEdited={false}
        identifier={isCustomerNotes}
        isDetailsNotes={isDetailsNotes}
        handleCustomerSelectedNoteId={handleCustSelectedNoteId}
      />)}

      <Walkthrough tourId={NOTES_TOUR_ID} steps={NOTES_WALKTHROUGH_STEPS} />
    </View>
  );
};

export default Notes;

const styles = StyleSheet.create({
  wrapRow: {flexWrap: 'wrap'},
  pushRight: {marginLeft: 'auto'},
  centeredEmptyView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  workOrderText: fontSize => ({
    // width: (WINDOWWIDTH * 80) / 100,
    fontFamily: theme.fontFamily.bold,
    fontStyle: theme.fontStyle.normal,
    fontWeight: theme.fontWeight.heavy,
    color: Colors.INBLACK,
    fontSize: theme.fontSize.base,
    flexShrink: 0,
    alignItems: alignProps.ITEMSCENTER,
  }),
  custname: (fontSize, isCustomerNotes, isLandscape) => ({
    maxWidth: isLandscape ? undefined : isCustomerNotes ? (WINDOWWIDTH * 70) / 100 : (WINDOWWIDTH * 80) / 100,
    fontFamily: theme.fontFamily.regular,
    fontStyle: theme.fontStyle.normal,
    fontWeight: isCustomerNotes ? theme.fontWeight.heavy : '',
    color: isCustomerNotes ? Colors.INBLACK : Colors.LibText,
    fontSize: theme.fontSize.base,
    flexShrink: 1,
    alignItems: alignProps.ITEMSCENTER,
  }),
});
