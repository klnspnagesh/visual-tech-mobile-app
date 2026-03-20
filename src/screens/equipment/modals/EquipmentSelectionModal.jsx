import React, { useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Pressable,
  FlatList,
} from 'react-native';
import Colors from '../../../utils/Colors';
import { getUserFromStorageAsync } from '../../../services/LocalStorage';
import db from '../../../sqlDatabase/SqliteMainDb';
import AddEquipmentCard from '../components/AddEquipmentCard';
import { MathTruncStringHandler } from '../../../components/MathTruncHandler';
import { ADD_WORKFLOW_PAGE, Varaitions } from '../../../utils/constants';
import { FontsFamily } from '../../../utils/Values';
import { HandleModeChange } from '../../../utils/OrientationChange';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';

const EquipmentSelectionModal = ({
  visible,
  onClose,
  customerId,
  handleEquipSelection
}) => {
  const { width, height } = useWindowDimensions();
  const orientation = HandleModeChange();
  console.log(orientation, 'orientation')
  const [equipList, setEquipList] = React.useState([]);
  const [filteredEquipments, setFilteredEquipments] = React.useState([]);
  const modalWidth = width * 0.9;   // 90% of screen width
  const modalHeight = Math.min(height * 0.8); // 60% of screen height

  const getCustomerEquipmentList = async () => {
    // const woid = route?.params?.sono;
    // const wowfid = route?.params?.work_order_workflow_id;
    // const sponsor_id = await getUserFromStorageAsync();
    const query = `SELECT * FROM equipment WHERE customer_id = ?`;

    const params = [customerId];

    db.transaction(tx => {
      tx.executeSql(
        query,
        params,
        (_, results) => {
          console.log(results, 'hyegvdhveguhjvgfue')
          if (results.rows.length > 0) {
            const eqptAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              eqptAllData.push(results.rows.item(i));
            }
            console.log(eqptAllData, 'eqptAllData')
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

  useEffect(() => {
    console.log(visible, 'huefuheifhbeifbhi')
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
      // fontSize={fontSize}
      // handleEqipCard={handleEqipCard}
      pageName={ADD_WORKFLOW_PAGE}
      handleEquipSelectionInAddWorkflow={handleEquipSelection}
    // woWfId={route?.params?.work_order_workflow_id}
    // navigation={navigation}
    // sono={route?.params?.sono}
    // globalProcessing={globalProcessing}
    // setGlobalProcessing={setGlobalProcessing}
    // type={'custEpmnt'}
    // addToCurrentEquipments={addToCurrentEquipments}
    // creation_type={route?.params.creation_type}
    // custNo={route?.params?.custNo}
    // getCustomerEquipmentList={getCustomerEquipmentList}
    // getWoWfEquipmentList={getWoWfEquipmentList}
    // route={route}
    // setBulkSave={setBulkSave}
    // bulkSave={bulkSave}
    // assignmentId={assignmentId}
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
      <View style={styles.overlay}>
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <View>
                <Text style={styles.title}>Please select equipment</Text>
              </View>
              <View>
                <Pressable
                  onPress={onClose}>
                  <CloseIcon width={24} height={24} />
                </Pressable>
              </View>
            </View>
            <FlatList
              data={filteredEquipments}
              keyExtractor={item => {
                MathTruncStringHandler(item?.equipment_id);
              }}
              renderItem={renderEquipItem}
              // contentContainerStyle={{paddingBottom: 180}}
              showsVerticalScrollIndicator={false}
              style={{ flex: 1 }}
              ListEmptyComponent={() => (
                <Text >
                  No Customer Equipment found
                </Text>
              )}
            />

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
      </View>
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
  title: {
    fontSize: 18,
    fontFamily: FontsFamily.SOFIAPROBOLD,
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