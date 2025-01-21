import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  FlatList,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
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
  increaseIconSize,
  increaseFontSize,
} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import NoteSearchHeaderModal from './modals/NoteSearchHeaderModal';
import {getStatusColor} from '../../utils/StatusColors';
import Search from '../workorder/search/Search';
import {searchNotesFilter} from '../../utils/SearchUtils';
import {getWorkFlowsAsync} from '../../services/WorkFlowService';
import {ADDEDITNOTE, notesTagsTypes, WINDOWWIDTH} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import NetInfo from '@react-native-community/netinfo';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../../components/FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import AddEditNoteNewModal from './AddEditNoteNewModal';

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
    isCustomerNotes,
    isDetailsNotes,
  } = route.params;

  const {serviceOrderNotes, setServiceOrderNotes} = useTabData();

  const {fontSize, iconSize} = useFontSize();
  const [WoData, setWoData] = useState(null);

  const isFocused = useIsFocused();

  const [notesSearchModalVisible, setNotesSearchModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState(0);
  // const [initialLoad, setInitialLoad] = useState(false);
  const [HighlightedNoteId, setHighlightedNoteId] = useState(null);
  const [prevStatus, setPrevStatus] = React.useState(jobStatus);
  const [search, setSearch] = React.useState('');
  const [noteList, setNoteList] = React.useState([]);
  const [noteListforFilter, setNoteListforFilter] = React.useState([]);
  const [id, setId] = React.useState(null);
  const [work_order_workflow_id, setWorkOrderWorkFlowId] = React.useState(0);
  const [workorder_step_id, setWorkOrderStepId] = React.useState(0);
  // const [allnoteList, setallNoteList] = React.useState([]);
  const [selectedNoteId2, setSelectedNoteId2] = useState(null);
  const [isNoteModalVisible, setNoteModalVisible] = React.useState(false);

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
    setServiceOrderNotes(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
  };

  // const handleinstantNotePush = (instantnote, isEdited, isCustomerNotes) => {
  //   if (isEdited) {
  //     setSelectedNoteId2(instantnote?.data?.note_id);
  //     const updatedNoteList = serviceOrderNotes.map(note => {
  //       if (note.note_id === instantnote?.data?.note_id) {
  //         return {...note, notes: instantnote?.data?.notes}; // Replace the old note with the edited instantNote
  //       } else {
  //         return note; // Keep the note unchanged
  //       }
  //     });
  //     setServiceOrderNotes(updatedNoteList);
  //   } else {
  //     setSelectedNoteId2(instantnote?.data?.note_id);
  //     setServiceOrderNotes(prevNotes => [
  //       ...prevNotes,
  //       mapSourceToTarget(instantnote),
  //     ]);
  //   }
  // };

  // function mapSourceToTarget(sourceObj) {
  //   const targetObj = {
  //     work_order_id: sourceObj.data.work_order_id,
  //     reference_id: sourceObj.data.reference_id,
  //     reference_type: sourceObj.data.reference_type,
  //     uuid_id: sourceObj.data.uuid_id,
  //     created_date: sourceObj.data.created_date,
  //     title: sourceObj.data.title,
  //     modified_date: sourceObj.data.modified_date,
  //     modified_by: sourceObj.data.modified_by,
  //     transaction_id: sourceObj.data.transaction_id,
  //     created_by: sourceObj.data.created_by,
  //     notes: sourceObj.data.notes,
  //     type: sourceObj.data.type,
  //     note_id: sourceObj.data.note_id,
  //   };
  //   return targetObj;
  // }

  const handleinstantNotePush = (instantnote, isEdited) => {
    const noteData = instantnote?.data?.note;

    if (isEdited) {
      setSelectedNoteId2(noteData?.id);
      const updatedNoteList = serviceOrderNotes.map(note => {
        if (note.note_id.toString() === noteData?.id.toString()) {
          return {...note, note: noteData?.note}; // Replace the old note with the edited instantNote
        } else {
          return note;
        }
      });

      setServiceOrderNotes(updatedNoteList);
    } else {
      setSelectedNoteId2(noteData?.id);
      setServiceOrderNotes(prevNotes => [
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
    searchNotesFilter(text, noteListforFilter, setNoteList, setSearch);
  };

  const getdetailspageNotes = React.useCallback(() => {
    // setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE reference_id =?',
        [sono],
        (_, results) => {
          if (results.rows.length > 0) {
            let detailnotes = [];
            for (let i = 0; i < results.rows.length; i++) {
              detailnotes.push(results.rows.item(i));
            }

            setNoteListforFilter(detailnotes);
            setServiceOrderNotes(detailnotes);
            // setLoading(false);
          } else {
          }
        },
        (_, error) => {
          // setLoading(false);
        },
      );
    });
  }, [sono]);

  const handleCustSelectedNoteId = (noteObj, isEdited) => {
    // setLoading(true);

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
    };
    setSelectedNoteId2(noteObj?.id);
    if (isEdited) {
      const updatedNoteList = serviceOrderNotes.map(note => {
        if (note.note_id.toString() === noteObj?.id.toString()) {
          return {...note, note: noteObj?.note}; // Replace the old note with the edited instantNote
        } else {
          return note;
        }
      });

      setServiceOrderNotes(updatedNoteList);
    } else {
      setServiceOrderNotes(prevNotes => [targetObj, ...prevNotes]);
    }
    // setSelectedNoteId2(noteObj?.id);
    // setServiceOrderNotes(prevNotes => [targetObj, ...prevNotes]);
    // setLoading(false);

    // setSelectedNoteId2(noteId);
  };

  const getcustomerpageNotes = React.useCallback(() => {
    // setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM note WHERE reference_id =?',
        [custNo],
        (_, results) => {
          if (results.rows.length > 0) {
            let detailnotes = [];
            for (let i = 0; i < results.rows.length; i++) {
              detailnotes.push(results.rows.item(i));
            }

            setServiceOrderNotes(detailnotes);
            // setLoading(false);
          } else {
          }
        },
        (_, error) => {
          // setLoading(false);
        },
      );
    });
  }, [custNo]);

  useFocusEffect(
    React.useCallback(() => {
      if (!serviceOrderNotes.length) {
        if (custnotes) {
          getcustomerpageNotes();
        } else {
          getdetailspageNotes();
        }
      }
    }, [
      custnotes,
      getcustomerpageNotes,
      getdetailspageNotes,
      serviceOrderNotes,
    ]),
  );

  // useFocusEffect(
  //   React.useCallback(() => {
  //     if (custnotes === true) {
  //       // Alert.alert('called');
  //       getcustomerpageNotes();
  //     } else {
  //       getdetailspageNotes();
  //     }
  //     // Optional cleanup if needed
  //     return () => {
  //       // Cleanup code if necessary
  //     };
  //   }, [custnotes, getcustomerpageNotes, getdetailspageNotes]),
  // );

  // React.useEffect(() => {
  //   custnotes === true ? getcustomerpageNotes() : getdetailspageNotes();
  //   // getdetailspageNotes();
  // }, [custnotes, getcustomerpageNotes, getdetailspageNotes]);

  return (
    <SafeAreaView style={NotesStyles.mainView}>
      <View>
        <View style={NotesStyles.iconMainView}>
          {navigateTwoStop ? (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon
                name={Strings.ARROWBACK}
                size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                color={Colors.shadow}
                style={NotesStyles.IconLeftMarginnotes}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.pop(1)}>
              <Icon
                name={Strings.ARROWBACK}
                size={increaseIconSize(IconSizes.MEDIUM, iconSize)}
                color={Colors.shadow}
                style={NotesStyles.IconLeftMarginnotes}
              />
            </TouchableOpacity>
          )}
          <View style={NotesStyles.headerMainView}>
            <Text style={NotesStyles.headerText(fontSize)}>
              Notes ({serviceOrderNotes?.length})
            </Text>
          </View>

          <View style={{marginTop: 4}}>
            <TouchableOpacity
              onPress={() => {
                setNoteModalVisible(!isNoteModalVisible); // Open modal
              }}>
              <Text>hiiii</Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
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

                  customerName: route?.params?.custItem?.Customer?.name
                    ? route?.params?.custItem?.Customer?.name
                    : customerName,
                  // work_order_workflow_id: 0,
                  // workorder_step_id: 0,

                  action: Strings.WORKORDERNOTE,
                  flag: true,
                  isCustomerNotes: isCustomerNotes,
                  isWorkflowsAdd: true,
                  newFigmaScreens: true,
                  isdetailsDel: true,
                  handleinstantNotePush: handleinstantNotePush,
                  isEdited: false,
                  identifier: isCustomerNotes,
                  isDetailsNotes: isDetailsNotes,
                  // custnotes: true,
                  handleCustomerSelectedNoteId: handleCustSelectedNoteId,
                },
                navigation: navigation,
              });
            }}>
            <View style={NotesStyles.iconViewTopMargin}>
              <Icon
                name={Strings.ADDPLUS}
                size={increaseIconSize(IconSizes.LARGE, iconSize)}
                color={Colors.shadow}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={NotesStyles.woView}>
          <View style={NotesStyles.direction}>
            {/* <Text numberOfLines={1} style={styles.workOrderText(fontSize)}> */}
            {/* {`${Strings.WORKORDER3}${sono}`} */}

            {isCustomerNotes === true ? (
              <View style={{flexDirection: 'row'}}>
                <Text
                  numberOfLines={1}
                  style={styles.custname(fontSize)}>{`${customerName} `}</Text>
                <Text
                  style={styles.workOrderText(
                    fontSize,
                  )}>{`#${route?.params?.custNo}`}</Text>
              </View>
            ) : (
              <View>
                <Text
                  numberOfLines={1}
                  style={styles.workOrderText(
                    fontSize,
                  )}>{`${Strings.WORKORDER3}${sono}`}</Text>
              </View>
            )}

            {/* {isCustomerNotes === true
                ? `${customerName} #${route?.params?.custNo}`
                : `${Strings.WORKORDER3}${sono}`} */}
            {/* </Text> */}
          </View>
          <View>
            <Text
              style={{
                alignSelf: alignProps.FLEXEND,
                marginRight: 1,
                fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                color: Colors.blue7,
              }}>
              {prevStatus}
            </Text>
          </View>
        </View>
        <View
          style={[NotesStyles.bottomLine, {borderBottomColor: Colors.blue7}]}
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
        {/* {serviceOrderNotes ? ( */}
        <FlatList
          data={serviceOrderNotes?.sort((a, b) => b.note_id - a.note_id)}
          extraData={serviceOrderNotes}
          keyExtractor={item => item.note_id}
          initialNumToRender={serviceOrderNotes?.length}
          renderItem={({item}) => (
            <NotesItem
              item={item}
              params={route.params}
              action={false}
              custNo={custNo}
              // refresh={isFocused}
              isCustomerNotes={isCustomerNotes}
              selectedNoteId={selectedNoteId2}
              id={id}
              when={handleDeletedNotePush}
              handleinstantNotePush={handleinstantNotePush}
              isDetailsNotes={isDetailsNotes}
              isEdited={true}
              // handleDetailsSelectedNoteId={handleDetailsSelectedNoteId}
              handleCustomerSelectedNoteId={handleCustSelectedNoteId}
              numberOfLinesTwo={false}
              customerName={
                route?.params?.custItem?.Customer?.name
                  ? route?.params?.custItem?.Customer?.name
                  : customerName
              }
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

      <AddEditNoteNewModal
        // propsNote={() => setAddEditNoteModal(false)}
        // props3={AddEditNoteModal}
        // params={addEditNoteParams}
        // flag={true}
        NoteModalVisible={isNoteModalVisible}
        // handleNoteModal={() => setNoteModalVisible(false)} // Close modal
        handleNoteModal={toggleModal}
        sono={sono}
        jobStatus={jobStatus}
        interfacenumber={sono}
        custNo={custNo}
        customerName={
          route?.params?.custItem?.Customer?.name
            ? route?.params?.custItem?.Customer?.name
            : customerName
        }
        // work_order_workflow_id: 0,
        // workorder_step_id: 0,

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
        // custnotes: true,
        handleCustomerSelectedNoteId={handleCustSelectedNoteId}
      />
    </SafeAreaView>
  );
};

export default Notes;

const styles = StyleSheet.create({
  workOrderText: fontSize => ({
    // width: (WINDOWWIDTH * 80) / 100,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    display: 'flex',
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    // marginTop: 2,
  }),
  custname: fontSize => ({
    width: (WINDOWWIDTH * 60) / 100,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontStyle: FontStyle.NORMAL,
    fontWeight: FontWeight.WEIGHT_800,
    color: Colors.INBLACK,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    display: 'flex',
    flex: 0,
    flexGrow: 0,
    alignItems: alignProps.ITEMSCENTER,
    // marginTop: 2,
  }),
});
