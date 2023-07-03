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
import {IconSizes} from '../../utils/Values';
import {useIsFocused} from '@react-navigation/native';
import NoteSearchHeaderModal from './modals/NoteSearchHeaderModal';
import {getStatusColor} from '../../utils/StatusColors';

const Notes = ({route, navigation}) => {
  const {sono, custNo, selectedNoteId} = route.params;

  const [WoData, setWoData] = useState(null);
  const isFocused = useIsFocused();

  const [notesSearchModalVisible, setNotesSearchModalVisible] = useState(false);
  const [iconPosition, setIconPosition] = useState(0);
  const [initialLoad, setInitialLoad] = useState(false);
  const [HighlightedNoteId, setHighlightedNoteId] = useState(null);
  const [prevStatus, setPrevStatus] = React.useState(route?.params?.jobStatus);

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
    setPrevStatus(res?.WorkOrderDetails?.status);
  }, [sono, custNo]);

  const getColor = () => {
    const color = getStatusColor(prevStatus);
    return color;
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
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <View style={NotesStyles.iconMainView}>
            <Icon
              name={Strings.ARROWBACK}
              size={IconSizes.MEDIUM}
              color={Colors.shadow}
              style={NotesStyles.IconLeftMargin}
            />
            <View style={NotesStyles.headerMainView}>
              <Text style={NotesStyles.headerText}>Notes</Text>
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
        </TouchableOpacity>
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
      <FlatList
        data={WoData.notes.sort((a, b) => b.id - a.id)}
        extraData={WoData.notes}
        keyExtractor={item => item.id}
        initialNumToRender={WoData.noteslength}
        renderItem={({item}) => (
          <NotesItem
            item={item}
            params={route.params}
            action={true}
            refresh={isFocused}
            selectedNoteId={HighlightedNoteId}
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
