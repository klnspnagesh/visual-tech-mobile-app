import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  ScrollView,
  Image,
  Pressable,
  StyleSheet,
} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import {getRolePermission} from '../../utils/rolePermissions';

import Strings from '../../utils/Strings';
import {
  SearchDimensions,
  FontsFamily,
  FlexProps,
  IconSizes,
  FontWeight,
  JustifyContentProps,
  increaseIconSize,
  increaseFontSize,
  FontsValues,
  equipmentDeleteProp
} from '../../utils/Values';
import Search from '../workorder/search/Search';

import Colors from '../../utils/Colors';
import {WoListImageScreen} from '../workorder/modals/wolistimagemodal/WoListImageScreen';
import EquipDynamicHeader from '../../components/molecules/EquipDynamicHeader';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import EquipmentCard from './components/EquipmentCard';

import EquipmentFilters from './components/filters/EquipmentFilters';
import {useFocusEffect} from '@react-navigation/native';
import TagModal from '../workorderdetails/TagModal';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import {useFontSize} from '../../components/FontSizeContext';
import {useTabData} from '../../navigation/CreateTopTabContext/TabDataContext';
import {useWorkflowContext} from '../workflow/WorkflowContext';
import {useWebSocket} from '../WebSocket/WebSocketContext';
import {equipmentDataDuplicateDetails} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {SubNavigation} from '../../navigation/SubNavigation';
import {ADDEQUIPMENT, CREATEEQUIPMENT} from '../../utils/constants';
import {getCustomerEquipmentCount} from '../../services/EquipmentServices';
import useIsConnected from '../../components/atoms/useIsConnected';
import CommonSyncIcon from '../workorder/workorder/createWo/CommonSyncIcon';
import DataSyncModal from '../../components/organisms/DataSyncModal';
import ArrowIcon from '../../assets/Images/arrow.svg';
import { useLoginDetailsStore } from '../../store/globalStore';
import { scale } from '../../utils/Responsive';
import AddIcon from '../../assets/Images/plus.svg';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { equipment_test_ids } from '../../utils/AutomationTestId';
import ViewToggle from '../../components/molecules/ViewToggle';
import EquipmentTableView from '../../components/molecules/EquipmentTableView';
import useEquipmentAttachmentStore from './library/EquipmentAttachmentStore';

