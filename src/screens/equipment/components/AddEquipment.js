import {FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import React, { useState } from 'react';
import AddEquipHeader from './AddEquipHeader';
import {
  FontWeight,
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
import {getEquipmentBasedOnWoWfId, getTagsByReferenceId, getWoWfIdsByEquipmentId, insertWorkorderEquipment} from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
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
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
import { deleteWorkflowEquipFun } from '../workflows/workflowEquipUtils';
import { useWorkOrderListStore } from '../../workorder/Store/WorkOrderListStore';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
  import { useWindowDimensions } from 'react-native';
import { scale } from '../../../utils/Responsive';

const AddEquipment = ({route, navigation}) => {
  const {sono, assignmentId} = route?.params;
  const {fontSize, iconSize} = useFontSize();
  const [equipList, setEquipList] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [woEquipList, setWoEquipList] = useState([]);
  const [wfEquipment, setWfEquipment] = useState([]);
  const [pageName, setPageName] = useState('');
  const [removedEquip, setRemovedEquip] = useState([]);
  const [bulkSave, setBulkSave] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [globalProcessing, setGlobalProcessing] = useState(false);
  let orientation = HandleModeChange();
  const isConnected = useIsConnected();


const { width, height } = useWindowDimensions();
const isLandscape = width > height;

  const { saveFlagForTabRender} = useTabData();
  const upsertEquipmentById = useWorkOrderListStore(state => state.upsertEquipmentById);
  const deleteEquipmentById = useWorkOrderListStore(state => state.deleteEquipmentById);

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
    }else{
      pageName === 'workflows' && saveFlagForTabRender(true);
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

  const getCustomerEquipmentList = React.useCallback(async () => {
    const woid = route?.params?.sono;
    const wowfid = route?.params?.work_order_workflow_id;
    const query =
      route?.params.creation_type === 'Duplicate'
        ? `SELECT * FROM equipment WHERE customer_id = ?`
        : route?.params.pageName === 'workflows'
          ? `SELECT *
         FROM equipment
         WHERE customer_id = ? AND (
           (SELECT equipment_id 
            FROM work_order_workflow
            WHERE work_order_workflow_id = ?
              AND work_order_id = ?
           ) IS NULL
           OR equipment_id != (
             SELECT equipment_id 
             FROM work_order_workflow
             WHERE work_order_workflow_id = ?
               AND work_order_id = ?
           )
         )`
          : `SELECT * FROM equipment 
          WHERE customer_id = ? 
          AND equipment_id NOT IN (
            SELECT equipment_id FROM work_order_equipment WHERE work_order_id = ?
          )`;

    const params =
      route?.params.creation_type === 'Duplicate'
        ? [route?.params?.custNo]
        : route?.params.pageName === 'workflows'
          ? [
            route?.params?.custNo,
            MathTruncHandler(wowfid),
            MathTruncHandler(woid),
            MathTruncHandler(wowfid),
            MathTruncHandler(woid)         
          ]
          : [route?.params?.custNo, woid];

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

  const getWoWfEquipmentList = React.useCallback(async () => {
    const wowfid = route?.params?.work_order_workflow_id;
    const equipment = await getEquipmentBasedOnWoWfId(wowfid,route?.params?.sono);
    setWfEquipment(equipment);
  }, [route]);

  React.useEffect(() => {
    setPageName(route?.params?.pageName || '');
    getCustomerEquipmentList(route);
    getWoEquipmentList();
    getWoWfEquipmentList();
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
  const updateWorkorderWorkflowEquipment = async (woId, eqipId) => {
    try {
      return new Promise((resolve, reject) => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM work_order_workflow WHERE work_order_id = ? AND equipment_id = ?`,
            [MathTruncHandler(woId), MathTruncHandler(eqipId)],
            (_tx, selectResults) => {

              // If no rows found, resolve early
              if (!selectResults?.rows?.length) {
                resolve({
                  success: false,
                  message: 'No matching records found',
                });
                return;
              }

              // Otherwise, loop and update
              const total = selectResults.rows.length;
              let completed = 0;

              for (let i = 0; i < total; i++) {
                const wowfId = selectResults.rows.item(i).work_order_workflow_id;
                
                tx.executeSql(
                  `UPDATE work_order_workflow SET equipment_id = ? WHERE work_order_workflow_id = ?`,
                  ['', MathTruncHandler(wowfId)],
                  () => {
                    completed++;
                    if (completed === total) {
                      resolve({
                        success: true,
                        message: 'Workflow updated successfully',
                      });
                    }
                  },
                  (tx, error) => {
                    console.error('Workflow update failed:', error);
                    reject({
                      success: false,
                      message: 'Workflow update failed',
                      error,
                    });
                  },
                );
              }
            },
            (tx, error) => {
              console.error('Select query failed:', error);
              reject({
                success: false,
                message: 'Select query failed',
                error,
              });
            },
          );
        });
      });
    } catch (error) {
      return {
        success: false,
        message: 'Unexpected error in updateWorkorderWorkflowEquipment',
        error,
      };
    }
  };
  const getTagsEquipment = EquipmentId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT * FROM tag WHERE reference_id = ? 
            AND reference_type = ${notesTagsTypes.equipment}`,
          [EquipmentId],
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
    setSearchText('');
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
    pageName === 'workflows' ? setWfEquipment([]) : setWoEquipList(updated_currentEquipments);
  };

  const warningBeforeDelete = async () => {
    const updated_removedEquip = removedEquip?.filter(
        item =>
          !woEquipList?.some(it => MathTruncHandler(it?.equipment_id) === MathTruncHandler(item?.equipment_id)),
      );
      if(updated_removedEquip?.length > 0){
        const wflwEquipments = [];
        for (const equipItem of updated_removedEquip) {
          const item = await getWoWfIdsByEquipmentId(
            String(equipItem?.equipment_id),
            route?.params?.sono,
          );
          if (item?.woWfNames.length > 0) {
            const tiedEqipment ={
              name: `${equipItem?.equipment_type}/${equipItem?.manufacturer_code}`,
              workflows: item?.woWfNames
            }
            wflwEquipments?.push(tiedEqipment);
          }
        }
        if(wflwEquipments?.length > 0){
          const formattedList = wflwEquipments.map((item, index) => (
            <Text
              key={index}
              style={{
                marginBottom: 6,
                textAlign: 'left', // ensures left alignment
                display: 'flex',   // forces block layout so lines start at left
              }}>
              <Text style={{fontWeight: FontWeight.BOLD}}>
                {index + 1}. Workflows tied to {item.name} :
                {"\n"}
              </Text>
              <Text>
                {item.workflows.map(
                  (wf, i) => `${wf}${i !== item.workflows.length - 1 ? ",\n" : ''}`
                )}
              </Text>
              {"\n\n"}
            </Text>
          ));
          setMessageModalVisible(true);
          setShowMessage(
            <View>
            <Text>
              <Text style={styles.messageModalText(fontSize)}>
                The following equipment(s) are tied to the workflow(s) listed below.
                Are you sure you want to remove them?{"\n\n"}
              </Text>
              {formattedList}
            </Text>
            </View>
          );
        }else{
          handleAddEquipmentSave();
        }
    }else{
      handleAddEquipmentSave();
    }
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
          handleBulkEquipmentSaveDelete(
            'delete',
            uuidNo,
            route?.params?.sono,
            eqipIds,
            route?.params?.interfacenumber,
          );
        }

        await updateWorkorderEquipment(route?.params?.sono, eqipIds);
        for (const id of eqipIds) {
          const woWfIds = await getWoWfIdsByEquipmentId(
            String(id),
            route?.params?.sono,
          );
          if (woWfIds?.ids?.length > 0) {
            for (const wfid of woWfIds.ids) {
              await deleteWorkflowEquipFun(
                id,
                wfid,
                route?.params?.sono,
              );
            }
          }
          await updateWorkorderWorkflowEquipment(route?.params?.sono, id);
        }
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
          handleBulkEquipmentSaveDelete(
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
      if(updated_removedEquip?.length > 0){
        updated_removedEquip?.map(item =>
          deleteEquipmentById(item?.equipment_id, route?.params?.sono)
        );
      }

      if (filtered_list?.length > 0) {
        // setWorkOrderList(prevArr => {
        //   let updatedList = prevArr;

        //   if (updated_removedEquip?.length > 0) {
        //     updatedList = updatedList.filter(
        //       item =>
        //         !updated_removedEquip.some(
        //           it => it?.equipment_id === item?.equipment_id,
        //         ),
        //     );
        //   }

        //   if (filtered_list?.length > 0) {
        //     updatedList = [...updatedList, ...filtered_list];
        //   }
        //   return updatedList;
        // });
        filtered_list?.map(item =>
          upsertEquipmentById(item, route?.params?.sono)
        );
      }

      navigation.goBack();
      setBulkSave(false);
    } catch (err) {}
  };

  const handleCreateButton = () => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        equipment_id: 0,
        sono: route?.params?.sono,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: route?.params?.workorder_step_id || 0,
        type: 'Add',
        refreshnewEquipment: refreshnewEquipment,
        pageName: pageName,
        route: route?.params?.route,
        from_screen: route?.params?.from_screen
          ? route?.params?.from_screen
          : '',
        getWoEquipmentList:getWoEquipmentList,
        getCustomerEquipmentList:getCustomerEquipmentList,
      },
    });
  };


    const currentData =
  pageName === 'workflows' ? wfEquipment : woEquipList;

const currentCount = currentData?.length || 0;
const customerCount = filteredEquipments?.length || 0;

// 🔥 dynamic flex calculation
const total = currentCount + customerCount || 1;

// const currentFlex = currentCount === 0 ? 0.1 : currentCount / total;
const currentFlex = currentCount === 0 ? 0.3 : Math.min(currentCount / total, 0.45);
const customerFlex = customerCount === 0 ? 0.3 : customerCount / total;

  const handleEqipCard = item => {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        sono: route?.params?.sono,
        assignmentId: assignmentId,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: route?.params?.workorder_step_id || 0,
        equipObj: {...item, serial_number: ''},
        type: 'Edit',
        refreshnewEquipment: refreshnewEquipment,
        screen: 'Duplicate_Equipment',
        pageName: pageName,
        route: route?.params?.route,
        from_screen: route?.params?.from_screen
          ? route?.params?.from_screen
          : '',
        getWoEquipmentList:getWoEquipmentList,
        getCustomerEquipmentList:getCustomerEquipmentList,
      },
    });
  };

  const renderEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
      pageName={pageName}
      woWfId={route?.params?.work_order_workflow_id}
      navigation={navigation}
      sono={route?.params?.sono}
      globalProcessing={globalProcessing}
      setGlobalProcessing={setGlobalProcessing}
      type={'custEpmnt'}
      addToCurrentEquipments={addToCurrentEquipments}
      creation_type={route?.params.creation_type}
      custNo={route?.params?.custNo}
      getCustomerEquipmentList={getCustomerEquipmentList}
      getWoWfEquipmentList={getWoWfEquipmentList}
      route={route}
      setBulkSave={setBulkSave}
      bulkSave={bulkSave}
      assignmentId={assignmentId}
    />
  );

  const renderWoEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
      pageName={pageName}
      woWfId={route?.params?.work_order_workflow_id}
      navigation={navigation}
      sono={route?.params?.sono}
      globalProcessing={globalProcessing}
      setGlobalProcessing={setGlobalProcessing}
      type={'woEpmnt'}
      removeFromCurrentEquipments={removeFromCurrentEquipments}
      custNo={route?.params?.custNo}
      getCustomerEquipmentList={getCustomerEquipmentList}
      getWoWfEquipmentList={getWoWfEquipmentList}
      route={route}
      setBulkSave={setBulkSave}
      bulkSave={bulkSave}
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



