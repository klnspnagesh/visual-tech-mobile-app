/* eslint-disable react-native/no-inline-styles */
import React, {useState, useEffect} from 'react';
import {View, Text, TouchableOpacity, Image, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import {WoDetailsStyles} from './WoDetailsStyles';
import {IconSizes, YEARMONTHDATE} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import { HandleModeChange } from '../../utils/OrientationChange';

const NotesItem = ({
  item,
  params,
  action,
  refresh,
  selectedNoteId,
  lock,
  id,
  when,
}) => {
  const [notesViewExpanded, setNotesViewExpanded] = useState(true);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [iconPosition, setIconPosition] = useState(0);
  let orientation = HandleModeChange();
  useEffect(() => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  }, [refresh]);

  const handleOpenModal = (itemId, position) => {
    setSelectedItemId(itemId);
    setIconPosition(position);
    setNotesHistoryModalVisible(true);
  };
  const handleCloseModal = () => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
  };
  return (
    <View>
      <View
        key={item?.id}
        style={[
          WoDetailsStyles.NotesDisplayMainView,
          selectedNoteId === item?.id && styles.SelectedNote,
        ]}
        >
        <TouchableOpacity
          style={WoDetailsStyles.IconNoteView}
          onPress={() => setNotesViewExpanded(!notesViewExpanded)}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={WoDetailsStyles.threeiconsView}>
              <View style={WoDetailsStyles.oneView}>
                <Image
                  source={
                    notesViewExpanded
                      ? require('../../assets/Images/profile.png')
                      : require('../../assets/Images/profile.png')
                  }
                  size={IconSizes.SMALL}
                  color={Colors.shadow}
                />
                <Text style={WoDetailsStyles.NoteSubjectView} numberOfLines={1}>
                  {item?.title}
                </Text>
                {item?.owner === +id && <Text>(You)</Text>}
              </View>

              <View style={WoDetailsStyles.oneView}>
                <View style={WoDetailsStyles.itemDateView}>
                  <Text style={WoDetailsStyles.reqDatesTxt}>
                    {moment(item?.date_created).format(YEARMONTHDATE.MMDDYYYY)}-
                    {moment(item?.date_created).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                </View>
                <View>
                  {lock ? (
                    <View style={WoDetailsStyles.eventStyle} />
                  ) : (
                    <View style={{flexDirection: 'row'}}>
                      <TouchableOpacity
                        style={WoDetailsStyles.threeview}
                        onPress={event =>
                          handleOpenModal(item?.id, event.nativeEvent.pageY)
                        }>
                        <View>
                          <Icon
                            name={Strings.ELLIPSISVERTICAL}
                            size={IconSizes.SMALL}
                          />
                        </View>
                      </TouchableOpacity>
                      {notesViewExpanded === true ? (
                        <Icon
                          name={Strings.CHEVRONDOWNOUTLINE}
                          size={IconSizes.VERYSMALL}
                          color={Colors.black2}
                          style={WoDetailsStyles.itemExpandingView}
                        />
                      ) : (
                        <Icon
                          name={Strings.CHEVRONBACK}
                          size={IconSizes.VERYSMALL}
                          color={Colors.black2}
                          style={WoDetailsStyles.itemExpandingView}
                        />
                      )}
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
        {notesViewExpanded === true && (
          <View>
            <View style={WoDetailsStyles.NotesDetailMainView}>
              {item?.content ? (
                <Text style={WoDetailsStyles.NotesDetailTextView}>
                  {item?.content}
                </Text>
              ) : (
                <Text style={WoDetailsStyles.NotesDetailTextView}>
                  {item?.notes}
                </Text>
              )}
            </View>
          </View>
        )}
      </View>

      {lock ? (
        <View style={WoDetailsStyles.lineCenterView2}>
          <View style={WoDetailsStyles.lineViewNotes2} />
        </View>
      ) : (
        <View style={WoDetailsStyles.lineCenterView}>
        <View style={WoDetailsStyles.lineViewNotes(orientation)} />
      </View>
      )}

      {lock ? (
        <View />
      ) : (
        <NoteEditDeleteModal
          visible={notesHistoryModalVisible && selectedItemId === item?.id}
          onClose={handleCloseModal}
          itemId={item?.id}
          item={item}
          params={params}
          action={action}
          when={when}
          iconPosition={iconPosition}
        />
      )}

      {/* {notesViewExpanded === true ? (
        <Icon
          name={Strings.CHEVRONDOWNOUTLINE}
          size={IconSizes.VERYSMALL}
          color={Colors.black2}
          style={WoDetailsStyles.itemExpandingView}
        />
      ) : (
        <Icon
          name={Strings.CHEVRONBACK}
          size={IconSizes.VERYSMALL}
          color={Colors.black2}
          style={WoDetailsStyles.itemExpandingView}
        />
      )} */}
    </View>
  );
};
const styles = StyleSheet.create({
  SelectedNote: {
    padding: 20,
    backgroundColor: Colors.tochableColor,
  },
});

export default NotesItem;
