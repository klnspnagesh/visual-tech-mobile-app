import React from 'react';
import {View, Text, Modal, Pressable, Image} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import {ADDEDITNOTE} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {WoDetailsStyles} from '../../workorderdetails/WoDetailsStyles';
import Strings from '../../../utils/Strings';
import styles from './NoteDeleteModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import {notes_test_ids} from '../../../utils/AutomationTestId';
const AddMainImg = '../../../assets/Images/AddMain.png';

const NoteSearchHeaderModal = ({
  visible,
  onClose,
  iconPosition,
  params,
  screenName,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const modalTopPosition = iconPosition - 29;
  const navigation = useNavigation();

  return (
    <View>
      <Modal visible={visible} animationType="fade" transparent supportedOrientations={['portrait', 'landscape']}>
        <Pressable
          testID={notes_test_ids.note_search_header_backdrop}
          accessible={true}
          accessibilityLabel={notes_test_ids.note_search_header_backdrop}
          activeOpacity={1}
          style={styles.modalContainer3}
          onPress={onClose}>
          <View style={[styles.modalContent4, {top: modalTopPosition}]}>
            <Pressable
              testID={notes_test_ids.note_search_header_add}
              accessible={true}
              accessibilityLabel={notes_test_ids.note_search_header_add}
              onPress={() => {
                SubNavigation({
                  to: ADDEDITNOTE,
                  params: {...params, flag: true, action: screenName}, // Add flag: true to params
                  navigation: navigation,
                });
              }}>
              <View style={WoDetailsStyles.iconandText2}>
                <Image
                  source={require(AddMainImg)}
                  style={WoDetailsStyles.addImage2(iconSize)}
                />
                <Text style={WoDetailsStyles.addText2(fontSize)}>
                  {Strings.ADDTION}
                </Text>
              </View>
            </Pressable>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default NoteSearchHeaderModal;