const hasCurrentEquipment =
  (pageName === 'workflows' ? wfEquipment : woEquipList)?.length > 0;

const renderCurrentEquipment = () => {
  const currentData = pageName === 'workflows' ? wfEquipment : woEquipList;

  if (route?.params.creation_type === 'Duplicate') {
    return null;
  }

  return (
    <>
      <View>
        <Text style={styles.equipListHeading(fontSize)}>
          Current Equipment:
        </Text>
      </View>

  <View
  style={{
    marginBottom: 10,
    width: '100%',
    alignSelf: 'center',
  }}
>
  <FlatList
    data={pageName === 'workflows' ? wfEquipment : woEquipList}
    keyExtractor={item => String(item.equipment_id)}
    renderItem={renderWoEquipItem}
    contentContainerStyle={{
      flexGrow: 1,
    }}
    scrollEnabled={currentCount > 2} // only scroll when multiple items
    ListEmptyComponent={() => (
      <Text style={styles.noListHeading(fontSize)}>
        No Current Equipment found
      </Text>
    )}
    ListFooterComponent={() => (
      <View style={{ marginBottom: 20 }} />
    )}
  />
</View>
    </>
  );
};


const renderCustomerEquipment = () => {
  if (route?.params.creation_type === 'Duplicate') {
    return null;
  }

  return (
    <>
      {/* Heading */}
      <View>
        <Text style={styles.equipListHeading(fontSize)}>
          Customer Equipment:
        </Text>
      </View>

      {/* Search */}
      {equipList?.length > 3 && (
        <View style={{ width: '99%', marginTop: 8 }}>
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

      {/* List */}
      <View
        style={{
          flex: 1,
           width:  '100%',
          justifyContent: 'center',
          alignSelf: 'center',
        }}>
        <FlatList
          data={filteredEquipments}
          keyExtractor={item =>
            item?.equipment_id
              ? String(item.equipment_id)
              : Math.random().toString()
          }
          renderItem={renderEquipItem}
          contentContainerStyle={{ paddingBottom: 50 }}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={() => (
            <Text style={styles.noListHeading(fontSize)}>
              No Customer Equipment found
            </Text>
          )}
        />
      </View>
    </>
  );
};

  return (
    <View style={styles.container} pointerEvents={bulkSave ? 'none' : 'auto'}>
      <AddEquipHeader
        uiBackHandler={uiBackHandler}
        route={route}
        handleAddEquipmentSave={warningBeforeDelete}
        bulkSave={bulkSave}
        pageName={pageName}
        creation_type={route?.params.creation_type}
      />
      <View style={{height: 37, marginTop: 10}}>
        <Pressable
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID={equipment_test_ids.create_new_equipment_button}
          onPress={handleCreateButton}
          style={{flexDirection: 'row'}}>
          <View style={styles.createView(orientation)}>
            <View style={{flexDirection: 'row',alignItems:'center',justifyContent:'center'}}>
              <Icon
                name={'add'}
                size={increaseIconSize(IconSizes.SMALL, iconSize)}
                style={{color:Colors.black}}
              />
              <Text style={styles.wobtn(fontSize)}>Create New Equipment</Text>
            </View>
          </View>
        </Pressable>
      </View>
      {pageName === 'workflows' && route?.params.creation_type !== 'Duplicate' && (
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
      

<View
  style={{
    flex: 1,
    flexDirection: orientation === Strings.LANDSCAPE ? 'row' : 'column',
    paddingHorizontal: scale(8),
    gap:scale(2)
  }}
>
  {/* CURRENT EQUIPMENT */}
  {/* <View
  style={{
    maxHeight: height * 0.30, // ✅ cap at 30% of screen height
    minHeight: currentCount > 0 ? 60 : 50, // ✅ always visible
    flex: orientation === Strings.LANDSCAPE ? 1 : undefined,
  }}
  > */}

  {/* <View
  style={{
    // maxHeight: orientation === Strings.LANDSCAPE ? undefined : height * 0.30,
    // minHeight:
    //   orientation === Strings.LANDSCAPE
    //     ? undefined
    //     : currentCount > 0
    //     ? 60
    //     : 50,
    flex:1,
    // flex: orientation === Strings.LANDSCAPE ? 1 : undefined,
    backgroundColor:'red',
  }}
>
    {renderCurrentEquipment()}
  </View> */}


  <View
  style={{
    maxHeight: orientation === Strings.LANDSCAPE ? undefined : height * 0.30,
    minHeight:
      orientation === Strings.LANDSCAPE
        ? undefined
        : currentCount > 0
        ? 60
        : 50,
    width:  orientation === Strings.LANDSCAPE ?  '50%' : '100%', //  FORCE WIDTH
    flex:  orientation === Strings.LANDSCAPE  ? undefined : 1,
  }}
>
  {renderCurrentEquipment()}
</View>

  {/* CUSTOMER EQUIPMENT */}
  <View
      style={{
        flex:1,
  }}
  >
    {renderCustomerEquipment()}
  </View>
</View>
      {messageModalVisible && (<ShowMessageModal
        handleMessageModal={() => {
          setMessageModalVisible(false);
          setShowMessage('');
          handleAddEquipmentSave();
        }}
        messageModalVisible={messageModalVisible}
        showMessage={showMessage}
        type={'equipmentDelete'}
        closeModal={() => {
          setMessageModalVisible(false);
          setShowMessage('');
          getWoEquipmentList();
          getCustomerEquipmentList(route);
        }}
        multipleActions={true}
        primaryResponseButton={Strings.REMOVE}
        secondaryResponseButton={Strings.BTNNEGITIVE}
        primaryButtonImageUrl={require('../../../assets/Images/trash.png')}
        secondaryButtonIcon={CloseRoundIcon}
      />)}
    </View>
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
    color:Colors.black
  }),

  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    paddingHorizontal: 10,
    textAlign: 'center',
color:Colors.black
  }),
  equipListHeading: fontSize => ({
    color: Colors.blue7,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    paddingHorizontal: 5,
    textDecorationLine: 'underline',
    letterSpacing: 0.5,
    backgroundColor:'white'
  }),
  noListHeading: fontSize => ({
    color: Colors.black,
    fontSize: 15,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    paddingHorizontal: 5,
    letterSpacing: 0.5,
    textAlign:'center'
  }),
  messageModalText: (fontSize) => ({
    color: Colors.red,
    marginBottom: 10,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  })
});