const Equipment = ({route, navigation, dynamicHeader, eqptData, pageName}) => {
  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const canViewEquipmentList = getRolePermission('equipment.list.view');
  const canCreateEquipment = getRolePermission('equipment.list.create');
  const canFilterEquipmentList = getRolePermission('equipment.list.filters');
  const canCreateEquipmentTag = getRolePermission('equipment.list.tags.create');
  const canDeleteEquipmentTag = getRolePermission('equipment.list.tags.delete');
  const canDeleteEquipmentRecord = getRolePermission('equipment.list.delete');
  const canViewEquipmentDetails = getRolePermission('equipment.details.view');
  const clearAttachments = useEquipmentAttachmentStore(state => state.clearAttachments);
  const {fontSize, iconSize} = useFontSize();
  const {saveFlagForTabRender} = useTabData();
  const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();
  const woId = route?.params?.woId
    ? route?.params.woId
    : route?.params?.wonum;
  const custId = route?.params?.custId
    ? route?.params.custId
    : route?.params?.custItem;

  const [WoData, setWoData] = useState(null);
  const [workOrderList, setWorkOrderList] = useState([]);
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [ColorModalVisible, setColorModalVisible] = useState(false);
  const [eqptDataChanged, seteqptDataChanged] = useState(false);
  const [ImageModalVisible, setImageModalVisible] = useState(false);
  const [WoImage, SetWoImage] = useState('');
  const [equipmentId, setEquipmentId] = useState('');
  const [serviceId, setServiceId] = useState('');
  const [workflowId, setWorkflowId] = useState('');
  const [workOrderAttachments] = useState('');
  const [woViewExpanded] = useState(true);
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = useState(false);
  const [TagFullName, SetTagFullName] = useState({});
  const [Wonum] = useState('');
  const [tagsArr, setTagsArr] = useState([]);
  const [settagViewExpanded] = useState(false);
  const [DeleteTag, SetDeleteTag] = useState({});
  const [custEquipCount, setCustEquipCount] = useState(0);
  const [uId, setUId] = useState(null);
  const scrollRef = useRef(null);
  const {cusEquipmentPosition, setCustomerEquipmentPosition} =
    useWorkflowContext();
  const [custNameFromdb, setcustNameFromdb] = useState('');
  const [viewMode, setViewMode] = useState('list');
 const isConnected = useIsConnected();
  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.equipment_type
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) ||
            item?.manufacturer_code?.toLowerCase().includes(lowercaseText) ||
            item?.serial_number?.toLowerCase().includes(lowercaseText) ||
            item?.model_number?.toLowerCase().includes(lowercaseText),
        )
      : woListforFilter;
    setWorkOrderList(searchResults);
    setSearch(text);
  };

  const tagUpdated = value => {
    const updateTagArr = tagsArr.filter(it => it.id !== value.id);
    setTagsArr(updateTagArr);
  };

  React.useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
    if (fetchFlag && workOrderData.length > 0) {
      setSocketUpdate(fetchFlag, workOrderData);
    }
  }, [getFlagForSocketRender]);

  const setSocketUpdate = React.useCallback(
    async (fetchFlag, workOrderData) => {
      if (Array.isArray(workOrderData) && workOrderData.length > 0) {
        const [firstEntry] = workOrderData;

        if (
          workOrderData[0]?.operation === 'INSERT' &&
          workOrderData[0]?.tableName === 'work_order_equipment'
        ) {
          if (workOrderData.length > 1) {
            setWorkOrderList(previous => [
              ...previous, // Keep all the existing objects
              workOrderData[1]?.objects[0], // Add the new object
            ]);
          } else {
            const equipmentList = await equipmentDataDuplicateDetails(
              firstEntry?.objects[0]?.equipment_id?.toString(),
            );
            setWorkOrderList(previous => [
              ...previous, // Keep all the existing objects
              equipmentList, // Add the new object
            ]);
          }
        }
      }
      return () => {
        resetFlagForSocketRender();
      };
    },
    [eqptData],
  );
  const getAllCustEquipCount = async () => {
    const count = await getCustomerEquipmentCount(custId);
    setCustEquipCount(count);
  };
  const getWorkOrdersDetails = React.useCallback(async (showLoader = true) => {
    if (showLoader) setLoading(true);
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setUId(user);
    dynamicHeader
      ? setWorkOrderList(eqptData)
      : setWorkOrderList(res?.WorkOrderDetails?.equipments);

    dynamicHeader
      ? setWoListforFilter(eqptData)
      : setWoListforFilter(res?.WorkOrderDetails?.equipments);

    setWoData(res);

    if (showLoader) {
      setTimeout(() => {
        setLoading(false);
      }, 20);
    }
  }, [woId, custId, dynamicHeader, eqptData]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };
  const hasLoadedRef = React.useRef(false);
  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      setSearch('');
      const isFirstLoad = !hasLoadedRef.current;
      hasLoadedRef.current = true;
      getWorkOrdersDetails(isFirstLoad);
      getAllCustEquipCount();
      return () => {};
    }, [getWorkOrdersDetails]),
  );

  const handlerLongClick = tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  };

  const handlerClick = tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  };
  const sortSerialNo = typeofSort => {
    const sortedWList = [...woListforFilter].sort(function (a, b) {
      return typeofSort === 'asc'
        ? a.equipment_id - b.equipment_id
        : b.equipment_id - a.equipment_id;
    });

    setWorkOrderList(sortedWList);
  };
  const handleSnoFilter = bool => {
    bool === true ? sortSerialNo('asc') : sortSerialNo('desc');
  };

  const modelSort = typeofSort => {
    const sortedWList = [...woListforFilter].sort((a, b) => {
      return typeofSort === 'asc'
        ? a.equipment_type.localeCompare(b.equipment_type)
        : b.equipment_type.localeCompare(a.equipment_type);
    });

    setWorkOrderList(sortedWList);
  };

  const handleModelfilter = bool => {
    bool === true ? modelSort('asc') : modelSort('desc');
  };

  const etypeSort = typeofSort => {
    //sorting for modal number
    const sortedWList = [...woListforFilter].sort(function (a, b) {
      const typeA = a.model_number.toUpperCase(); // Convert to uppercase for case-insensitive sorting
      const typeB = b.model_number.toUpperCase();
      if (typeofSort === 'asc') {
        return typeA.localeCompare(typeB);
      } else {
        return typeB.localeCompare(typeA);
      }
    });
    setWorkOrderList(sortedWList);
  };
  const handleEqTypeFilter = bool => {
    bool === true ? etypeSort('asc') : etypeSort('desc');
  };
  const equipmentUpdate = (equipId, woWfId) => {
    let temp_list = workOrderList?.filter(
      item => item?.equipment_id !== equipId,
    );
    setWorkOrderList(temp_list);
    // saveFlagForTabRender(true);
  };

  // useEffect(() => {
  //   if (cusEquipmentPosition.length === 0) return;

  //   cusEquipmentPosition.forEach((item, index) => {
  //     setTimeout(() => {
  //       if(item?.cust_id === custId){
  //         scrollRef.current?.scrollTo({ y: item?.EquipmentlastScrollPosition, animated: false });
  //       }
  //     }, 100);
  //   });
  // }, [loading]);

  // useLayoutEffect(() => {
  //   if (!scrollRef.current || cusEquipmentPosition.length === 0) return;

  //   const matchingItem = cusEquipmentPosition.find(
  //     item => item?.cust_id === custId,
  //   );

  //   if (matchingItem && scrollRef.current) {
  //     requestAnimationFrame(() => {
  //       scrollRef.current?.scrollTo({
  //         y: matchingItem.EquipmentlastScrollPosition,
  //         animated: false,
  //       });
  //     });
  //   }
  // }, [loading, cusEquipmentPosition, custId]);

  const handleScroll = useCallback(position => {
    setCustomerEquipmentPosition(prev => {
      // Remove any previous instance of the workOrderID
      const filteredList = prev.filter(item => item.cust_id !== custId);

      // Add the new entry with the updated step_id
      return [
        ...filteredList,
        {cust_id: custId, EquipmentlastScrollPosition: position},
      ];
    });
  }, []);

  const handleBackButton = () => {
    navigation.goBack();
  };

  const getcustName = async () => {
    const customerNameFromDb = await getCustomerDataFromDb(
      route?.params?.equipObj?.customer_id,
    );
    setcustNameFromdb(customerNameFromDb);
  };

  React.useEffect(() => {
    getcustName();
  }, []);
 const handleSyncPress = () => {
  setDataSyncModalVisible(true);   
};
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}

  const handleAddEquipmentPress = () => {
  const currentRoute = route?.params;

  const commonParams = {
    sono: currentRoute?.sono,
    custNo: currentRoute?.custNo,
    customerName: currentRoute?.customerName,
    interfacenumber:
      currentRoute?.route?.params?.interfacenumber ||
      currentRoute?.interfacenumber,
    customerDesc:
      currentRoute?.route?.params?.customerDesc ||
      currentRoute?.customerDesc,
    work_order_workflow_id:
      currentRoute?.route?.params?.work_order_workflow_id || 0,
    workorder_step_id: 0,
    pageName: currentRoute?.pageName,
  };

  if (custEquipCount > 0 || workOrderList?.length > 0) {
    SubNavigation({
      to: ADDEQUIPMENT,
      navigation,
      params: commonParams,
    });
  } else {
    SubNavigation({
      to: CREATEEQUIPMENT,
      navigation,
      params: {
        ...commonParams,
        equipment_id: 0,
        type: 'Add',
      },
    });
  }
};

  const handleEquipmentRowPress = useCallback(
    item => {
      if (!canViewEquipmentDetails) return;
      clearAttachments();
      const newBuildRoute = route?.params?.params?.route
        ? route?.params?.params?.route
        : route?.params;
      const mBoardProps = {
        sono: WoData?.WorkOrderDetails?.id,
        interfacenumber: WoData?.WorkOrderDetails?.interfacenumber,
        custNo: WoData?.WorkOrderDetails?.Customer?.id,
        customerName: WoData?.WorkOrderDetails?.Customer?.name,
        customerDesc: WoData?.WorkOrderDetails?.description,
        WoData: WoData,
      };
      SubNavigation({
        to: Strings.TOP_EQUIP_TABS_NAVIGATION,
        navigation,
        params: {
          equipmentName: item?.equipment_type,
          equipmentId: item?.equipment_id,
          id: uId,
          route: newBuildRoute,
          equipObj: item,
          editable: false,
          pageName:
            route?.params?.pageName === 'equipment'
              ? route?.params?.pageName
              : pageName || route?.pageName,
          from_screen: route?.params?.from_screen,
          sono: woId || route?.params?.sono,
          mBoardProps,
          custName: route?.params?.custName
            ? route?.params?.custName
            : route?.params?.customerName,
          custNo: route?.params?.custNo
            ? route?.params?.custNo
            : route?.params?.custItem,
          interfacenumber: route?.params?.interfacenumber
            ? route?.params?.interfacenumber
            : route?.params?.route?.params?.interfacenumber
              ? route?.params?.route?.params?.interfacenumber
              : route?.params?.interface_number
                ? route?.params?.interface_number
                : null,
          screen: Strings.EQUIPMENT_INFO,
        },
      });
    },
    [canViewEquipmentDetails, clearAttachments, route, navigation, uId, woId, pageName, WoData],
  );

  return (
    <View style={EquipmentStyles.mainView} edges={{top: !dynamicHeader ? "additive" : "off" }}>
      {!dynamicHeader && (
        <View>
          <View style={styles.threeViews}>
            <View style={styles.backButtonView}>
              <Pressable 
            testID={equipment_test_ids.equipment_back_icon} 
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_back_icon}
              onPress={handleBackButton}
             hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <ArrowIcon width={28} height={28} />
              </Pressable>
            </View>

            {!isConnected && <CommonSyncIcon
              SyncErrorMsgModal={handleSyncPress}
            />}   
            <View style={styles.titleView}>
              <View
                style={{
                  flexDirection: 'row',
                  width: '80%',
                  justifyContent: 'center',
                  alignItems: 'center',
                }}>
                <View>
                  <Text style={styles.titleColor(fontSize)} numberOfLines={1}>
                    Equipment
                  </Text>
                </View>
              </View>
            </View>
            <View style={styles.cameraIcon}>
              <View>
                {canCreateEquipment && (
                  <Pressable
                    style={({ pressed }) => ({
                      opacity: pressed ? 0.4 : 1,
                    })}
                     testID={equipment_test_ids.work_order_equipment_plus}
                    accessible={true}
                    accessibilityLabel={equipment_test_ids.work_order_equipment_plus}
                    onPress={handleAddEquipmentPress}>
                    <AddIcon width={24} height={24} />
                  </Pressable>
                )}
              </View>
            </View>
          </View>
          <View style={styles.eqinfoDetails}>
            <Pressable
              testID={equipment_test_ids.equipment_header_customer_name}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_header_customer_name}
              disabled={!canViewCustomerDetails}
              onPress={() => {
                const params = route?.route?.params || route?.params;
                navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                  screen: 'INFO_CUSTOMER',
                  custItem: params?.custNo || params?.custId,
                  wonum: params?.sono,
                  interfacenumber: params?.interfacenumber,
                  custName: params?.customerName,
                  from_screen: 'equipment',
                });
              }}>
              <Text
                numberOfLines={1}
                style={styles.eqinfoDetailsText(fontSize)}>
                {route?.customerName ||
                  route?.params?.route?.customerName ||
                  route?.custName ||
                  custNameFromdb?.name ||
                  route?.params?.custName ||
                  route?.params?.customerName}
              </Text>
            </Pressable>
          </View>
          <View style={[styles.bottomLine]} />
        </View>
      )}

      {canViewEquipmentList && woListforFilter?.length > 0 && (
        <View style={styles.toolsRow}>
          <View style={styles.searchWrapper}>
            <Search
              onChangeText={text => searchFilterFunction(text)}
              placeholder={Strings.SEARCH}
              value={search}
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
          <ViewToggle
            viewMode={viewMode}
            onChangeMode={setViewMode}
            listTestID={equipment_test_ids.equipment_list_view_toggle_list}
            gridTestID={equipment_test_ids.equipment_list_view_toggle_grid}
            toggleBtnStyle={styles.viewToggleBtn}
            iconSize={20}
          />
        </View>
      )}
      {canViewEquipmentList && canFilterEquipmentList && woListforFilter?.length > 0 && (
        <EquipmentFilters
          handleWOnumberfilter={handleSnoFilter} //for filtering ids
          handleWODatefilter={handleModelfilter} //for filtering types
          handleStatusFilter={handleEqTypeFilter} //for filtering modal numbers
        />
      )}
      <View style={EquipmentStyles.mainView}>
        {loading ? (
          <WorkOrderSkeleton />
        ) : !canViewEquipmentList ? null : (
          <View style={EquipmentStyles.mainElseView}>
            {viewMode === 'grid' ? (
              <EquipmentTableView
                data={workOrderList}
                fontSize={fontSize}
                iconSize={iconSize}
                onPress={handleEquipmentRowPress}
                emptyText={Strings.NOEQUIPMENTS}
                getTestId={item => equipment_test_ids.equipment_list_table_row(item?.equipment_id)}
                navigation={navigation}
                route={route}
                woId={woId}
                pageName={pageName || route?.params?.pageName}
                mBoardProps={{
                  sono: WoData?.WorkOrderDetails?.id,
                  interfacenumber: WoData?.WorkOrderDetails?.interfacenumber,
                  custNo: WoData?.WorkOrderDetails?.Customer?.id,
                  customerName: WoData?.WorkOrderDetails?.Customer?.name,
                  customerDesc: WoData?.WorkOrderDetails?.description,
                  WoData: WoData,
                }}
                canCreateTag={canCreateEquipmentTag}
                canDeleteTag={canDeleteEquipmentTag}
              />
            ) : dynamicHeader ? (
              <View>
                {workOrderList?.length > 0 ? (
                  <ScrollView
                    keyboardShouldPersistTaps="always"
                    // ref={scrollRef}
                    // onMomentumScrollEnd={event => {
                    //   const scrollY = event.nativeEvent.contentOffset.y;
                    //   handleScroll(scrollY);
                    // }}
                    >
                    {workOrderList.map((item, index) => (
                      <EquipmentCard
                        key={index}
                        item={item}
                        index={index}
                        woViewExpanded={woViewExpanded}
                        settagViewExpanded={settagViewExpanded}
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                        navigation={navigation}
                        woId={woId}
                        uId={uId}
                        route={route}
                        pageName={pageName || route?.params?.pageName}
                        from_screen={route?.params?.from_screen}
                        interfacenumber={
                          route?.params?.interfacenumber ||
                          route?.params?.route?.params?.interfacenumber
                        }
                        mBoardProps={{
                          sono: WoData?.WorkOrderDetails?.id,
                          interfacenumber:
                            WoData?.WorkOrderDetails?.interfacenumber,
                          custNo: WoData?.WorkOrderDetails?.Customer?.id,
                          customerName:
                            WoData?.WorkOrderDetails?.Customer?.name,
                          customerDesc: WoData?.WorkOrderDetails?.description,
                          WoData: WoData,
                        }}
                        deleteProp={pageName === 'Customer' ? '' : equipmentDeleteProp?.equipment}
                        assignmentId={MathTruncHandler(route?.params?.assignmentId)}
                        canCreateTag={canCreateEquipmentTag}
                        canDeleteTag={canDeleteEquipmentTag}
                        canDeleteEquipment={canDeleteEquipmentRecord}
                      />
                    ))}

                    <View style={EquipmentStyles.bottomStyle} />
                  </ScrollView>
                ) : (
                  <Text style={EquipmentStyles.noeqptTxt(fontSize)}>
                    {Strings.NOEQUIPMENTS}
                  </Text>
                )}
              </View>
            ) : (
              <View>
                {WoData &&
                WoData.WorkOrderDetails &&
                workOrderList?.length > 0 ? (
                  <ScrollView
                    style={{marginTop: 5}}
                    keyboardShouldPersistTaps="always">
                    {workOrderList.map((item, index) => (
                      <EquipmentCard
                        key={index}
                        item={item}
                        index={index}
                        woViewExpanded={woViewExpanded}
                        settagViewExpanded={settagViewExpanded}
                        handlerClick={handlerClick}
                        handlerLongClick={handlerLongClick}
                        navigation={navigation}
                        woId={woId}
                        uId={uId}
                        route={route}
                        pageName={pageName || route?.params?.pageName}
                        from_screen={route?.params?.from_screen}
                        mBoardProps={{
                          sono: WoData?.WorkOrderDetails?.id,
                          interfacenumber:
                            WoData?.WorkOrderDetails?.interfacenumber,
                          custNo: WoData?.WorkOrderDetails?.Customer?.id,
                          customerName:
                            WoData?.WorkOrderDetails?.Customer?.name,
                          customerDesc: WoData?.WorkOrderDetails?.description,
                          WoData: WoData,
                        }}
                        equipmentUpdate={equipmentUpdate}
                        deleteProp={pageName === 'Customer' ? '' : equipmentDeleteProp?.equipment}
                        assignmentId={MathTruncHandler(route?.params?.assignmentId)}
                        canCreateTag={canCreateEquipmentTag}
                        canDeleteTag={canDeleteEquipmentTag}
                        canDeleteEquipment={canDeleteEquipmentRecord}
                      />
                    ))}

                    <View style={EquipmentStyles.bottomStyle} />
                  </ScrollView>
                ) : (
                  <Text style={EquipmentStyles.noeqptTxt(fontSize)}>
                    {Strings.NOEQUIPMENTS}
                  </Text>
                )}
              </View>
            )}
          </View>
        )}
        <View style={EquipmentStyles.gapView} />

        <TagModal
          handlecolorModal={() => setColorModalVisible(!ColorModalVisible)}
          ColorModalVisible={ColorModalVisible}
        />

        <DeleteTagModal
          handleDeleteTagModal={() => setDeleteTagModalVisible(false)}
          handleDeleteTagCloseModal={DeleteTagModalVisible}
          navigation={navigation}
          tagname={DeleteTag}
          tagupdate={value => tagUpdated(value)}
        />
        <TagNameModal
          handleTagNameModal={() => setTagNameModalVisible(false)}
          handleTagNameCloseModal={TagNameModalVisible}
          navigation={navigation}
          tagfullname={TagFullName}
          workordernum={Wonum}
        />
        {ImageModalVisible && <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          customerNum={custId}
          workOrderAttachments={workOrderAttachments}
          SetActiveObject={SetWoImage}
        />}
         {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
      />}
      </View>
    </View>
  );
};

