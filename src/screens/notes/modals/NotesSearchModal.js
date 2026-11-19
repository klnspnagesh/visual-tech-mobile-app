import React from 'react';
import {View, Modal, Text, Pressable, Image, Platform, TouchableWithoutFeedback, Keyboard} from 'react-native';
import {theme} from '../../../theme';
import {ModalPositions} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
// import CustomText from '../../../components/atoms/CustomText';
import styles from './NoteDeleteModalStyles';
import NotesStyles from '../../notes/notesStyles';
const CloseImg = '../../../assets/Images/close.png';
import {SearchDimensions, scaleIconBox} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import Colors from '../../../utils/Colors';
import NoteDelete2Styles from './NoteDeleteModalStyles';
import {getWorkorderDetailsasync} from '../../../services/WorkOrderService';
import {searchNotesFilter} from '../../../utils/SearchUtils';
import {useFontSize} from '../../../components/FontSizeContext';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { notes_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const NotesSearchModal = ({
  handleNotesHistoryModal,
  handleModal,
  params,
  onOpen,
}) => {
  // const {fontSize, iconSize} = useFontSize();
  const {fontSize} = useFontSize();
  const [search, setSearch] = React.useState('');
  const {sono, custNo} = params;
  const [noteListforFilter, setNoteListforFilter] = React.useState(null);

  const searchFilterFunction = text => {
    searchNotesFilter(text, noteListforFilter, setSearch);
  };

  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setNoteListforFilter(res?.notes);
  }, [sono, custNo]);

  React.useEffect(() => {
    setSearch('');
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails]);

  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}>
              <KeyboardAvoidingView
             style={{flex: 1}}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
             >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
      <View onPress={()=>{Keyboard.dismiss();handleNotesHistoryModal()}} style={styles.modalfirst}>
        <View style={styles.centeredView2}>
          <View style={styles.pswdmodalView2}>
            <View contentContainerStyle={styles.scrollViewContent}>
              <View style={styles.modalContent2}>
                {/* <View style={styles.close}> */}
                <ModalHeader
                  title={Strings.NOTEHISEARCH}
                  onClose={()=>{Keyboard.dismiss();handleNotesHistoryModal()}}
                  closeTestID={notes_test_ids.notes_search_modal_close}
                  closeIcon={
                    <Image
                      source={require(CloseImg)}
                      // style={{width: theme.iconSize.px22, height: theme.iconSize.px22}}
                      // scaleIconBox so the image follows the user's icon size setting.
                      style={{
                        width: scaleIconBox(theme.iconSize.px22),
                        height: scaleIconBox(theme.iconSize.px22),
                      }}
                    />
                  }
                  radius={10}
                />
                {/* <View */}
                {/*   style={[ */}
                {/*     styles.close, */}
                {/*     { */}
                {/*       // backgroundColor: Colors.modalHeaderBg, */}
                {/*       borderTopLeftRadius: 10, */}
                {/*       borderTopRightRadius: 10, */}
                {/*     }, */}
                {/*   ]}> */}
                {/*   <CustomText */}
                {/*     // txtStyle={styles.headertext(fontSize)} */}
                {/*     txtStyle={[ */}
                {/*       styles.headertext(fontSize), */}
                {/*       // {color: Colors.modalHeaderText}, */}
                {/*     ]} */}
                {/*     text={Strings.NOTEHISEARCH} */}
                {/*   /> */}
                {/*   <Pressable */}
                {/*     testID={notes_test_ids.notes_search_modal_close} */}
                {/*     accessible={true} */}
                {/*     accessibilityLabel={notes_test_ids.notes_search_modal_close} */}
                {/*     onPress={()=>{Keyboard.dismiss();handleNotesHistoryModal()}}> */}
                {/*     <Image */}
                {/*       source={require(CloseImg)} */}
                {/*       style={styles.img2(iconSize)} */}
                {/*     /> */}
                {/*   </Pressable> */}
                {/* </View> */}
                <View style={NotesStyles.searchTop2}>
                  <Search
                    onChangeText={text => searchFilterFunction(text)}
                    value={search}
                    width={SearchDimensions.WIDTH2}
                    height={SearchDimensions.HEIGHT}
                    backgroundColor={Colors.searchbgColor}
                    placeholder={Strings.SEARCH}
                    inputStyle={{fontFamily: theme.fontFamily.medium}}
                    borderBottomWidth={2}
                    borderBottomColor={Colors.shadowColor}
                  />
                </View>
                <View style={NoteDelete2Styles.buttonsMainView5}>
                  <Pressable
                    testID={notes_test_ids.notes_search_modal_save}
                    accessible={true}
                    accessibilityLabel={notes_test_ids.notes_search_modal_save}>
                    <View style={NoteDelete2Styles.button2View5}>
                      <Text style={NoteDelete2Styles.button2Text(fontSize)}>
                        SAVE
                      </Text>
                    </View>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        </View>
      </View>
      </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default NotesSearchModal;
