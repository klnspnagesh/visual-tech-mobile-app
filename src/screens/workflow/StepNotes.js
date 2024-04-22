import React, {useState, useEffect} from 'react';
import {View, Text, TouchableOpacity, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import moment from 'moment';
import NoteEditDeleteModal from '../notes/modals/NoteEditDeleteModal';
import {WoDetailsStyles} from '../workorderdetails/WoDetailsStyles';
import {FlexProps, IconSizes, YEARMONTHDATE} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {WorkFlowStyles} from './WorkFlowStyles';
import {useFontSize} from '../../components/FontSizeContext';

const StepNotes = ({
  item,
  params,
  action,
  refresh,
  selectedNoteId,
  lock,
  id,
  when,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [sItem, setItem] = useState(item);
  const [notesViewExpanded, setNotesViewExpanded] = useState(true);
  const [notesHistoryModalVisible, setNotesHistoryModalVisible] =
    useState(false);
  const [selectedItemId, setSelectedItemId] = useState('');
  // const [iconPosition, setIconPosition] = useState(0);
  useEffect(() => {
    setSelectedItemId('');
    setNotesHistoryModalVisible(false);
    setItem(item);
  }, [item, refresh]);

  // const handleOpenModal = (itemId, position) => {
  //   setSelectedItemId(itemId);
  //   setIconPosition(position);
  //   setNotesHistoryModalVisible(true);
  // };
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
        ]}>
        <View>
          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
            <Text style={WorkFlowStyles.StepNOTESTEXT(fontSize)}>Notes :</Text>
            {/* {notesViewExpanded === true ? (
              <TouchableOpacity
                onPress={() => setNotesViewExpanded(!notesViewExpanded)}>
                <Icon
                  name={Strings.CHEVRONDOWNOUTLINE}
                  size={IconSizes.VERYSMALL}
                  color={Colors.black2}
                  style={{marginLeft: 4, marginTop: 5}}
                />
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                onPress={() => setNotesViewExpanded(!notesViewExpanded)}>
                <Icon
                  name={Strings.CHEVRONBACK}
                  size={IconSizes.VERYSMALL}
                  color={Colors.black2}
                  style={{marginLeft: 5, marginTop: 5}}
                />
              </TouchableOpacity>
            )} */}
          </View>

          <View style={{flexDirection: FlexProps.DIRECTIONROW}}>
            {/* <View>
              <Icon
                name={'pencil'}
                size={IconSizes.VERYSMALL}
                style={{marginRight: 5}}
              />
            </View> */}
            {/* <Text style={WoDetailsStyles.reqDatesTxt}>
              {moment(new Date()).format(YEARMONTHDATE.MMDDYYYY)}-
              {moment(new Date()).format(YEARMONTHDATE.HHMMA)}
            </Text> */}

            {/* <View>
              {notesViewExpanded === true ? (
                <TouchableOpacity
                  onPress={() => setNotesViewExpanded(!notesViewExpanded)}>
                  <Icon
                    name={Strings.CHEVRONDOWNOUTLINE}
                    size={IconSizes.VERYSMALL}
                    color={Colors.black2}
                    style={styles.iconStyle}
                  />
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => setNotesViewExpanded(!notesViewExpanded)}>
                  <Icon
                    name={Strings.ARROWUP}
                    size={IconSizes.VERYSMALL}
                    color={Colors.black2}
                    style={styles.iconStyle}
                  />
                </TouchableOpacity>
              )}
            </View> */}
          </View>
        </View>
        <View style={WoDetailsStyles.IconNoteView}>
          <View style={WoDetailsStyles.threeiconsView}>
            <View style={WoDetailsStyles.oneView}>
              {/* <Image
                  source={
                    notesViewExpanded
                      ? require('../../assets/Images/profile.png')
                      : require('../../assets/Images/profile.png')
                  }
                  size={IconSizes.SMALL}
                  color={Colors.shadow}
                /> */}
              {/* <Text
                  style={WoDetailsStyles.StepNoteSubjectView}
                  numberOfLines={1}>
                  {item?.title}
                </Text> */}
              {/* {item?.owner === +id && <Text>(You)</Text>}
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
                )} */}
            </View>

            {/* <View>
                <Text>hiiiiii</Text>
              </View> */}

            <View style={WoDetailsStyles.oneView}>
              {/* <View></View>
                <Text>Note</Text> */}
              {/* <View style={WoDetailsStyles.itemDateView}>
                  <Text style={WoDetailsStyles.reqDatesTxt}>
                    {moment(item?.date_created).format(YEARMONTHDATE.MMDDYYYY)}-
                    {moment(item?.date_created).format(YEARMONTHDATE.HHMMA)}
                  </Text>
                </View> */}
              {/* <View>
                  {lock ? (
                    <View style={WoDetailsStyles.eventStyle} />
                  ) : (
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
                  )}
                </View> */}
            </View>
          </View>
        </View>

        {notesViewExpanded === true && (
          <View>
            <View>
              {item?.content ? (
                <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
                  {item?.content}
                </Text>
              ) : (
                <Text style={WoDetailsStyles.NotesDetailTextView(fontSize)}>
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
          {/* <View style={WoDetailsStyles.lineViewNotes} /> */}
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
          // iconPosition={iconPosition}
        />
      )}
    </View>
  );
};
const styles = StyleSheet.create({
  noteView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  iconStyle: {marginLeft: 4, marginTop: 2},
  SelectedNote: {
    // padding: 20,
    // backgroundColor: Colors.tochableColor,
  },
});

export default StepNotes;
