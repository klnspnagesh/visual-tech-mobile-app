import {Alert, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {ActivityIndicator} from 'react-native-paper';
import React, { useState } from 'react';
import AddEquipHeader from './AddEquipHeader';
import {theme, useThemeColors} from '../../../theme';
import ThemedPressable, {
  ButtonLabel,
  useButtonPaint,
} from '../../../components/atoms/ThemedPressable';
import {
  JustifyContentProps,
  SearchDimensions,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {ADD_WORKFLOW_PAGE, ADDEQUIPMENT, CREATE_WARRANTY, CREATEEQUIPMENT, LINKED_EQUIPMENT, notesTagsTypes, Varaitions} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {fetchEquipmentDetails} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {HandleModeChange} from '../../../utils/OrientationChange';
import AddEquipmentCard from './AddEquipmentCard';
import sqliteDb from '../../../sqlDatabase/SqliteMainDb';
import {workflowDb, getActiveWorkflowParent } from '../../workflow/WorkflowParent';
import useWorkflowParentClaim from '../../workflow/useWorkflowParentClaim';

// Workflow / work order equipment tables follow the active Workflows screen
// (work order or estimate, see WorkflowParent.js); other tables are unaffected.
const db = workflowDb(sqliteDb);
import {generateUuidGlobal, generateUuiduuidv4} from '../../../services/Uuid';
import {getEquipmentBasedOnWoWfId, getTagsByReferenceId, getWoWfIdsByEquipmentId, insertWorkorderEquipment} from '../../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import {getTransactionIdFun} from '../../../sqlDatabase/LocalDbComponents/CommonTransaction';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {
  handleBulkEquipmentSaveDelete,
  handleBulkEquipmentSaveDeleteOfline,
  bulkLinkAndUnlinkEquipment,
} from '../../../services/EquipmentServices';
import { getRolePermission } from '../../../utils/rolePermissions';
// import { getEquipmentsAndCustomersOnSearch } from '../../../services/CustomerService';
import useIsConnected from '../../../components/atoms/useIsConnected';
import Search from '../../workorder/search/Search';
import Strings from '../../../utils/Strings';
import {useRenamedText, renameText} from '../../../Hooks/usePageNames';
import EmptyListView from '../../../components/molecules/EmptyListView';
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
// import { getCustDeatils } from '../../../sqlDatabase/LocalDbComponents/DbCustomer';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import { getCustOriginalEquip } from '../../../services/AuthService';
import { getLinkedEquipmentsBySource } from '../../../sqlDatabase/LocalDbComponents/DbLinkRelation';
import { useLoginDetailsStore } from '../../../store/globalStore';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import { useWalkthroughTarget } from '../../../components/organisms/walkthrough/walkthroughRegistry';
import { ADD_EQUIPMENT_TOUR_ID, ADD_EQUIPMENT_WALKTHROUGH_STEPS } from './AddEquipmentWalkthrough';

// const SEARCH_DEBOUNCE_DELAY = 1100;

// The "+" of Create New Equipment, in its themed button's text colour.
const CreateButtonIcon = () => {
  const paint = useButtonPaint();
  return (
    <Icon
      name={'add'}
      size={theme.iconSize.sm}
      style={{color: paint?.text ?? Colors.black}}
    />
  );
};

const AddEquipment = ({route, navigation}) => {
  // work order (default) or, opened from an estimate workflow, the estimate (WorkflowParent.js)
  useWorkflowParentClaim(route?.params?.parent);
  const {sono, assignmentId} = route?.params;
  const {fontSize} = useFontSize();
  const themeColors = useThemeColors();
  const createTourRef = useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, 'create');
  const currentTourRef = useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, 'current');
  const customerTourRef = useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, 'customer');
  const searchTourRef = useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, 'search');
  const refreshTourRef = useWalkthroughTarget(ADD_EQUIPMENT_TOUR_ID, 'refresh');
  const rt = useRenamedText();
  const [equipList, setEquipList] = useState([]);
  const [filteredEquipments, setFilteredEquipments] = useState([]);
  const [woEquipList, setWoEquipList] = useState([]);
  const [wfEquipment, setWfEquipment] = useState([]);
  // Linked Equipments page only: the links as loaded (compared on Save) and the
  // working list the user adds to / removes from.
  const [initialLinkedEquipList, setInitialLinkedEquipList] = useState([]);
  const [linkedEquipList, setLinkedEquipList] = useState([]);
  const [pageName, setPageName] = useState('');
  const [removedEquip, setRemovedEquip] = useState([]);
  const [bulkSave, setBulkSave] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [showMessage, setShowMessage] = useState('');
  const [messageModalVisible, setMessageModalVisible] = useState(false);
  const [globalProcessing, setGlobalProcessing] = useState(false);
  const [isCustEquipRefreshing, setIsCustEquipRefreshing] = useState(false);
  const [isCustEquipLoading, setIsCustEquipLoading] = useState(true);
  let orientation = HandleModeChange();
  const isConnected = useIsConnected();

