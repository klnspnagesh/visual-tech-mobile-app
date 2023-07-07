import React from 'react';
import {
  View,
  Modal,
  Text,
  TouchableOpacity,
  FlatList,
  Image,
  ScrollView,
} from 'react-native';
import {ModalPositions} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import styles from './NoteDeleteModalStyles';
import NotesStyles from '../../notes/notesStyles';
const CloseImg = '../../../assets/Images/close.png';
import {SearchDimensions, FontsFamily} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import Colors from '../../../utils/Colors';
import NoteDelete2Styles from './NoteDeleteModalStyles';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../../services/WorkOrderService';
import {useIsFocused} from '@react-navigation/native';
import Loader from '../../../utils/Loader';
import NotesItem from '../../workorderdetails/NotesItem';
import {searchNotesFilter} from '../../../utils/SearchUtils';

const NotesSearchModal = ({
  handleNotesHistoryModal,
  handleModal,
  params,
  onOpen,
}) => {
  const [search, setSearch] = React.useState('');
  const {sono, custNo} = params;
  const [WoData, setWoData] = React.useState(null);
  const isFocused = useIsFocused();
  const [noteList, setNoteList] = React.useState([]);
  const [noteListforFilter, setNoteListforFilter] = React.useState(null);

  const searchFilterFunction = text => {
    searchNotesFilter(text, noteListforFilter, setNoteList, setSearch);
  };


  const getWorkOrdersDetails = React.useCallback(async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(sono, user, custNo);
    setNoteListforFilter(res?.notes);
    setNoteList(res?.notes);
    setWoData(res);
  }, [sono, custNo]);

  React.useEffect(() => {
    setSearch('');
    getWorkOrdersDetails();
  }, [getWorkOrdersDetails]);

  if (!WoData) {
    return (
      <View style={NotesStyles.loaderView}>
        <Loader />
      </View>
    );
  }
  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}>
      <View onPress={handleNotesHistoryModal} style={styles.modalfirst}>
        <View style={styles.centeredView2}>
          <View style={styles.pswdmodalView2}>
            <View contentContainerStyle={styles.scrollViewContent}>
              <View style={styles.modalContent2}>
                <View style={styles.close}>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={Strings.NOTEHISEARCH}
                  />
                  <TouchableOpacity onPress={handleNotesHistoryModal}>
                    <Image source={require(CloseImg)} style={styles.img2} />
                  </TouchableOpacity>
                </View>
                <View style={NotesStyles.searchTop2}>
                  <Search
                    onChangeText={text => searchFilterFunction(text)}
                    value={search}
                    width={SearchDimensions.WIDTH2}
                    height={SearchDimensions.HEIGHT}
                    backgroundColor={Colors.searchbgColor}
                    placeholder={Strings.SEARCH}
                    inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                    borderBottomWidth={2}
                    borderBottomColor={Colors.shadowColor}
                  />
                </View>
                {/* <ScrollView contentContainerStyle={styles.scrollViewContent}>
                <ScrollView style={styles.contentScrollView}>
                  <View style={styles.contentheadertext2}>
                    <FlatList
                      data={noteList?.sort((a, b) => b.id - a.id)}
                      extraData={noteList}
                      keyExtractor={item => item.id}
                      initialNumToRender={noteList?.length}
                      renderItem={({item}) => (
                        <NotesItem
                          item={item}
                          params={params}
                          lock={true}
                          refresh={isFocused}
                        />
                      )}
                    />
                  </View>
                </ScrollView>
                </ScrollView> */}
            <View style={NoteDelete2Styles.buttonsMainView5}>
              <TouchableOpacity>
                <View style={NoteDelete2Styles.button2View5}>
                  <Text style={NoteDelete2Styles.button2Text}>SAVE</Text>
                </View>
              </TouchableOpacity>
            </View>
              </View>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default NotesSearchModal;