export default Equipment;

const styles = StyleSheet.create({
  bottomLine: {
    borderBottomWidth: 2,
    width: SearchDimensions.WIDTH100,
    borderBottomColor: Colors.blue7,
  },
  jobStatusStyle: {
    alignSelf: 'flex-end',
    marginRight: 1,
    marginTop: 8,
  },
  eqinfoDetails: {
    flexDirection: 'row',
    marginLeft: 5,
    marginTop: 5,
    justifyContent: 'space-between',
  },
  titleView: {
    flex: 1,
    alignItems: 'center',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eqinfoDetailsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.LibText,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  eqinfoDetailsText2: {
    fontWeight: FontWeight.BOLD,
    color: Colors.INBLACK,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
  }),
  backButtonIcon: iconSize => ({
    // marginTop: 2,
    width: increaseIconSize(IconSizes.LARGE, iconSize),
    height: increaseIconSize(IconSizes.LARGE, iconSize),
  }),
  headerDetails: {
    marginTop: 40,
  },
  threeViews: {
    width: '100%',
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    marginTop: 5,
  },
    backButtonView: {
    width: 30,
     justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal:scale(4),
  },
  toolsRow: {
    width: '100%',
    marginTop: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: scale(6),
  },
  searchWrapper: {
    flex: 1,
  },
  viewToggleBtn: {
    width: 40,
    height: 36,
  },
});
