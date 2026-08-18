import React from 'react';
import {View, Image, Text, FlatList,Pressable} from 'react-native';
import {IconSizes, increaseIconSize} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Strings from '../../../utils/Strings';
import Icon from 'react-native-vector-icons/Ionicons';
import NotesItem from '../../workorderdetails/NotesItem';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {ADDEDITNOTE, WINDOWHEIGHT} from '../../../utils/constants';
import {getNotesBasedOnIds} from '../../../services/NotesService';
import {useIsFocused} from '@react-navigation/native';
import Loader from '../../../utils/Loader';
import {useFontSize} from '../../../components/FontSizeContext';
import {equipment_test_ids} from '../../../utils/AutomationTestId';

const EquipmentNotes = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const {custNo, customerName } = route?.params?.route?.params
    ? route?.params?.route?.params
    : route?.params?.route;
  const {sono} = route?.params;

  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [Notes, setNotes] = React.useState([]);
  const [uid] = React.useState(route.params.id);
  const isFocused = useIsFocused();
  const [HighlightedNoteId, setHighlightedNoteId] = React.useState(null);
  const [loading, setLoading] = React.useState(true);

  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      default:
        break;
    }
  };

  const newHighlightedNoteIdPush = noteId => {
    setHighlightedNoteId(noteId);
  };

  const newNotePush = note => {
    setNotes(prevNotes => {
      const existingNoteIds = prevNotes.map(rec => String(rec?.id));

      if (!existingNoteIds.includes(String(note?.id))) {
        return [...prevNotes, note];
      }
      const updatedNotes = prevNotes.map(rec =>
        String(rec?.id) === String(note?.id) ? note : rec,
      );

      return updatedNotes;
    });
  };

  const removeNotePush = noteId => {
    setNotes(prevNotes => prevNotes.filter(note => note.id !== noteId));
  };

  React.useEffect(() => {
    let newListNotes = [];
    setLoading(true);
    getNotesBasedOnIds(sono, route?.params?.equipmentId, 0, 0)
      .then(res => {
        res?.data?.workflow_step_notes?.map(source => {
          const {modified_date, id, created_by, title, notes} = source;
          const mappedObject = {
            content: notes,
            date_created: modified_date,
            id: id,
            owner: created_by,
            title: title,
          };
          newListNotes.push(mappedObject);
        });
        setNotes(newListNotes);
      })
      .catch(error => {})
      .finally(() => {
        setLoading(false);
      });
  }, [route?.params?.equipmentId, sono]);

  return (
    <View style={WoDetailsStyles.mainView}>
      <Collapse
        isExpanded={!NotesExpanded}
        onToggle={isExpanded => setNotesExpanded(isExpanded)}>
        <CollapseHeader>
          <View style={WoDetailsStyles.notes}>
            <Pressable
              testID={equipment_test_ids.equipment_notes_section_toggle}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_notes_section_toggle}
              onPress={() => funExpand(Strings.WODETAILSNOTES)}
              style={WoDetailsStyles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.Notes}>
                  <Image
                    source={require('../../../assets/Images/EditIcon.png')}
                    style={WoDetailsStyles.newPencilIcon(iconSize)}
                  />
                  <Text style={WoDetailsStyles.collapseNotes(fontSize)}>
                    {Strings.NOTES} ({Notes?.length})
                  </Text>
                  <Icon
                    name={
                      !NotesExpanded
                        ? Strings.ARROWUP
                        : Strings.CHEVRONDOWNOUTLINE
                    }
                    size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                    color={Colors.shadow}
                    style={WoDetailsStyles.iconsView}
                  />
                </View>
                <View>
                  <View style={WoDetailsStyles.communicationadd}>
                    <Pressable
                      testID={equipment_test_ids.equipment_notes_add_icon}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_notes_add_icon}
                      onPress={() => {
                        SubNavigation({
                          to: ADDEDITNOTE,
                          params: {
                            sono: sono,
                            equipmentId: route?.params?.equipmentId,
                            custNo: custNo,
                            customerName: customerName,
                            work_order_workflow_id: 0,
                            workorder_step_id: 0,
                            action: Strings.WORKORDERNOTE,
                            flag: true,
                            isEquipmentNotes: true,
                            newNotePush: newNotePush,
                            newHighlightedNoteIdPush: newHighlightedNoteIdPush,
                          },
                          navigation: navigation,
                        });
                      }}>
                      <Icon
                        name={'add'}
                        size={increaseIconSize(IconSizes.LARGE, iconSize)}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                    </Pressable>
                  </View>
                </View>
              </View>
            </Pressable>
          </View>
        </CollapseHeader>
        <CollapseBody>
          {!loading ? (
            <FlatList
              data={Notes?.sort((a, b) => b.id - a.id)}
              extraData={Notes}
              keyExtractor={item => item.id}
              initialNumToRender={Notes?.length}
              renderItem={({item}) => (
                <NotesItem
                  item={item}
                  params={{
                    ...route?.params?.route?.params,
                    isEquipmentNotes: true,
                    newNotePush: newNotePush,
                    newHighlightedNoteIdPush: newHighlightedNoteIdPush,
                    sono: sono,
                  }}
                  action={true}
                  refresh={isFocused}
                  selectedNoteId={HighlightedNoteId}
                  id={uid}
                  when={removeNotePush}
                />
              )}
            />
          ) : (
            <View style={{marginTop: (WINDOWHEIGHT * 30) / 100}}>
              <Loader />
            </View>
          )}
        </CollapseBody>
      </Collapse>
    </View>
  );
};

export default EquipmentNotes;
