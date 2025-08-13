import {FlatList, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import AddEquipHeader from './AddEquipHeader';
import {SafeAreaView} from 'react-native-safe-area-context';
import {
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {ADDEQUIPMENT, CREATEEQUIPMENT, notesTagsTypes, Varaitions} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {fetchEquipmentDetails} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {HandleModeChange} from '../../../utils/OrientationChange';
import AddEquipmentCard from './AddEquipmentCard';
import db from '../../../sqlDatabase/SqliteMainDb';
import {generateUuidGlobal, generateUuiduuidv4} from '../../../services/Uuid';
import {getTagsByReferenceId, insertWorkorderEquipment} from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import {getTransactionIdFun} from '../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {
  handleBulkEquipmentSaveDelete,
  handleBulkEquipmentSaveDeleteOfline,
} from '../../../services/EquipmentServices';
import useIsConnected from '../../../components/atoms/useIsConnected';
import Search from '../../workorder/search/Search';
import Strings from '../../../utils/Strings';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import { postTagsAsync } from '../../../services/TagService';
import { deleteTagAsync, deleteTagByIdLocal } from '../../../services/WorkOrderService';

const AddEquipment = ({route, navigation}) => {
  const {sono} = route?.params;
  const {fontSize, iconSize} = useFontSize();
  const [equipList, setEquipList] = React.useState([]);
  const [filteredEquipments, setFilteredEquipments] = React.useState([]);
  const [woEquipList, setWoEquipList] = React.useState([]);
  const [removedEquip, setRemovedEquip] = React.useState([]);
  const [bulkSave, setBulkSave] = React.useState(false);
  const [searchText, setSearchText] = React.useState('');
  const [globalProcessing, setGlobalProcessing] = React.useState(false); // Shared processing state
  let orientation = HandleModeChange();
  const isConnected = useIsConnected();

  const {setWorkOrderList} = useTabData();

  const uiBackHandler = () => {
    if (
      route?.params?.creation_type === 'Duplicate' &&
      route?.params?.onPressing !== Strings.CREATE_NEW &&
      route?.params?.pageName !== 'Customer' &&
      route?.params?.pageName !== 'equipment'
    ) {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {...route?.params, creation_type: ''},
      });
    } else {
      navigation.goBack();
    }
  };

  const refreshnewEquipment = equipement => {
    navigation.goBack();
  };

  // const fetchEquipments = React.useCallback(async () => {
  //   const equipmentList = await fetchEquipmentDetails(sono);
  //   setEquipList(equipmentList);
  // }, [sono]);

  const getCustomerEquipmentList = React.useCallback(
    async route => {
      const isWorkOrder = route?.params?.pageName !== 'workorder';

      const query =
        route?.params.creation_type === 'Duplicate' ||
        route?.params.pageName === 'workflows'
          ? `SELECT * FROM equipment WHERE customer_id = ?`
          : `SELECT * FROM equipment 
          WHERE customer_id = ? 
          AND equipment_id NOT IN (
            SELECT equipment_id FROM work_order_equipment WHERE work_order_id = ?
          )`;

      const params =
        route?.params.creation_type === 'Duplicate' ||
        route?.params.pageName === 'workflows'
          ? [route?.params?.custNo]
          : [route?.params?.custNo, route?.params?.sono];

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
          (_, error) => {},
        );
      });
    },
    [route?.params?.pageName, route?.params?.custNo, route?.params?.sono],
  );

  const getWoEquipmentList = React.useCallback(async () => {
    const res = await fetchEquipmentDetails(route?.params?.sono);
    setWoEquipList(res);
  }, [route]);

  React.useEffect(() => {
    getCustomerEquipmentList(route);
    getWoEquipmentList();
  }, [route]);

  const updateWorkorderEquipment = async (woId, eqipIds) => {
    if (!eqipIds?.length) return;

    try {
      const placeholders = eqipIds.map(() => '?').join(',');
      const query = `DELETE FROM work_order_equipment WHERE work_order_id = ? AND equipment_id IN (${placeholders})`;

      const values = [woId, ...eqipIds];

      db.transaction(tx => {
        tx.executeSql(
          query,
          values,
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve(true);
            }
          },
          (_err, error) => {
            resolve(false);
          },
        );
      });
    } catch (error) {}
  };
  const getTagsEquipment = EquipmentId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM tag WHERE reference_id = ? 
            AND reference_type = ${notesTagsTypes.equipment}
            AND work_order_id = ?`,
          [EquipmentId, route?.params?.sono],
          (tx, selectResults) => {
            if (selectResults?.rows?.length > 0) {
              let items = [];
              for (let i = 0; i < selectResults?.rows?.length; i++) {
                items.push(selectResults?.rows.item(i));
              }
              resolve(items);
            } else {
              resolve([]);
            }
          },
          (tx, error) => ({}),
        );
      });
    });
  };

  const addToCurrentEquipments = item => {
    const updated_customerEquipments = equipList?.filter(
      it => it?.equipment_id !== item?.equipment_id,
    );
    const updated_currentEquipments = [...woEquipList, item];
    setWoEquipList(updated_currentEquipments);
    setEquipList(updated_customerEquipments);
    setFilteredEquipments(updated_customerEquipments);
  };

  const removeFromCurrentEquipments = item => {
    const updated_currentEquipments = woEquipList?.filter(
      it => it?.equipment_id !== item?.equipment_id,
    );
    if (
      item?.work_order_id &&
      !removedEquip?.some(it => it?.equipment_id === item?.equipment_id)
    ) {
      setRemovedEquip([...removedEquip, item]);
    }
    setEquipList([...equipList, item]);
    setFilteredEquipments([...equipList, item]);
    setWoEquipList(updated_currentEquipments);
  };

  const handleAddEquipmentSave = async () => {
    setBulkSave(true);
    try {
      const updated_removedEquip = removedEquip?.filter(
        item =>
          !woEquipList?.some(
            it =>
              MathTruncHandler(it?.equipment_id) ===
              MathTruncHandler(item?.equipment_id),
          ),
      );
      if (updated_removedEquip?.length > 0) {
        const eqipIds = updated_removedEquip?.map(it =>
          MathTruncHandler(it?.equipment_id),
        );
        const uuidNo = await generateUuiduuidv4();

        if(eqipIds?.length > 0){
          for(let i=0; i<eqipIds?.length; i++){
            const eqpTags = await getTagsEquipment(MathTruncHandler(eqipIds[i]));
            if (eqpTags?.length > 0) {
              for (let i = 0; i < eqpTags?.length; i++) {
                const tagId = eqpTags[i]?.id ? eqpTags[i]?.id : eqpTags[i]?.tag_id;
                const uuidNo = await generateUuidGlobal();
                await deleteTagAsync(tagId, isConnected, eqpTags[i], uuidNo);
                await deleteTagByIdLocal(MathTruncHandler(tagId));
              }
            }
          }
        }

        if (!isConnected) {
          await handleBulkEquipmentSaveDeleteOfline(
            'Delete',
            uuidNo,
            route?.params?.sono,
            eqipIds,
            route?.params?.interfacenumber,
          );
        } else {
          await handleBulkEquipmentSaveDelete(
            'delete',
            uuidNo,
            route?.params?.sono,
            eqipIds,
            route?.params?.interfacenumber,
          );
        }

        await updateWorkorderEquipment(route?.params?.sono, eqipIds);
      }
      const filtered_list = woEquipList?.filter(item => !item?.work_order_id);

      if (filtered_list?.length > 0) {
        const eqipIds = filtered_list?.map(it =>
          MathTruncHandler(it?.equipment_id),
        );
        const uuidNo = await generateUuiduuidv4();
        const transId = await getTransactionIdFun(uuidNo);
        if (!isConnected) {
          await handleBulkEquipmentSaveDeleteOfline(
            'Add',
            uuidNo,
            route?.params?.sono,
            eqipIds,
            route?.params?.interfacenumber,
          );
        } else {
          await handleBulkEquipmentSaveDelete(
            'Add',
            uuidNo,
            route?.params?.sono,
            eqipIds,
            route?.params?.interfacenumber,
          );
        }

        for (let i = 0; i < filtered_list?.length; i++) {
          await insertWorkorderEquipment(
            filtered_list[i],
            route?.params?.sono,
            transId,
          );

          const eqpTags = await getTagsByReferenceId(MathTruncHandler(filtered_list[i]?.equipment_id));
          if (eqpTags?.length > 0) {
            for (let i = 0; i < eqpTags?.length; i++) {
              const tagObj = {
                work_order_id: route?.params?.sono,
                referenceType: notesTagsTypes.equipment,
                referenceId: filtered_list[i]?.equipment_id,
                name: eqpTags[i]?.tag_data,
                color: eqpTags[i]?.color,
              };
              const uuid = await generateUuidGlobal();
              await postTagsAsync(tagObj, uuid);
            }
          }
        }
      }

      if (updated_removedEquip?.length > 0 || filtered_list?.length > 0) {
        setWorkOrderList(prevArr => {
          let updatedList = prevArr;

          if (updated_removedEquip?.length > 0) {
            updatedList = updatedList.filter(
              item =>
                !updated_removedEquip.some(
                  it => it?.equipment_id === item?.equipment_id,
                ),
            );
          }

          if (filtered_list?.length > 0) {
            updatedList = [...updatedList, ...filtered_list];
          }
          return updatedList;
        });
      }

      navigation.goBack();
      setBulkSave(false);
    } catch (err) {}
  };

  const handleCreateButton = () => {
    if (route?.params?.creation_type !== 'Duplicate') {
      SubNavigation({
        to: ADDEQUIPMENT,
        navigation: navigation,
        params: {
          sono: route?.params?.sono,
          jobStatus: route?.params?.jobStatus,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          interfacenumber: route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
          workorder_step_id: 0,
          pageName: route?.params?.pageName,
          creation_type: 'Duplicate',
          // route: route,
          // from_screen: route?.from_screen,
        },
      });
    } else {
      SubNavigation({
        to: CREATEEQUIPMENT,
        navigation: navigation,
        params: {
          equipment_id: 0,
          sono: route?.params?.sono,
          jobStatus: route?.params?.jobStatus,
          custNo: route?.params?.custNo,
          customerName: route?.params?.customerName,
          interfacenumber: route?.params?.interfacenumber,
          customerDesc: route?.params?.customerDesc,
          work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
          workorder_step_id: 0,
          type: 'Add',
          refreshnewEquipment: refreshnewEquipment,
          pageName: route?.params?.pageName,
          route: route?.params?.route,
          from_screen: route?.params?.from_screen
            ? route?.params?.from_screen
            : '',
        },
      });
    }
  };

  const handleEqipCard = item => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route?.params?.sono,
        jobStatus: route?.params?.jobStatus,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: 0,
        equipObj: {...item, serial_number: ''},
        type: 'Edit',
        refreshnewEquipment: refreshnewEquipment,
        screen: 'Duplicate_Equipment',
        pageName: route?.params?.pageName,
        route: route?.params?.route,
        from_screen: route?.params?.from_screen
          ? route?.params?.from_screen
          : '',
      },
    });
  };

  const renderEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
      pageName={route?.params?.pageName}
      woWfId={route?.params?.work_order_workflow_id}
      navigation={navigation}
      sono={route?.params?.sono}
      globalProcessing={globalProcessing}
      setGlobalProcessing={setGlobalProcessing}
      type={'custEpmnt'}
      addToCurrentEquipments={addToCurrentEquipments}
      backWardItem={route?.params?.backWardItem}
      backwardworkflowfun={route?.params?.backwardworkflowfun}
      creation_type={route?.params.creation_type}
    />
  );

  const renderWoEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
      pageName={route?.params?.pageName}
      woWfId={route?.params?.work_order_workflow_id}
      navigation={navigation}
      sono={route?.params?.sono}
      globalProcessing={globalProcessing}
      setGlobalProcessing={setGlobalProcessing}
      type={'woEpmnt'}
      removeFromCurrentEquipments={removeFromCurrentEquipments}
    />
  );

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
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

  return (
    <SafeAreaView style={styles.container}>
      <AddEquipHeader
        uiBackHandler={uiBackHandler}
        route={route}
        handleAddEquipmentSave={handleAddEquipmentSave}
        bulkSave={bulkSave}
        pageName={route?.params.pageName}
        creation_type={route?.params.creation_type}
      />
      <View style={{height: 37, marginTop: 10}}>
        <TouchableOpacity
          onPress={handleCreateButton}
          style={{flexDirection: 'row'}}>
          <View style={styles.createView(orientation)}>
            <View style={{flexDirection: 'row'}}>
              <Icon
                name={'add'}
                size={increaseIconSize(IconSizes.SMALL, iconSize)}
              />
              <Text style={styles.wobtn(fontSize)}>Create New Equipment</Text>
            </View>
          </View>
        </TouchableOpacity>
      </View>
      {route?.params.pageName === 'workflows' &&
        route?.params.creation_type !== 'Duplicate' && (
          <View>
            <Text style={styles.descTextView(fontSize)}>
              Select a piece of equipment from below to use on this Workflow.
            </Text>
          </View>
        )}

      {route?.params.creation_type === 'Duplicate' && (
        <View>
          <Text style={styles.descTextView(fontSize)}>
            Select a piece of equipment to duplicate.
          </Text>
        </View>
      )}
      {equipList?.length > 5 && route?.params.creation_type === 'Duplicate' && (
        <View style={{width: '99%', paddingBottom: 8}}>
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
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
              fontSize: 15,
              height: 42,
              marginTop: 2,
            }}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
          />
        </View>
      )}

      {/* woequipment */}
      {route?.params.pageName === 'workorder' &&
        route?.params.creation_type !== 'Duplicate' && (
          <View>
            <Text style={styles.equipListHeading(fontSize)}>
              Current Equipments:
            </Text>
          </View>
        )}
      {route?.params.pageName === 'workorder' &&
        route?.params.creation_type !== 'Duplicate' && (
          <View
            style={{
              maxHeight: '30%',
              marginBottom: 10,
              // alignItems: 'center',
              width: '97%',
              alignSelf: 'center',
              justifyContent: 'center',
            }}>
              <FlatList
                data={woEquipList}
                keyExtractor={item => {
                  Number(item.equipment_id);
                }}
                renderItem={renderWoEquipItem}
                ListEmptyComponent={() => (
                  
                <Text style={styles.noListHeading(fontSize)}>
                  No Current Equipments found
                </Text>
                )}
              />
          </View>
        )}
      {route?.params.pageName === 'workorder' &&
        route?.params.creation_type !== 'Duplicate' && (
          <View>
            <Text style={styles.equipListHeading(fontSize)}>
              Customer Equipments:
            </Text>
          </View>
        )}
      <View
        style={{
          flex:1,
          width: '97%',
          marginBottom:16,
          // alignItems: 'center',
          justifyContent: 'center',
          alignSelf: 'center',
        }}>
          <FlatList
            data={filteredEquipments}
            keyExtractor={item => {
              Number(item.equipment_id);
            }}
            renderItem={renderEquipItem}
            contentContainerStyle={{paddingBottom: 180}}
            ListEmptyComponent={() => (
            <Text style={styles.noListHeading(fontSize)}>
              No Customer Equipments found
            </Text>
            )}
          />
      </View>
    </SafeAreaView>
  );
};

export default AddEquipment;

const styles = StyleSheet.create({
  iconStyles: iconSize => ({
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    resizeMode: 'contain',
  }),
  createEquipStyle: {
    flexDirection: 'row',
    borderWidth: 1,
    width: 190,
    height: 30,
    alignItems: 'center',
    justifyContent: 'space-evenly',
    borderRadius: 10,
    marginLeft: 5,
    marginTop: 5,
  },
  equipmentView: {
    maxHeight: '30%',
    marginBottom: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: {height: '100%', width: '100%', backgroundColor: 'white'},
  bodyTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    letterSpacing: 0.14,
    textAlign: 'center',
  }),
  createView: orientation => ({
    marginLeft: 10,
    height: 'auto',
    width: orientation === Varaitions.LANDSCAPE ? 'auto' : 'auto',
    borderWidth: 1,
    borderColor: Colors.black,
    paddingHorizontal: 10,
    borderRadius: 10,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),

  wobtn: fontSize => ({
    marginLeft: 4,
    marginTop: 1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
  }),

  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    paddingHorizontal: 10,
    textAlign: 'center',
  }),
  equipListHeading: fontSize => ({
    color: Colors.blue7,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    paddingHorizontal: 5,
    textDecorationLine: 'underline',
    letterSpacing: 0.5,
  }),
  noListHeading: fontSize => ({
    color: Colors.black,
    fontSize: 15,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    paddingHorizontal: 5,
    letterSpacing: 0.5,
    textAlign:'center'
  }),
});
