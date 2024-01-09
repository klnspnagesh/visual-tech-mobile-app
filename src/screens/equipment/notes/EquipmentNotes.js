import React from 'react';
import {View, TouchableOpacity, Image, Text, FlatList} from 'react-native';
import {IconSizes} from '../../../utils/Values';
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
import {notesOfEquipmentFakeFios} from '../../../fakefios/response_1690976881151';

const EquipmentNotes = ({route, navigation}) => {
  const [NotesExpanded, setNotesExpanded] = React.useState(false);
  const [Notes, setNotes] = React.useState([]);

  const funExpand = item => {
    switch (item) {
      case Strings.WODETAILSNOTES:
        setNotesExpanded(!NotesExpanded);
        break;
      default:
        break;
    }
  };

  React.useEffect(() => {
    setNotes(notesOfEquipmentFakeFios);
  }, []);
  return (
    <View style={WoDetailsStyles.mainView}>
      <Collapse
        isExpanded={!NotesExpanded}
        onToggle={isExpanded => setNotesExpanded(isExpanded)}>
        <CollapseHeader>
          <View style={WoDetailsStyles.notes}>
            <TouchableOpacity
              onPress={() => funExpand(Strings.WODETAILSNOTES)}
              style={WoDetailsStyles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.Notes}>
                  <Image
                    source={require('../../../assets/Images/EditIcon.png')}
                    style={WoDetailsStyles.newPencilIcon}
                  />
                  <Text style={WoDetailsStyles.collapseNotes}>
                    {Strings.NOTES} ({Notes?.length})
                  </Text>
                  <Icon
                    name={
                      !NotesExpanded
                        ? Strings.ARROWUP
                        : Strings.CHEVRONDOWNOUTLINE
                    }
                    size={IconSizes.VERYSMALL}
                    color={Colors.shadow}
                    style={WoDetailsStyles.iconsView}
                  />
                </View>
                <View>
                  <View style={WoDetailsStyles.communicationadd}>
                    <TouchableOpacity>
                      <Icon
                        name={'add'}
                        size={IconSizes.LARGE}
                        color={Colors.shadow}
                        style={WoDetailsStyles.iconStyle}
                      />
                    </TouchableOpacity>
                    <TouchableOpacity>
                      <Image
                        source={require('../../../assets/Images/ForwardArrow.png')}
                        style={WoDetailsStyles.forwardArrowView}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </View>
        </CollapseHeader>
        <CollapseBody>
          <FlatList
            data={Notes?.sort((a, b) => b.id - a.id).slice(0, 3)}
            extraData={Notes}
            keyExtractor={item => item.id}
            initialNumToRender={Notes?.length}
            renderItem={({item}) => (
              <NotesItem item={item} params={route.params} action={false} />
            )}
          />
        </CollapseBody>
      </Collapse>
    </View>
  );
};

export default EquipmentNotes;
