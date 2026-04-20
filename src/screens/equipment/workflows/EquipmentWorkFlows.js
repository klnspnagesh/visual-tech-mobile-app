import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Alert,
  StyleSheet,
  Pressable,
} from 'react-native';
import {WorkFlowStyles} from '../../workflow/WorkFlowStyles';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  LettersSpacing,
  SearchDimensions,
  increaseFontSize,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';

import {
  EquipmentWorkFlows_Values,
  Status,
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import Loader from '../../../utils/Loader';
import {useFocusEffect} from '@react-navigation/native';
import {checkStepRules} from '../../workflow/CheckStepRules';
import {wostatusasync} from '../../../services/WorkOrderService';
import {EventRegister} from 'react-native-event-listeners';
import {
  getUserFromStorageAsync,
} from '../../../services/LocalStorage';
import db from '../../../sqlDatabase/SqliteMainDb';
import moment from 'moment';
import Search from '../../workorder/search/Search';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {useFontSize} from '../../../components/FontSizeContext';
import {getCustomerDataFromDb} from '../../../utils/CustomerNameById';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import useWorkflowUIStore from '../../workflow/WorkflowStore/stores/WorkflowUIStore';
import { getEquipInterfaceNumber, getWorkordersByEquipment } from '../../../services/EquipmentServices';

const EquipmentWorkFlows = ({
  route,
  navigation,
  handleWoStatusFun,
}) => {
  console.log(route,'AHSGDAHSDHAGS')
  const {saveFlagForTabRender} = useTabData();
  const statusData = useWorkflowUIStore(state => state.statusData);
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();
  const sono = EquipmentWorkFlows_Values.Static_SONO;
  const customerNum = EquipmentWorkFlows_Values.Static_custNo;
  const [workflows, setworkflows] = useState([]);
  const [expandedLabel, setExpandedLabel] = useState([]);
  const [workflowsFilter, setworkflowsFilter] = useState([]);
  const [loading, setLoading] = useState(true);
  const [equipmentId, setEquipmentId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [search, setSearch] = useState('');
  const [requiredSteps, setRequiredSteps] = useState([]);
  const [requiredStepsVisible, setRequiredStepsVisibleVisible] =
    useState(false);
  const [custNameFromdb, setcustNameFromdb] = useState('');

  let orientation = HandleModeChange();



  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );
    setcustNameFromdb(customerNameFromDb);
  };

  useEffect(() => {
    getcustName();
  }, []);


  useEffect(() => {
    async function fetchData() {
      try {
        const LocalExpandedLabel = await getUserFromStorageAsync(
          EquipmentWorkFlows_Values.ExpandedLabel,
        );
        setExpandedLabel(LocalExpandedLabel || []);
      } catch (error) {}
    }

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
          (_, error) => reject(error)
        );
      }, reject);
    });
  }

  // const getWorkFlows = React.useCallback(async () => {
  //   setLoading(true);
  //   const equipId = route?.params?.equipmentId;
  //   const res = await fetchEquipmentDetails(equipId);

  //   setworkflows(res);
  //   setworkflowsFilter(res);
  //   setLoading(false);
  // }, [route?.params?.equipmentId]);



  const getWorkFlows = async () => {
  setLoading(true);

  const equipId = route?.params?.equipmentId;
  
console.log(route.params,'askjdhajsdga')
  if (isConnected) {
    const specificEquipment = await getEquipInterfaceNumber(equipId);
    console.log(specificEquipment,'specificEquipment')
     const res = await getWorkordersByEquipment(specificEquipment?.interface_number);
 console.log(res,'specificEquipment')
    if (res?.total_count > 0) {
      setworkflows(res.data);
      setworkflowsFilter(res.data);
    }
  } else {
    //  OFFLINE → use local DB
    const res = await fetchEquipmentDetails(equipId);

    setworkflows(res);
    setworkflowsFilter(res);
  }

  setLoading(false);
};

  useEffect(() => {
    getWorkFlows();
  }, [route?.params?.equipmentId]);


  const setCompleteWoFun = React.useCallback(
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
          step =>
            step.required &&
            !checkStepRules({item: step}),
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
      newStatus => {
        setCompleteWoFun(Status.COMPLETED);
      },
    );
    return () => {
      EventRegister.removeEventListener(zoneWoStatusListener);
    };
  }, [setCompleteWoFun]);

  const searchFilterFunction = text => {
    console.log(text,workflowsFilter,'hrgbfhybgefhe4')
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...workflowsFilter].filter(
          item =>
            item?.equipment_type
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.work_order_id
              ?.toString()
              ?.toLowerCase()
              .includes(lowercaseText) ||
            item?.interface_number
              ?.toString()
              ?.toLowerCase()
              .includes(lowercaseText),
        )
      : workflowsFilter;
    setworkflows(searchResults);
    setSearch(text);
  };

  return (
    <ScrollView style={WorkFlowStyles.mainView}>
      {loading ? (
        <View style={WorkFlowStyles.loaderStyle}>
          <Loader />
        </View>
      ) : (
        <View style={{marginTop:5}}>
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
          {workflows?.length > 0 ? (
            <View style={{flex: 1}}>
              {workflows.map((it, index) => (
                <Pressable
                  style={{width: '100%'}}
                  disabled={true}
                  onPress={() => {
                    saveFlagForTabRender(true);
                    SubNavigation({
                      to: TOP_TABS_NAVIGATION,
                      screen: Strings.DETAILS,
                      params: {
                        equipmentName: route?.params?.equipmentName,
                        equipmentId: MathTruncHandler(route?.params?.equipmentId),
                        id: MathTruncHandler(route?.params?.id),
                        sono: MathTruncHandler(it.work_order_id),
                        interfacenumber: MathTruncHandler(it.interface_number),
                        custNo: it.customer_id,
                        customerName: route?.params?.custName,
                        screen: Strings.EQUIPMENT_WORKORDERS,
                        equipObj: route?.params?.equipObj,
                        pageName: route?.params?.pageName,
                        from_screen: route?.params?.from_screen,
                        route: route?.params,
                        woName: route?.params?.woName || route?.params?.route.woName || '',
                        assignmentId: MathTruncHandler(it.assignment_id),
                      },
                      navigation: navigation,
                    });
                  }}>
                  <View style={styles.bordertextView(orientation)}>
                    <View style={styles.nameanddate}>
                      <View
                        style={{
                          flexDirection: 'row',
                          width: '60%',
                          overflow: 'hidden',
                        }}>
                        <View
                          style={{
                            flexDirection: 'row',
                            width: '100%',
                          }}>
                          <View style={{width: 'auto', maxWidth: '50%'}}>
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: increaseFontSize(
                                  FontsValues.SMALLMEDIUM,
                                  fontSize,
                                ),
                                color: Colors.black2,
                                letterSpacing: LettersSpacing.NORMAL,
                              }}>
                              {it?.name}
                            </Text>
                          </View>

                          <View
                            style={{
                              width: 'auto',
                              maxWidth: '50%',
                              marginLeft: 5,
                            }}>
                            <Text
                              numberOfLines={1}
                              style={{
                                fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
                                color: Colors.black2,
                                letterSpacing: LettersSpacing.NORMAL,
                              }}>
                              {it?.interface_number && it?.interface_number.trim() !== ''
                                ? `#${it?.interface_number}`
                                : `#${it?.work_order_id}`}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <View style={{width: '40%', alignItems: 'flex-end'}}>
                        <Text style={styles.dateView(fontSize)}>
                          {moment(it.created_date).format(
                            'h:mm A [on] MM/DD/YY',
                          )}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.woCustNameandstatusView}>
                      <View style={styles.wocustNameView}>
                        <Text style={styles.customerTextHeading(fontSize)}>
                          <Text style={styles.customerText(fontSize)}>
                            {it?.description}
                          </Text>
                        </Text>
                      </View>
                    </View>
                  </View>
                </Pressable>
              ))}
              <View
                pointerEvents={
                  statusData?.complete_status == 1 ? Status.NONE : Status.AUTO
                }>
                <View style={WorkFlowStyles.bottomView} />
              </View>
            </View>
          ) : (
            <View style={WorkFlowStyles.noWorkFlowsView}>
              <View style={{marginTop: (WINDOWHEIGHT * 40) / 100}}>
                <Text>No Work Orders</Text>
              </View>
            </View>
          )}
     
          
        </View>
      )}
    </ScrollView>
  );
};

export default EquipmentWorkFlows;

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
  },
  woCustNameandstatusView: {
    paddingHorizontal: 5,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  wocustNameView: {flexDirection: FlexProps.DIRECTIONROW, marginLeft: 3},
  customerTextHeading: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  customerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    width: 170,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPRO,
  }),

  bordertextView: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '97%' : '97%',
    height: 'auto',
    borderWidth: 1,
    borderColor: 'gray',
    marginTop: 10,
    borderRadius: 4,
    padding: 8,
    alignSelf: 'center',
  }),
  nameanddate: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginRight: 5,
    width: '100%',
  },
  dateView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    marginTop: 4,
  }),
});
