import {Image, Text, TouchableOpacity, View} from 'react-native';
import React, {useState} from 'react';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NotesHistoryModal from './NotesHistoryModal';
import {WoDetailsStyles} from './WoDetailsStyles';
import NotesStyles from '../notes/notesStyles';
import Strings from '../../utils/Strings';
import {IconSizes, YEARMONTHDATE} from '../../utils/Values';
import Colors from '../../utils/Colors';

const NotesItem = ({item, navigation}) => {
  const [notesViewExpanded, setnotesViewExpanded] = useState(true);
  const [NoteshistoryModal, setNoteshistoryModal] = useState(false);
  const [isArray, setIsArray] = useState('');

  const handlesModal = () => {
    setIsArray(item.id);
  };
  const handleCloseFun = () => {
    setNoteshistoryModal(false);
    setIsArray('');
  };
  return (
    <View>
      <View key={item.id} style={WoDetailsStyles.NotesDisplayMainView}>
        <TouchableOpacity
          style={WoDetailsStyles.IconNoteView}
          onPress={() => setnotesViewExpanded(!notesViewExpanded)}>
          <View style={WoDetailsStyles.IconNoteView}>
            <View style={WoDetailsStyles.threeview}>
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
                {item.owner}
              </Text>
            </View>

            <View style={WoDetailsStyles.threeview}>
              <View>
                <Text style={WoDetailsStyles.reqDatesTxt}>
                  {moment(item.date_created).format(YEARMONTHDATE.MMDDYYYY)} -{' '}
                  {moment(item.date_created).format(YEARMONTHDATE.HHMMA)}
                </Text>
              </View>
              <View>
                <TouchableOpacity onPress={() => handlesModal()}>
                  <View>
                    <Icon name={'ellipsis-vertical'} size={IconSizes.SMALL} />
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableOpacity>

        {notesViewExpanded === true && (
          <View>
            <View style={WoDetailsStyles.NotesDetailMainView}>
              <Text style={WoDetailsStyles.NotesDetailTextView}>
                {item.content}
              </Text>
            </View>
            <View style={NotesStyles.viewNoteBouttom} />
          </View>
        )}
        {isArray === item.id && (
          <View style={WoDetailsStyles.collapseView}>
            <View>
              <View style={WoDetailsStyles.editView}>
                <View style={WoDetailsStyles.pencil}>
                  <TouchableOpacity onPress={() => setNoteshistoryModal(true)}>
                    <View style={WoDetailsStyles.iconandText}>
                      <Image
                        source={require('../../assets/Images/history.png')}
                        style={WoDetailsStyles.histImage}
                      />
                      <Text style={WoDetailsStyles.editText}>
                        {Strings.HISTORY}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </View>
        )}
      </View>
      <NotesHistoryModal
        handleNotesHistoryModal={() => handleCloseFun()}
        handleModal={NoteshistoryModal}
        navigation={navigation}
        params={item}
      />
    </View>
  );
};

export default NotesItem;
