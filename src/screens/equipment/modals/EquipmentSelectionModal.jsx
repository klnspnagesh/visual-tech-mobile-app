import React, { useEffect } from 'react';
// import {
  // Modal,
  // View,
  // Text,
  // StyleSheet,
  // useWindowDimensions,
  // Pressable,
  // FlatList,
  // KeyboardAvoidingView,
// } from 'react-native';
import {
  Modal,
  View,
  StyleSheet,
  useWindowDimensions,
  FlatList,
  KeyboardAvoidingView,
} from 'react-native';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import EmptyListView from '../../../components/molecules/EmptyListView';

import db from '../../../sqlDatabase/SqliteMainDb';
import AddEquipmentCard from '../components/AddEquipmentCard';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { ADD_WORKFLOW_PAGE, Varaitions } from '../../../utils/constants';
import {theme} from '../../../theme';
import { SearchDimensions } from '../../../utils/Values';
import { HandleModeChange } from '../../../utils/OrientationChange';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import Search from '../../workorder/search/Search';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const EquipmentSelectionModal = ({
  visible,
  onClose,
  customerId,
  handleEquipSelection,
}) => {
  const { width, height } = useWindowDimensions();
  const orientation = HandleModeChange();
  const [equipList, setEquipList] = React.useState([]);
  const [filteredEquipments, setFilteredEquipments] = React.useState([]);
  const [searchText, setSearchText] = React.useState('');
  const modalWidth = width * 0.9;   // 90% of screen width
  const modalHeight = Math.min(height * 0.8); // 60% of screen height

  const getCustomerEquipmentList = async () => {
    const query = `SELECT * FROM equipment WHERE customer_id = ?`;

    const params = [customerId];

    db.transaction(tx => {
      tx.executeSql(
        query,
        params,
        (_, results) => {
          if (results.rows.length > 0) {
            const eqptAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              eqptAllData.push(results.rows.item(i));
            }
            setEquipList(eqptAllData);
            setFilteredEquipments(eqptAllData);
          } else {
            setEquipList([]);
            setFilteredEquipments([]);
          }
        },
        (_, error) => { },
      );
    });
  };

  const searchFilterFunction = text => {
    const lowercaseText = text?.toLowerCase();
    const matchedEquipments = text
      ? [...equipList].filter(
          item =>
            item?.equipment_type
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.manufacturer_code?.toLowerCase().includes(lowercaseText) ||
            item?.serial_number?.toLowerCase().includes(lowercaseText) ||
            item?.model_number?.toLowerCase().includes(lowercaseText),
        )
      : equipList;
    setFilteredEquipments(matchedEquipments);
    setSearchText(text);
  };

  useEffect(() => {
    if (visible) {
      getCustomerEquipmentList();
    }
  }, [])

  const handleSelectedEquipment = (item) => {
    handleEquipSelection(item);
  }

  const renderEquipItem = ({ item }) => (
    <AddEquipmentCard
      item={item}
      pageName={ADD_WORKFLOW_PAGE}
      handleEquipSelectionInAddWorkflow={handleEquipSelection}
    />
  );

  return (
    <Modal
      transparent
      visible={visible}
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      propagateSwipe={true}
    >
      <KeyboardAvoidingView style={styles.overlay}>
        <View
          style={[
            styles.modalContainer,
            {
              width: modalWidth,
              height: modalHeight,
            },
          ]}
        >
          <View style={{ flex: 1 }}>
            <ModalHeader
              title="Please select equipment"
              onClose={onClose}
              closeTestID={equipment_test_ids.equipment_selection_modal_close}
              inset={6}
              radius={8}
            />
            {/* <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}> */}
            {/* <View style={[{ flexDirection: 'row', justifyContent: 'space-between' }, styles.header]}> */}
              {/* <View style={{ flexShrink: 1 }}> */}
                {/* <Text style={styles.title}>Please select equipment</Text> */}
                {/* <Text style={[styles.title, styles.headerText]}>Please select equipment</Text> */}
              {/* </View> */}
              {/* <View> */}
                {/* <Pressable */}
                  {/* testID={equipment_test_ids.equipment_selection_modal_close} */}
                  {/* accessible={true} */}
                  {/* accessibilityLabel={equipment_test_ids.equipment_selection_modal_close} */}
                  {/* onPress={onClose}> */}
                  {/* <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
                {/* </Pressable> */}
              {/* </View> */}
            {/* </View> */}
            <View style={{flex: 1}}>
              {equipList?.length > 3 && (
              <View style={{ width: '99%' }}>
                <Search
                  onChangeText={text => searchFilterFunction(text)}
                  placeholder={Strings.SEARCH}
                  value={searchText}
                  width={'98%'}
                  height={SearchDimensions.HEIGHT}
                  borderWidth={1}
                  borderColor={Colors.gray4}
                  elevation={5}
                  backgroundColor={Colors.white}
                  inputStyle={{
                    fontFamily: theme.fontFamily.medium,
                    fontSize: theme.fontSize.md,
                    height: 42,
                    marginTop: 2,
                  }}
                  borderBottomWidth={4}
                  borderBottomColor={Colors.shadowColor}
                  isIconVisible={true}
                />
              </View>
              )}
              <View style={{flex: 1}}>
                <FlatList
                  data={filteredEquipments}
                  keyExtractor={item => {
                    MathTruncStringHandler(item?.equipment_id);
                  }}
                  renderItem={renderEquipItem}
                  keyboardShouldPersistTaps={'handled'}
                  showsVerticalScrollIndicator={false}
                  style={{ flex: 1 }}
                  ListEmptyComponent={() => (
                    <EmptyListView message={Strings.NO_CUSTOMER_EQUIPMENT_FOUND} />
                  )}
                />
              </View>
            </View>

          </View>
          {/* <View style={{flexDirection: 'row', justifyContent: 'center', marginTop:'auto',paddingTop: 10,}}>
                    <Pressable onPress={onClose} style={styles.button}>
                        <Text style={{ color: '#fff' }}>Close</Text>
                    </Pressable>
                    <Pressable onPress={onClose} style={styles.button}>
                        <Text style={{ color: '#fff' }}>Add Equipment</Text>
                    </Pressable>
                  </View> */}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default EquipmentSelectionModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 6,
    elevation: 5,
  },
  // Red header bar, pulled out over the card's padding (6 in modalContainer)
  // so it runs edge to edge.
  header: {
    alignItems: 'center',
    marginTop: -6,
    marginHorizontal: -6,
    marginBottom: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  // marginBottom 16 on title spaced it from the list; the bar's own
  // marginBottom does that now.
  headerText: {
    marginBottom: 0,
    // color: Colors.modalHeaderText,
  },
  title: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.bold,
    marginBottom: 16,
    color: Colors.blue7
  },
  button: {
    flex: 1,
    marginTop: 'auto',
    backgroundColor: Colors.blue7,
    padding: 8,
    borderRadius: 8,
    alignItems: 'center',
    margin: 8,
  },
});