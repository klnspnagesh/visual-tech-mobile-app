import React, {useEffect, useState, useCallback} from 'react';
import {View, FlatList, Text, TouchableOpacity} from 'react-native';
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
} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import NoteSearchHeaderModal from './modals/NoteSearchHeaderModal';
import {getStatusColor} from '../../utils/StatusColors';
import Search from '../workorder/search/Search';
import {searchNotesFilter} from '../../utils/SearchUtils';
import {getWorkFlowsAsync} from '../../services/WorkFlowService';
import NetInfo from '@react-native-community/netinfo';

const Notes = ({route, navigation}) => {
  const {sono, custNo, customerName, jobStatus, selectedNoteId, action} =
    route.params;
  const [WoData, setWoData] = useState(null);
  const isFocused = useIsFocused();

  const [notesSearchModalVisible, setNotesSearchModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState(0);
  const [initialLoad, setInitialLoad] = useState(false);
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
    setNotesSearchModalVisible(true);
  };

  const handleCloseModal = () => {
    setNotesSearchModalVisible(false);
  };
  const handleDeletedNotePush = deletedNoteId => {
    setNoteList(prevNotes =>
      prevNotes.filter(note => note.id !== deletedNoteId),
    );
  };
  const getWorkOrdersDetails = useCallback(async () => {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    const responseWorkFlows = await getWorkFlowsAsync(sono);
    if (action === NoteDifferentiation.WONOTE) {
      setWoData(!isConnected ? res?.WorkOrderDetails?.notes : res?.notes);
      setNoteListforFilter(
        !isConnected ? res?.WorkOrderDetails?.notes : res?.notes,
      );
      setNoteList(!isConnected ? res?.WorkOrderDetails?.notes : res?.notes);
    }
    if (action === NoteDifferentiation.WOSTEPNOTE) {
      setWorkOrderWorkFlowId(route?.params?.work_order_workflow_id);
      setWorkOrderStepId(route?.params?.workorder_step_id);
      setNoteListforFilter(target);
      setNoteList(target);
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
    if (!initialLoad || route?.params?.flag) {
      getWorkOrdersDetails();
      setInitialLoad(true);
    }
    // Refresh data when the screen is focused
    if (isFocused) {
      getWorkOrdersDetails();
    }
    // Clear the flag value after the first load
    if (route?.params?.flag) {
      navigation.setParams({flag: false});
    }
    console.log(selectedNoteId, 'selectedNoteId');
    setHighlightedNoteId(selectedNoteId);
    setSearch('');
  }, [
    getWorkOrdersDetails,
    isFocused,
    route?.params?.flag,
    initialLoad,
    navigation,
    selectedNoteId,
    route.params.isFocused,
  ]);
  return (
    <View style={NotesStyles.mainView}>
      <View style={NotesStyles.marginViewTop}>
        <View style={NotesStyles.iconMainView}>
          {route?.params?.navFalsey ? (
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Icon
                name={Strings.ARROWBACK}
                size={IconSizes.MEDIUM}
                color={Colors.shadow}
                style={NotesStyles.IconLeftMargin}
              />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => navigation.pop(2)}>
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
            onPress={event => handleOpenModal(event.nativeEvent.pageY)}>
            <View style={NotesStyles.iconViewTopMargin}>
              <Icon
                name={Strings.ELLIPSISVERTICAL}
                size={IconSizes.SMALL}
                style={{color: Colors.black}}
              />
            </View>
          </TouchableOpacity>
        </View>

        <View style={NotesStyles.woView}>
          <View style={NotesStyles.direction}>
            <Text style={NotesStyles.wotxtStyle}>
              {Strings.WORKORDER3}
              {sono}
            </Text>
            <Text numberOfLines={1} style={NotesStyles.custName}>
              • {customerName}
            </Text>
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
            data={noteList?.sort((a, b) => b.id - a.id)}
            extraData={noteList}
            keyExtractor={item => item.id}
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
