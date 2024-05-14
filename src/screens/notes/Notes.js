import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import Strings from '../../utils/Strings';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import Loader from '../../utils/Loader';
import NotesStyles from '../notes/notesStyles';
import NotesItem from '../workorderdetails/NotesItem';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import {
  IconSizes,
  SearchDimensions,
  FontsFamily,
  NoteDifferentiation,
  FontStyle,
  FontWeight,
  FontsValues,
  alignProps,
} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import NoteSearchHeaderModal from './modals/NoteSearchHeaderModal';
import {getStatusColor} from '../../utils/StatusColors';
import Search from '../workorder/search/Search';
import {searchNotesFilter} from '../../utils/SearchUtils';
import {getWorkFlowsAsync} from '../../services/WorkFlowService';
import {ADDEDITNOTE, notesTagsTypes} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import NetInfo from '@react-native-community/netinfo';
import db from '../../sqlDatabase/SqliteMainDb';

const Notes = ({route, navigation}) => {
  const {
    sono,
    navigateTwoStop,
    custNo,
    customerName,
    jobStatus,
    selectedNoteId,
    action,
    EsLintIssue,
    custnotes,
  } = route.params;
  const [WoData, setWoData] = useState(null);
  console.log(route.params, 'linesono');
  const isFocused = useIsFocused();

  const [notesSearchModalVisible, setNotesSearchModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState(0);
  // const [initialLoad, setInitialLoad] = useState(false);
  const [HighlightedNoteId, setHighlightedNoteId] = useState(null);
  const [prevStatus, setPrevStatus] = React.useState(jobStatus);
  const [search, setSearch] = React.useState('');
  const [noteList, setNoteList] = React.useState([]);
  const [noteListforFilter, setNoteListforFilter] = React.useState(null);
  const [id, setId] = React.useState(null);
  const [work_order_workflow_id, setWorkOrderWorkFlowId] = React.useState(0);
  const [workorder_step_id, setWorkOrderStepId] = React.useState(0);
  const [allnoteList, setallNoteList] = React.useState([]);

  const handleOpenModal = position => {
    setIconPosition(position);
    setNotesSearchModalVisible(false);
  };
  EsLintIssue && handleOpenModal(null);

  const handleCloseModal = () => {
    setNotesSearchModalVisible(false);
  };

  const handleDeletedNotePush = deletedNoteId => {
    setallNoteList(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
  };

  const handleinstantNotePush = (instantnote, isEdited, isCustomerNotes) => {
    console.log(
      instantnote,
      'linenotesssss',
      allnoteList,
      isEdited,
      isCustomerNotes,
    );
    if (isEdited) {
      // setallNoteList(prevNotes => [
      //   ...prevNotes,
      //   mapSourceToTargetEdit(
      //     instantnote,
      //     isCustomerNotes ? notesTagsTypes.customer : notesTagsTypes.work_order,
      //   ),
      // ]);
      const newNote = mapSourceToTargetEdit(
        instantnote,
        isCustomerNotes ? notesTagsTypes.customer : notesTagsTypes.work_order,
      );
      const updatedNoteList = allnoteList.map(note => {
        if (note.note_id === newNote.note_id) {
          return instantnote; // Replace the old note with the edited instantNote
        } else {
          return note; // Keep the note unchanged
        }
      });
      setallNoteList(updatedNoteList);
    } else {
      setallNoteList(prevNotes => [
        ...prevNotes,
        mapSourceToTarget(instantnote),
      ]);
    }
  };

  function mapSourceToTarget(sourceObj) {
    const targetObj = {
      work_order_id: sourceObj.data.work_order_id,
      reference_id: sourceObj.data.reference_id,
      reference_type: sourceObj.data.reference_type,
      uuid_id: sourceObj.data.uuid_id,
      created_date: sourceObj.data.created_date,
      title: sourceObj.data.title,
      modified_date: sourceObj.data.modified_date,
      modified_by: sourceObj.data.modified_by,
      transaction_id: sourceObj.data.transaction_id,
      created_by: sourceObj.data.created_by,
      notes: sourceObj.data.notes,
      type: sourceObj.data.type,
      note_id: sourceObj.data.note_id,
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
      notes: sourceObj.data.notes,
      type: '', // Assuming type is always an empty string
      note_id: sourceObj.data.id, // Assuming id corresponds to note_id
    };
    console.log(targetObj, 'edittaget');
    return targetObj;
  }

  // Example source object

  const getWorkOrdersDetails = useCallback(async () => {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);

    const responseWorkFlows = await getWorkFlowsAsync(sono);
    if (action === NoteDifferentiation.WONOTE) {
      // setWoData(!isConnected ? res?.WorkOrderDetails?.notes : res?.notes);
      setWoData(res?.WorkOrderDetails?.notes);
      setNoteListforFilter(
        // !isConnected ? res?.WorkOrderDetails?.notes : res?.notes,
        res?.WorkOrderDetails?.notes,
      );
      setNoteList(res?.WorkOrderDetails?.notes);
      // setNoteList(!isConnected ? res?.WorkOrderDetails?.notes : res?.notes);
    }
    if (action === NoteDifferentiation.WOSTEPNOTE) {
      setWorkOrderWorkFlowId(route?.params?.work_order_workflow_id);
      setWorkOrderStepId(route?.params?.workorder_step_id);
      setNoteListforFilter(target);
      setNoteList(target);
      // setInitialLoad(false);
    }
    setId(user);
    setPrevStatus(res?.WorkOrderDetails?.status);

    const source =
      responseWorkFlows?.data?.workorder_workflow
        .find(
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
    searchNotesFilter(text, noteListforFilter, setNoteList, setSearch);
  };

  const getdetailspageNotes = React.useCallback(() => {
    // setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE work_order_id =?',
        [sono],
        (_, results) => {
          if (results.rows.length > 0) {
            console.log(results, 'linenotes');
            let detailnotes = [];
            for (let i = 0; i < results.rows.length; i++) {
              detailnotes.push(results.rows.item(i));
            }
            console.log(detailnotes, 'detailsnotes');
            setallNoteList(detailnotes);
            // setLoading(false);
          } else {
          }
        },
        (_, error) => {
          setLoading(false);
        },
      );
    });
  }, [sono]);

  const getcustomerpageNotes = React.useCallback(() => {
    // setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE reference_id =?',
        [custNo],
        (_, results) => {
          if (results.rows.length > 0) {
            console.log(results, 'linenotes');
            let detailnotes = [];
            for (let i = 0; i < results.rows.length; i++) {
              detailnotes.push(results.rows.item(i));
            }
            console.log(detailnotes, 'detailsnotes');
            setallNoteList(detailnotes);
            // setLoading(false);
          } else {
          }
        },
        (_, error) => {
          setLoading(false);
        },
      );
    });
  }, [custNo]);

  React.useEffect(() => {
    custnotes === true ? getcustomerpageNotes() : getdetailspageNotes();
    // getdetailspageNotes();
  }, [getcustomerpageNotes, getdetailspageNotes]);

  return (
    <View style={NotesStyles.mainView}>
      <View style={NotesStyles.marginViewTop}>
        <View style={NotesStyles.iconMainView}>
          {navigateTwoStop ? (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon
                name={Strings.ARROWBACK}
                size={IconSizes.MEDIUM}
                color={Colors.shadow}
                style={NotesStyles.IconLeftMargin}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.pop(1)}>
              <Icon
                name={Strings.ARROWBACK}
                size={IconSizes.MEDIUM}
                color={Colors.shadow}
                style={NotesStyles.IconLeftMargin}
              />
            </TouchableOpacity>
          )}
          <View style={NotesStyles.headerMainView}>
            <Text style={NotesStyles.headerText}>
              Notes ({allnoteList?.length})
            </Text>
          </View>

          <TouchableOpacity
            // onPress={() => {
            //   SubNavigation({
            //     to: ADDEDITNOTE,
            //     params: {
            //       sono: sono,
            //       jobStatus: prevStatus,
            //       interfacenumber: interfacenumber,
            //       custNo: custNo,
            //       customerName: customerName,
            //       work_order_workflow_id: 0,
            //       workorder_step_id: 0,
            //       action: Strings.WORKORDERNOTE,
            //       flag: true,
            //       isDetailsNotes: true,
            //       isWorkflowsAdd: true,
            //       newFigmaScreens: true,
            //       isdetailsDel: true,
            //       handleDetailsSelectedNoteId: handleDetailsSelectedNoteId,
            //     },
            //     navigation: navigation,
            //   });
            // }}
            onPress={() => {
              // SubNavigation({
              //   to: ADDEDITNOTE,
              //   params: {
              //     ...route?.params,
              //     work_order_workflow_id,
              //     workorder_step_id,
              //     flag: true,
              //     action: action,
              //     isWorkflowsAdd: true,
              //     newFigmaScreens: true,
              //   }, // Add flag: true to params
              //   navigation: navigation,
              // });
              SubNavigation({
                to: ADDEDITNOTE,
                params: {
                  sono: sono,
                  jobStatus: jobStatus,
                  interfacenumber: sono,
                  custNo: custNo,

                  // customerName:
                  //   route?.params?.custItem?.Customer?.name,
                  // work_order_workflow_id: 0,
                  // workorder_step_id: 0,

                  action: Strings.WORKORDERNOTE,
                  flag: true,
                  isCustomerNotes: false,
                  isWorkflowsAdd: true,
                  newFigmaScreens: true,
                  isdetailsDel: true,
                  handleinstantNotePush: handleinstantNotePush,
                  // handleCustomerSelectedNoteId: handleCustomerSelectedNoteId,
                },
                navigation: navigation,
              });
            }}>
            <View style={NotesStyles.iconViewTopMargin}>
              <Icon
                name={Strings.ADDPLUS}
                size={IconSizes.LARGE}
                color={Colors.shadow}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={NotesStyles.woView}>
          <View style={NotesStyles.direction}>
            <Text numberOfLines={1} style={styles.workOrderText}>
              {`${Strings.WORKORDER3}${sono}`}
            </Text>
            {/* <Text numberOfLines={1} style={styles.custHeaderText}>
              {`  • ${customerName}`}
            </Text> */}
          </View>
          <View>
            <Text style={[NotesStyles.jobStatusStyle, {color: getColor()}]}>
              {prevStatus}
            </Text>
          </View>
        </View>
        <View
          style={[NotesStyles.bottomLine, {borderBottomColor: getColor()}]}
        />
      </View>
      <View style={NotesStyles.mainViewButtom}>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          value={search}
          width={SearchDimensions.WIDTH}
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.searchbgColor}
          placeholder={Strings.SEARCH}
          inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
          borderBottomWidth={5}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
      </View>
      <View style={NotesStyles.flaListView}>
        {console.log(allnoteList, 'innerconsole')}
        {/* {allnoteList ? ( */}
        <FlatList
          data={allnoteList?.sort((a, b) => b.note_id - a.note_id)}
          extraData={allnoteList}
          keyExtractor={item => item.note_id}
          initialNumToRender={allnoteList?.length}
          renderItem={({item}) => (
            <NotesItem
              item={item}
              params={route.params}
              action={false}
              // refresh={isFocused}
              // selectedNoteId={selectedNoteId2}
              id={id}
              when={handleDeletedNotePush}
              handleinstantNotePush={handleinstantNotePush}
              // isDetailsNotes={true}
              // handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
              numberOfLinesTwo={true}
            />
          )}
        />
        {/* ) : (
          // Display Loader when WoData is null

          <View style={NotesStyles.loaderView}>
            <Loader />
          </View>
        )} */}
      </View>
      <NoteSearchHeaderModal
        visible={notesSearchModalVisible}
        onClose={handleCloseModal}
        params={{...route?.params, work_order_workflow_id, workorder_step_id}}
        action={true}
        iconPosition={iconPosition}
        screenName={action}
      />
    </View>
  );
};

export default Notes;

const styles = StyleSheet.create({
  custHeaderText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: FontsValues.SEMIMEDIUM,
    width: 150,
    display: 'flex',
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 5,
    marginStart: 10,
  },
  workOrderText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: FontsValues.SEMIMEDIUM,
    display: 'flex',
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    // marginTop: 2,
  },
});
