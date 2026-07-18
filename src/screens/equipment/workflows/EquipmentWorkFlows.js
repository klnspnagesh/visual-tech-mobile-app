import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Alert,
  TouchableHighlight,
  StyleSheet,
} from 'react-native';
import {WorkFlowStyles} from '../../workflow/WorkFlowStyles';
import Colors from '../../../utils/Colors';
import {
  FontsFamily,
  FontsValues,
  SearchDimensions,
  increaseFontSize,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import {
  EquipmentWorkFlows_Values,
  Status,
  TOP_TABS_NAVIGATION,
  WINDOWHEIGHT,
} from '../../../utils/constants';
import Loader from '../../../utils/Loader';
import {checkStepRules} from '../../workflow/CheckStepRules';
import {wostatusasync} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import db from '../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import Search from '../../workorder/search/Search';
import {getCustomerDataFromDb} from '../../../utils/CustomerNameById';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {MathTruncHandler} from '../../../components/MathTruncHandler';
import {getEquipInterfaceNumber, getWorkordersByEquipment} from '../../../services/EquipmentServices';
import {useFontSize} from '../../../components/FontSizeContext';
import {scale} from '../../../utils/Responsive';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import {useWorkOrderListStore} from '../../workorder/Store/WorkOrderListStore';

const EquipmentWorkFlows = ({
  route,
  navigation,
  handleWoStatusFun,
}) => {
  const {saveFlagForTabRender} = useTabData();
  const isConnected = useIsConnected();
  const {fontSize} = useFontSize();

  const sono = EquipmentWorkFlows_Values.Static_SONO;
  const [workflows, setworkflows] = useState([]);
  const [expandedLabel, setExpandedLabel] = useState([]);
  const [workflowsFilter, setworkflowsFilter] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [requiredSteps, setRequiredSteps] = useState([]);
  const [requiredStepsVisible, setRequiredStepsVisibleVisible] = useState(false);
  const [custNameFromdb, setcustNameFromdb] = useState('');

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );
    setcustNameFromdb(customerNameFromDb);
  };

  useEffect(() => {
    getcustName();
    const fetchData = async () => {
      try {
        const LocalExpandedLabel = await getUserFromStorageAsync(
          EquipmentWorkFlows_Values.ExpandedLabel,
        );
        setExpandedLabel(LocalExpandedLabel || []);
      } catch (error) {}
    };
    fetchData();
  }, []);

  function fetchEquipmentDetails(equipId) {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `
          SELECT
            woEquip.*,
            wo.*,
            a.assignment_id
          FROM work_order_equipment woEquip
          INNER JOIN work_order wo
            ON woEquip.work_order_id = wo.work_order_id
          LEFT JOIN assignment a
            ON a.work_order_id = wo.work_order_id
          WHERE woEquip.equipment_id = ?
          `,
          [MathTruncHandler(equipId)],
          (_, res) => {
            const equipments = [];
            for (let i = 0; i < res.rows.length; i++) {
              equipments.push(res.rows.item(i));
            }
            resolve(equipments);
          },
          (_, error) => reject(error),
        );
      }, reject);
    });
  }

  const getWorkFlows = async () => {
    setLoading(true);
    const equipId = route?.params?.equipmentId;
    if (isConnected) {
      const specificEquipment = await getEquipInterfaceNumber(equipId);
      const res = await getWorkordersByEquipment(
        specificEquipment?.interface_number,
      );
      if (res?.total_count > 0) {
        setworkflows(res.data);
        setworkflowsFilter(res.data);
      }
    } else {
      const res = await fetchEquipmentDetails(equipId);
      setworkflows(res);
      setworkflowsFilter(res);
    }
    setLoading(false);
  };

  useEffect(() => {
    getWorkFlows();
  }, [route?.params?.equipmentId]);

  const setCompleteWoFun = useCallback(
    async newJobStatus => {
      if (!workflows && newJobStatus) {
        const res = await wostatusasync(sono, Status.COMPLETED);
        if (res?.success) {
          Alert.alert(EquipmentWorkFlows_Values.WOCompleted);
          handleWoStatusFun(res);
        }
      }

      const result = workflows.map(workflow => {
        const stepsMissing = workflow.Workflows_steps.filter(
          step => step.required && !checkStepRules({item: step}),
        ).map(step => step.name);
        return {
          work_order_workflow_id: workflow.work_order_workflow_id,
          workflow_name: workflow.workflow_name,
          stepsMissing,
        };
      });

      if (result.some(workflow => workflow?.stepsMissing?.length > 0)) {
        setRequiredSteps(result.filter(r => r.stepsMissing?.length > 0));
        setRequiredStepsVisibleVisible(true);
      } else {
        const res = await wostatusasync(sono, Status.COMPLETED);
        if (res?.success) {
          Alert.alert(EquipmentWorkFlows_Values.WOCompleted);
          handleWoStatusFun(res);
        }
      }
    },
    [handleWoStatusFun, sono, workflows],
  );

  useEffect(() => {
    const zoneWoStatusListener = EventRegister.addEventListener(
      EquipmentWorkFlows_Values.eventListener,
      () => {
        setCompleteWoFun(Status.COMPLETED);
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...workflowsFilter].filter(
          item =>
            item?.name?.toLowerCase().includes(lowercaseText) ||
            item?.interface_number?.toString().toLowerCase().includes(lowercaseText) ||
            item?.status?.toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText),
        )
      : workflowsFilter;
    setworkflows(searchResults);
    setSearch(text);
  };

  // Look up assignment + WO id from the store via interface_number
  const findStoreMatch = useCallback(interfaceNumber => {
    const {workOrdersById} = useWorkOrderListStore.getState();
    return Object.entries(workOrdersById).find(([, wo]) => {
      const stored = wo?.interfacenumber ?? wo?.interface_number;
      return String(stored) === String(interfaceNumber);
    });
  }, []);

  const handleCardPress = useCallback(
    item => {
      const match = findStoreMatch(item.interface_number);
      const assignmentId = match ? match[0] : undefined;
      const woId = match ? match[1]?.id : undefined;

      saveFlagForTabRender(true);
      navigation.replace(TOP_TABS_NAVIGATION, {
        equipmentName: route?.params?.equipmentName,
        equipmentId: MathTruncHandler(route?.params?.equipmentId),
        id: MathTruncHandler(route?.params?.id),
        sono: MathTruncHandler(woId),
        interfacenumber: MathTruncHandler(item.interface_number),
        custNo: item.customer_id,
        customerName: item.customer?.name || route?.params?.custName,
        screen: Strings.EQUIPMENT_WORKORDERS,
        equipObj: route?.params?.equipObj,
        pageName: route?.params?.pageName,
        from_screen: route?.params?.from_screen,
        route: route?.params,
        woName: item.name || route?.params?.woName || '',
        assignmentId: MathTruncHandler(assignmentId),
      });
    },
    [navigation, route, saveFlagForTabRender, findStoreMatch],
  );

  const formatAddress = item =>
    [item.address, item.city, item.state, item.country, item.zip_code]
      .filter(Boolean)
      .join(', ');

  return (
    <View style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <FlatList
          data={workflows}
          keyExtractor={item => item?.interface_number?.toString()}
          contentContainerStyle={{flexGrow: 1, marginTop: 5}}
          ListHeaderComponent={
            workflowsFilter?.length > 5 ? (
              <Search
                onChangeText={text => searchFilterFunction(text)}
                placeholder={Strings.SEARCH}
                value={search}
                width={SearchDimensions.WIDTH}
                height={SearchDimensions.HEIGHT}
                borderWidth={1}
                borderColor={Colors.gray4}
                inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                borderBottomWidth={3}
                borderBottomColor={Colors.shadowColor}
                isIconVisible={true}
              />
            ) : null
          }
          renderItem={({item}) => (
            <View style={Workorderstyles.listPageMainView}>
              <TouchableHighlight
                activeOpacity={0.6}
                underlayColor={Colors.tochableColor}
                disabled={true}
                onPress={() => handleCardPress(item)}>
                <View>
                  {/* Header — WoCardHeader */}
                  <View style={styles.headerRow}>
                    <View style={styles.nameNumRow}>
                      <Text
                        numberOfLines={1}
                        style={Workorderstyles.woNameText2(fontSize)}>
                        {item.name}
                      </Text>
                      <Text
                        // numberOfLines={1}
                        style={Workorderstyles.woNameTextname(fontSize)}>
                        #{item.interface_number}
                      </Text>
                    </View>
                  </View>

                  {/* Customer + Status — WoCardAddress */}
                  <View style={Workorderstyles.woCustNameandstatusView}>
                    {item.customer?.name ? (
                      <Text
                        numberOfLines={2}
                        style={Workorderstyles.customerText(fontSize)}>
                        {item.customer.name}
                      </Text>
                    ) : null}
                    {item.status ? (
                      <View style={styles.statusBadge}>
                        <Text style={styles.statusBadgeText(fontSize)}>
                          {item.status}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Address — WoCardAddress */}
                  {formatAddress(item).length > 0 ? (
                    <View style={Workorderstyles.addressView()}>
                      <Text style={Workorderstyles.reqDate(fontSize)}>
                        {formatAddress(item)}
                      </Text>
                    </View>
                  ) : null}

                  {/* Date — WoCardSchedule */}
                  {item.work_order_date ? (
                    <View style={Workorderstyles.statusMainView}>
                      <View style={styles.dateInnerRow}>
                        <Text style={Workorderstyles.reqDate(fontSize)}>
                          {moment(item.work_order_date).format('h:mm A')}
                        </Text>
                        <Text style={Workorderstyles.reqONDate(fontSize)}>
                          on
                        </Text>
                        <Text style={Workorderstyles.reqDate(fontSize)}>
                          {moment(item.work_order_date).format('MM/DD/YY')}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  {/* Description — WoCardStatsRow */}
                  {item.description ? (
                    <View style={[Workorderstyles.descriptionView, styles.descriptionBottom]}>
                      <Text style={Workorderstyles.reqDate(fontSize)}>
                        {item.description}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </TouchableHighlight>
            </View>
          )}
          ListEmptyComponent={
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>No Work Orders</Text>
              </View>
            </View>
          }
        />
      )}
    </View>
  );
};

export default EquipmentWorkFlows;

const styles = StyleSheet.create({
  headerRow: {
    paddingHorizontal: scale(4),
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: scale(2),
  },
  nameNumRow: {
    flexDirection: 'row',
    flexWrap:'wrap',
    flex: 1,
    alignItems: 'center',
    marginRight: scale(8),
  },
  statusBadge: {
    height: 20,
    paddingHorizontal: scale(10),
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: Colors.blue7 || '#007AFF',
  },
  statusBadgeText: fontSize => ({
    color: '#fff',
    fontSize: increaseFontSize(FontsValues.VERYSMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontWeight: 'bold',
  }),
  dateInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  descriptionBottom: {
    marginBottom: scale(6),
  },
});
