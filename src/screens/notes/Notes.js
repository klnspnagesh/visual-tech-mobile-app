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
import {ADDEDITNOTE} from '../../utils/constants';
import {SubNavigation} from '../../navigation/SubNavigation';
import NetInfo from '@react-native-community/netinfo';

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

  const handleOpenModal = position => {
    setIconPosition(position);
    setNotesSearchModalVisible(false);
  };
  EsLintIssue && handleOpenModal(null);

  const handleCloseModal = () => {
    setNotesSearchModalVisible(false);
  };
  const handleDeletedNotePush = deletedNoteId => {
    setNoteList(prevNotes =>
      prevNotes.filter(note => note.note_id !== deletedNoteId),
    );
  };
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

  useEffect(() => {
    setNotesSearchModalVisible(false);
    // if (!initialLoad || route?.params?.flag) {

    getWorkOrdersDetails();

    // setInitialLoad(true);
    // }

    if (isFocused) {
      getWorkOrdersDetails();
    }

    if (route?.params?.flag) {
      navigation.setParams({flag: false});
    }
    setHighlightedNoteId(selectedNoteId);
    setSearch('');
  }, [
    getWorkOrdersDetails,
    isFocused,
    route?.params?.flag,
    // initialLoad,
    navigation,
    selectedNoteId,
    route.params.isFocused,
  ]);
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
              Notes ({noteList?.length})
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
              SubNavigation({
                to: ADDEDITNOTE,
                params: {
                  ...route?.params,
                  work_order_workflow_id,
                  workorder_step_id,
                  flag: true,
                  action: action,
                  isWorkflowsAdd: true,
                  newFigmaScreens: true,
                }, // Add flag: true to params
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
        {WoData ? (
          <FlatList
            data={noteList?.sort((a, b) => b.note_id - a.note_id)}
            extraData={noteList}
            keyExtractor={item => item.note_id}
            initialNumToRender={noteList.length}
            renderItem={({item}) => (
              <NotesItem
                item={item}
                params={route.params}
                action={true}
                refresh={isFocused}
                selectedNoteId={HighlightedNoteId}
                id={id}
                when={handleDeletedNotePush}
              />
            )}
          />
        ) : (
          // Display Loader when WoData is null

          <View style={NotesStyles.loaderView}>
            <Loader />
          </View>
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