const { width, height } = useWindowDimensions();
const isLandscape = width > height;
  const upsertEquipmentById = useWorkOrderListStore(state => state.upsertEquipmentById);
  const deleteEquipmentById = useWorkOrderListStore(state => state.deleteEquipmentById);
  const erpSearch = useLoginDetailsStore(state => state.erp_search);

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

  const queryCustomerEquipments = React.useCallback(async () => {

    // if (isConnected && erpSearch) {
    //   setEquipList([]);
    //   setFilteredEquipments([]);
    //   return;
    // }

    const woid = route?.params?.sono;
    const wowfid = route?.params?.work_order_workflow_id;
    // Linking: the customer's equipment, minus the parent and anything already linked to it.
    if (route?.params.pageName === LINKED_EQUIPMENT) {
      const excludedIds = [
        route?.params?.sourceEquipmentId,
        ...(route?.params?.linkedEquipmentIds || []),
      ]
        .filter(id => id !== undefined && id !== null && id !== '')
        .map(id => MathTruncHandler(id));
      const placeholders = excludedIds.map(() => '?').join(',');
      return new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT * FROM equipment WHERE customer_id = ?${
              excludedIds.length ? ` AND equipment_id NOT IN (${placeholders})` : ''
            }`,
            [route?.params?.custNo, ...excludedIds],
            (_, results) => {
              const eqptAllData = [];
              for (let i = 0; i < results.rows.length; i++) {
                eqptAllData.push(results.rows.item(i));
              }
              resolve(eqptAllData);
            },
            (_, error) => {
              resolve(null);
            },
          );
        });
      });
    }

    const query =
      route?.params.creation_type === 'Duplicate' || route?.params.pageName === CREATE_WARRANTY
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
      route?.params.creation_type === 'Duplicate' || route?.params.pageName === CREATE_WARRANTY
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

    return new Promise(resolve => {
      db.transaction(tx => {
        tx.executeSql(
          query,
          params,
          (_, results) => {
            const eqptAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              eqptAllData.push(results.rows.item(i));
            }
            resolve(eqptAllData);
          },
          (_, error) => {
            resolve(null);
          },
        );
      });
    });
    },
    [route?.params?.pageName, route?.params?.custNo, route?.params?.sono, route?.params?.sourceEquipmentId, route?.params?.linkedEquipmentIds, isConnected, erpSearch],
  );

  const getCustomerEquipmentList = React.useCallback(async () => {
    const eqptAllData = await queryCustomerEquipments();
    if (!eqptAllData) return null;
    setEquipList(eqptAllData);
    setFilteredEquipments(eqptAllData);
    return eqptAllData;
  }, [queryCustomerEquipments]);

  const refreshCustomerEquipments = async () => {
    if (isCustEquipRefreshing) return;
    setIsCustEquipRefreshing(true);
    try {
      const customerData = [
        {
          Customer: {
            id: Number(route?.params?.custNo),
          },
        },
      ];
      const custEquipments = await getCustOriginalEquip(customerData);
      await insertOrReplaceBulkObjects(custEquipments);
      // Keep the unsaved current equipments as they are and rebuild only the
      // customer list around them.
      const isWorkflowPage = route?.params?.pageName === 'workflows';
      const isLinked = route?.params?.pageName === LINKED_EQUIPMENT;
      const [freshCustomerEquipments, savedCurrentEquipments] = await Promise.all([
        queryCustomerEquipments(),
        isLinked
          ? initialLinkedEquipList
          : isWorkflowPage
          ? getEquipmentBasedOnWoWfId(route?.params?.work_order_workflow_id, route?.params?.sono)
          : fetchEquipmentDetails(route?.params?.sono),
      ]);
      if (!freshCustomerEquipments) return;

      let updated_customerEquipments = freshCustomerEquipments;
      if (route?.params?.creation_type !== 'Duplicate') {
        const currentEquipments = isLinked ? linkedEquipList : isWorkflowPage ? wfEquipment : woEquipList;
        const currentIds = new Set(currentEquipments?.map(it => String(it?.equipment_id)));
        const freshIds = new Set(freshCustomerEquipments.map(it => String(it?.equipment_id)));
        // Saved equipments the user removed locally are excluded by the query, so add them back
        const locallyRemoved = (savedCurrentEquipments || []).filter(
          it =>
            !currentIds.has(String(it?.equipment_id)) &&
            !freshIds.has(String(it?.equipment_id)),
        );
        updated_customerEquipments = [
          ...freshCustomerEquipments.filter(it => !currentIds.has(String(it?.equipment_id))),
          ...locallyRemoved,
        ];
      }
      setEquipList(updated_customerEquipments);
      setFilteredEquipments(filterEquipmentsLocally(searchText, updated_customerEquipments));
    } catch (error) {
      console.log('refreshCustomerEquipments error', error);
    } finally {
      setIsCustEquipRefreshing(false);
    }
  };

  const getWoEquipmentList = React.useCallback(async () => {
    const res = await fetchEquipmentDetails(route?.params?.sono);
    setWoEquipList(res);
  }, [route]);

  const getWoWfEquipmentList = React.useCallback(async () => {
    const wowfid = route?.params?.work_order_workflow_id;
    const equipment = await getEquipmentBasedOnWoWfId(wowfid,route?.params?.sono);
    setWfEquipment(equipment);
  }, [route]);

  const getLinkedEquipmentList = React.useCallback(async () => {
    const sourceId = route?.params?.sourceEquipmentId;
    if (route?.params?.pageName !== LINKED_EQUIPMENT || sourceId == null) return;
    const rows = (await getLinkedEquipmentsBySource(sourceId)) || [];
    setInitialLinkedEquipList(rows);
    setLinkedEquipList(rows);
  }, [route]);

  React.useEffect(() => {
    setPageName(route?.params?.pageName || '');
    setIsCustEquipLoading(true);
    getCustomerEquipmentList(route).finally(() => setIsCustEquipLoading(false));
    getWoEquipmentList();
    getWoWfEquipmentList();
    getLinkedEquipmentList();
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
    const alreadyAdded = woEquipList?.some(
      it => String(it?.equipment_id) === String(item?.equipment_id),
    );
    if (alreadyAdded) {
      Alert.alert(renameText('This equipment is already added.'));
      return;
    }
    const updated_customerEquipments = equipList?.filter(
      it => it?.equipment_id !== item?.equipment_id,
    );
    const updated_currentEquipments = [...woEquipList, item];
    setWoEquipList(updated_currentEquipments);
    setEquipList(updated_customerEquipments);
    setFilteredEquipments(filterEquipmentsLocally(searchText, updated_customerEquipments));
    // setSearchText('');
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
    const alreadyInCustomerList = equipList?.some(
      it => String(it?.equipment_id) === String(item?.equipment_id),
    );
    const updated_customerEquipments = alreadyInCustomerList
      ? equipList
      : [...equipList, item];
    setEquipList(updated_customerEquipments);
    setFilteredEquipments(filterEquipmentsLocally(searchText, updated_customerEquipments));
    pageName === 'workflows' ? setWfEquipment([]) : setWoEquipList(updated_currentEquipments);
  };

  // Linked Equipments page: move between the two lists only; nothing is saved until Save.
  const addToLinkedEquipments = item => {
    const alreadyLinked = linkedEquipList?.some(
      it => String(it?.equipment_id) === String(item?.equipment_id),
    );
    if (alreadyLinked) {
      Alert.alert(renameText(Strings.LINKED_EQP_LINK_DUPLICATE));
      return;
    }
    const updated_customerEquipments = equipList?.filter(
      it => String(it?.equipment_id) !== String(item?.equipment_id),
    );
    setLinkedEquipList([...linkedEquipList, item]);
    setEquipList(updated_customerEquipments);
    setFilteredEquipments(filterEquipmentsLocally(searchText, updated_customerEquipments));
  };

  const removeFromLinkedEquipments = item => {
    setLinkedEquipList(
      linkedEquipList?.filter(it => String(it?.equipment_id) !== String(item?.equipment_id)),
    );
    const alreadyInCustomerList = equipList?.some(
      it => String(it?.equipment_id) === String(item?.equipment_id),
    );
    const updated_customerEquipments = alreadyInCustomerList ? equipList : [...equipList, item];
    setEquipList(updated_customerEquipments);
    setFilteredEquipments(filterEquipmentsLocally(searchText, updated_customerEquipments));
  };

  // Compares the working list with the one loaded on open: new ones are linked ('A'),
  // missing ones unlinked ('D'), all in one bulk call. Works offline too (the service queues them).
  // Equipment Info reloads its list from link_relation on focus, so it shows what was saved.
  const handleLinkedEquipmentSave = async () => {
    if (!getRolePermission('equipment.details.edit')) return;
    const sourceId = route?.params?.sourceEquipmentId;
    const idsOf = list => new Set(list.map(it => String(it?.equipment_id)));
    const initialIds = idsOf(initialLinkedEquipList);
    const currentIds = idsOf(linkedEquipList);
    const added = linkedEquipList.filter(it => !initialIds.has(String(it?.equipment_id)));
    const removed = initialLinkedEquipList.filter(it => !currentIds.has(String(it?.equipment_id)));

    setBulkSave(true);
    let failed = [];
    const changes = [
      ...removed.map(item => ({item, action: 'D'})),
      ...added.map(item => ({item, action: 'A'})),
    ];
    if (changes.length) {
      try {
        const results = await bulkLinkAndUnlinkEquipment(
          changes.map(({item, action}) => ({
            action,
            link_type: notesTagsTypes.equipment,
            source_id: sourceId,
            related_id: item?.equipment_id,
            link_relation_id: action === 'D' ? item?.link_relation_id : null,
            new_related_id: null,
          })),
        );
        failed = changes.filter(({action}, i) =>
          action === 'A' ? results[i]?.success === false : !results[i]?.success,
        );
      } catch (err) {
        console.error('bulkLinkAndUnlinkEquipment save error', err);
        failed = changes;
      }
    }
    setBulkSave(false);

    if (failed.length > 0) {
      const names = failed
        .map(({item, action}) =>
          `${action === 'A' ? Strings.LINKED_EQP_LINK_FAILED_ITEM : Strings.LINKED_EQP_UNLINK_FAILED_ITEM}: ${
            [item?.equipment_type, item?.manufacturer_code].filter(Boolean).join(' ')
          }`,
        )
        .join('\n');
      Alert.alert('Error', names, [{text: 'OK', onPress: () => navigation.goBack()}]);
      return;
    }
    navigation.goBack();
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
              <Text style={{fontWeight: theme.fontWeight.bold}}>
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
                {rt('The following equipment(s) are tied to the workflow(s) listed below. Are you sure you want to remove them?')}{"\n\n"}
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
    setSearchText('');
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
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
        handleEquipSelectionInAddWorkflow: route?.params?.handleEquipSelectionInAddWorkflow,
        sourceEquipmentId: route?.params?.sourceEquipmentId,
      },
    });
  };

  const isLinkedPage = pageName === LINKED_EQUIPMENT;
    const currentData =
  isLinkedPage ? linkedEquipList : pageName === 'workflows' ? wfEquipment : woEquipList;

const currentCount = currentData?.length || 0;
const customerCount = filteredEquipments?.length || 0;

//  dynamic flex calculation
const total = currentCount + customerCount || 1;

// const currentFlex = currentCount === 0 ? 0.1 : currentCount / total;
const currentFlex = currentCount === 0 ? 0.3 : Math.min(currentCount / total, 0.45);
const customerFlex = customerCount === 0 ? 0.3 : customerCount / total;

  const handleEqipCard = item => {
    setSearchText('');
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation: navigation,
      params: {
        parent: getActiveWorkflowParent(), // work order or estimate workflow (WorkflowParent.js)
        sono: route?.params?.sono,
        assignmentId: assignmentId,
        custNo: route?.params?.custNo,
        customerName: route?.params?.customerName,
        interfacenumber: route?.params?.interfacenumber,
        customerDesc: route?.params?.customerDesc,
        work_order_workflow_id: route?.params?.work_order_workflow_id || 0,
        workorder_step_id: route?.params?.workorder_step_id || 0,
        equipObj: {...item, serial_number: '', unit_reference: 0},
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
        handleEquipSelectionInAddWorkflow: route?.params?.handleEquipSelectionInAddWorkflow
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
      addToCurrentEquipments={isLinkedPage ? addToLinkedEquipments : addToCurrentEquipments}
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

  // A tap does nothing (already linked); the trash icon moves it back to Customer Equipments.
  const renderLinkedEquipItem = ({item}) => (
    <AddEquipmentCard
      item={item}
      fontSize={fontSize}
      handleEqipCard={handleEqipCard}
      pageName={pageName}
      navigation={navigation}
      sono={route?.params?.sono}
      globalProcessing={globalProcessing}
      setGlobalProcessing={setGlobalProcessing}
      type={'linkedEpmnt'}
      removeFromCurrentEquipments={removeFromLinkedEquipments}
      custNo={route?.params?.custNo}
      route={route}
      setBulkSave={setBulkSave}
      bulkSave={bulkSave}
    />
  );

  const filterEquipmentsLocally = (text, list = equipList) => {
    if (!text) return list;
    const lowercaseText = text.toLowerCase();
    return [...list].filter(
      item =>
        item?.equipment_type
          ?.toString()
          .toLowerCase()
          .includes(lowercaseText) ||
        item?.manufacturer_code?.toLowerCase().includes(lowercaseText) ||
        item?.serial_number?.toLowerCase().includes(lowercaseText) ||
        item?.model_number?.toLowerCase().includes(lowercaseText),
    );
  };

  // API search disabled: customer equipment is loaded up front (and via the refresh icon),
  // so search filters the local list only.
  // const searchEquipmentsOnline = async text => {
  //   const custDetails = await getCustDeatils(route?.params?.custNo);
  //   if (!custDetails?.interface_number) {
  //     Alert.alert('Interface number not exists');
  //     setFilteredEquipments([]);
  //     return;
  //   }
  //   try {
  //     setIsEquipmentSearching(true);
  //     const res = await getEquipmentsAndCustomersOnSearch(
  //       text,
  //       custDetails?.interface_number,
  //       'equipment',
  //     );
  //     setFilteredEquipments(res?.data?.equipment || []);
  //     Keyboard.dismiss();
  //   } catch (error) {
  //     setFilteredEquipments([]);
  //   } finally {
  //     setIsEquipmentSearching(false);
  //   }
  // };

  const searchFilterFunction = text => {
    setSearchText(text);
    setFilteredEquipments(filterEquipmentsLocally(text));
  };

const RenderCurrentEquipment = () => {
  if (route?.params.creation_type === 'Duplicate') {
    return null;
  }

  return <>
      <View>
        <Text
          // Link colour: the header colour, tinted until it reads on the body.
          style={styles.equipListHeading(fontSize, themeColors.link)}
          {...(isLinkedPage && {
            testID: equipment_test_ids.add_equipment_linked_equipments_heading,
            accessibilityLabel: equipment_test_ids.add_equipment_linked_equipments_heading,
          })}>
          {rt(isLinkedPage ? Strings.LINKED_EQUIPMENTS_HEADING : 'Current Equipments:')}
        </Text>
      </View>

      <View
        style={{
          width: '100%',
          alignSelf: 'center',
          flexShrink: 1, // stay within currentEqptStyle maxHeight and scroll instead of overlapping
        }}
      >
        <FlatList
          data={currentData}
          keyExtractor={item => String(item.equipment_id)}
          renderItem={isLinkedPage ? renderLinkedEquipItem : renderWoEquipItem}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
          }}
          // Always: at a large text size one or two cards can already be
          // taller than the capped box. A list that fits does not scroll.
          scrollEnabled
          ListEmptyComponent={() => (
            <EmptyListView
              message={isLinkedPage ? Strings.NO_EQUIPMENT_LINKED : Strings.NOCURRENTEQPTAVAILABLE}
              style={{marginTop:10}}
            />
          )}
        />
      </View>
    </>;
};

const RenderRefreshIcon = () =>
  (isConnected && erpSearch) ? (
    <Pressable
      ref={refreshTourRef}
      testID={equipment_test_ids.add_equipment_customer_equipments_refresh}
      accessible={true}
      accessibilityLabel={equipment_test_ids.add_equipment_customer_equipments_refresh}
      onPress={refreshCustomerEquipments}
      disabled={isCustEquipRefreshing}
      hitSlop={10}
      style={styles.refreshIconBtn}
    >
      <Icon name="sync" size={theme.iconSize.base} />
    </Pressable>
  ) : null;

const RenderCustomerEquipment = () => {

  return <>
    {route?.params.creation_type !== 'Duplicate' && (
      <View style={styles.custEquipHeadingRow}>
        <Text style={styles.equipListHeading(fontSize, themeColors.link)}>
          {rt('Customer Equipments:')}
        </Text>
        {RenderRefreshIcon()}
      </View>
    )}

    {equipList?.length > 5 && (
      <View ref={searchTourRef} collapsable={false} style={{  marginTop: 8, }}>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={Strings.SEARCH}
          value={searchText}
           width={'100%'}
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

      <View
        style={{
          flex: 1,
          width: '100%',
          justifyContent: 'center',
          alignSelf: 'center',
        }}>
        {isCustEquipRefreshing || isCustEquipLoading ? (
          <View style={styles.searchLoaderView}>
            <ActivityIndicator size={32} color={Colors.blue7} />
          </View>
        ) : (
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
            ListEmptyComponent={() => <EmptyListView message={Strings.NOCUSTEQUIPTAVAILABLE} />}
          />
        )}
      </View>
    </>;
};
  return (
    <View style={styles.container} pointerEvents={bulkSave ? 'none' : 'auto'}>
      <AddEquipHeader
        uiBackHandler={uiBackHandler}
        route={route}
        handleAddEquipmentSave={isLinkedPage ? handleLinkedEquipmentSave : warningBeforeDelete}
        bulkSave={bulkSave}
        pageName={pageName}
        creation_type={route?.params.creation_type}
      />
      <View style={{minHeight: 37, marginTop: 10}}>
        {/* Painted like web's buttons: the tenant's button colour with its
            contrast text, tertiary while pressed (ThemedPressable). */}
        <ThemedPressable
          ref={createTourRef}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID={equipment_test_ids.create_new_equipment_button}
          accessible={true}
          accessibilityLabel={equipment_test_ids.create_new_equipment_button}
          onPress={handleCreateButton}
          style={[styles.createView(orientation), styles.createButton]}>
          <View style={{flexDirection: 'row',alignItems:'center',justifyContent:'center'}}>
            <CreateButtonIcon />
            <ButtonLabel style={styles.wobtn(fontSize)}>{rt('Create New Equipment')}</ButtonLabel>
          </View>
        </ThemedPressable>
        {/* <Pressable
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          testID={equipment_test_ids.create_new_equipment_button}
          accessible={true}
          accessibilityLabel={equipment_test_ids.create_new_equipment_button}
          onPress={handleCreateButton}
          style={{flexDirection: 'row'}}>
          <View style={styles.createView(orientation)}>
            <View style={{flexDirection: 'row',alignItems:'center',justifyContent:'center'}}>
              <Icon
                name={'add'}
                size={theme.iconSize.sm}
                style={{color:Colors.black}}
              />
              <Text style={styles.wobtn(fontSize)}>{rt('Create New Equipment')}</Text>
            </View>
          </View>
        </Pressable> */}
      </View>
      {(pageName === 'workflows' || pageName === ADD_WORKFLOW_PAGE) && route?.params.creation_type !== 'Duplicate' && (
        <View>
          <Text style={styles.descTextView(fontSize)}>
            {rt('Select a piece of equipment from below to use on this Workflow.')}
          </Text>
        </View>
      )}

      {(pageName === CREATE_WARRANTY) && (
        <View>
          <Text style={styles.descTextView(fontSize)}>
            {rt('Select a piece of equipment.')}
          </Text>
        </View>
      )}

      {(pageName === LINKED_EQUIPMENT) && (
        <View>
          <Text style={styles.descTextView(fontSize)}>
            {rt(Strings.LINKED_EQP_SELECT_TO_LINK)}
          </Text>
        </View>
      )}

      {route?.params.creation_type === 'Duplicate' && (
        <View style={styles.custEquipHeadingRow}>
          <Text style={[styles.descTextView(fontSize), {flex: 1}]}>
            {rt('Select an equipment to duplicate.')}
          </Text>
          {RenderRefreshIcon()}
        </View>
      )}
      

      <View style={styles.currentCustomerView(orientation)}>
       {![ADD_WORKFLOW_PAGE, CREATE_WARRANTY].includes(pageName) &&
        route?.params.creation_type !== 'Duplicate' && (
        <View ref={currentTourRef} collapsable={false} style={styles.currentEqptStyle(orientation, height, currentCount)}>
          {RenderCurrentEquipment()}
        </View>
        )}
        <View ref={customerTourRef} collapsable={false} style={styles.flexContainer(orientation)}>
          {RenderCustomerEquipment()}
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
      <Walkthrough
        tourId={ADD_EQUIPMENT_TOUR_ID}
        steps={ADD_EQUIPMENT_WALKTHROUGH_STEPS}
        ready={!!pageName && !isCustEquipLoading && !isCustEquipRefreshing}
      />
    </View>
  );
};

export default AddEquipment;

const styles = StyleSheet.create({
  container: {height: '100%', width: '100%', backgroundColor: 'white'},
  searchLoaderView: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingTop: scale(20),
  },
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

  // Hugs its label, as when the outline sat on an inner View of a row.
  createButton: {
    alignSelf: 'flex-start',
  },
  wobtn: fontSize => ({
    marginLeft: 4,
    marginTop: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color:Colors.black
  }),

  descTextView: fontSize => ({
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.2,
    paddingHorizontal: 10,
    textAlign: 'center',
color:Colors.black
  }),
  custEquipHeadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  refreshIconBtn: {
    paddingHorizontal: 8,
  },
  // inkColor: themeColors.link. OLD: color: Colors.blue7 - unreadable on a blue body.
  equipListHeading: (fontSize, inkColor = Colors.blue7) => ({
    color: inkColor,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.black,
    paddingHorizontal: 5,
    textDecorationLine: 'underline',
    letterSpacing: 0.5,
    backgroundColor:'white'
  }),
  messageModalText: (fontSize) => ({
    color: Colors.red,
    marginBottom: 10,
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
  }),
  currentEqptStyle: (orientation, height, currentCount) => ({
    // Empty: sized by its content - a fixed 90 (overflow hidden) cut off
    // "No Current Equipment" once the text was large. With items: capped,
    // and the list scrolls inside (scrollEnabled below).
    maxHeight: orientation !== Strings.LANDSCAPE
      ? (currentCount > 0 ? height * 0.30 : undefined)
      : undefined,
    minHeight: currentCount > 0 ? 60 : 50,
    overflow: 'hidden',
    width: orientation === Strings.LANDSCAPE ? '49%' : '100%',
    marginBottom:orientation === Strings.LANDSCAPE ? scale(12) : 0 ,
  }),
   flexContainer: (orientation) => ({
    flex: 1,
    width: orientation === Strings.LANDSCAPE ? '49%' : '100%',
    marginLeft: orientation === Strings.LANDSCAPE ? '2%' : 0,
  }),
  currentCustomerView: (orientation) => ({
    flex: 1,
    flexDirection: orientation === Strings.LANDSCAPE ? 'row' : 'column',
    paddingHorizontal: scale(8),
    gap: orientation === Strings.LANDSCAPE ? 0 : scale(10),
  })
});
