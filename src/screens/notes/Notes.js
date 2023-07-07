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
import {IconSizes,SearchDimensions,FontsFamily} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import NoteSearchHeaderModal from './modals/NoteSearchHeaderModal';
import {getStatusColor} from '../../utils/StatusColors';
import Search from '../workorder/search/Search';
import {searchNotesFilter} from '../../utils/SearchUtils';

const Notes = ({route, navigation}) => {
  const {sono, custNo, selectedNoteId} = route.params;

  const [WoData, setWoData] = useState(null);
  const isFocused = useIsFocused();

  const [notesSearchModalVisible, setNotesSearchModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState(0);
  const [initialLoad, setInitialLoad] = useState(false);
  const [HighlightedNoteId, setHighlightedNoteId] = useState(null);
  const [prevStatus, setPrevStatus] = React.useState(route?.params?.jobStatus);
  const [search, setSearch] = React.useState('');
  const [noteList, setNoteList] = React.useState([]);
  const [noteListforFilter, setNoteListforFilter] = React.useState(null);
  const [id, setId] = React.useState(null);

  const handleOpenModal = position => {
    setIconPosition(position);
    setNotesSearchModalVisible(true);
  };

  const handleCloseModal = () => {
    setNotesSearchModalVisible(false);
  };

  const getWorkOrdersDetails = useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setWoData(res);
    setId(user);
    setPrevStatus(res?.WorkOrderDetails?.status);
    setNoteListforFilter(res?.notes);
    setNoteList(res?.notes);
  }, [sono, custNo]);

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
    setHighlightedNoteId(selectedNoteId);
    setSearch('');
  }, [
    getWorkOrdersDetails,
    isFocused,
    route?.params?.flag,
    initialLoad,
    navigation,
    selectedNoteId,
  ]);

  if (!WoData) {
    return (
      <View style={NotesStyles.loaderView}>
        <Loader />
      </View>
    );
  }
  return (
    <View style={NotesStyles.mainView}>
      <View style={NotesStyles.marginViewTop}>
        <View style={NotesStyles.iconMainView}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Icon
              name={Strings.ARROWBACK}
              size={IconSizes.MEDIUM}
              color={Colors.shadow}
              style={NotesStyles.IconLeftMargin}
            />
          </TouchableOpacity>
          <View style={NotesStyles.headerMainView}>
            <Text style={NotesStyles.headerText}>Notes ({noteList.length})</Text>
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
              {route.params.sono}
            </Text>
            <Text numberOfLines={1} style={NotesStyles.custName}>
              • {route.params.customerName}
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
      <View  style={NotesStyles.mainViewButtom}><Search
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
      /></View>
      <FlatList
        data={noteList.sort((a, b) => b.id - a.id)}
        extraData={WoData.notes}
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
          />
        )}
      />
      <NoteSearchHeaderModal
        visible={notesSearchModalVisible}
        onClose={handleCloseModal}
        params={route.params}
        action={true}
        iconPosition={iconPosition}
      />
    </View>
  );
};

export default Notes;
