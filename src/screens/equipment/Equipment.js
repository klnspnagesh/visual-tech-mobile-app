import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';
import {getRolePermission} from '../../utils/rolePermissions';

import Strings from '../../utils/Strings';
import EmptyListView from '../../components/molecules/EmptyListView';
import {theme} from '../../theme';
import {
  SearchDimensions,
  FlexProps,
  JustifyContentProps,
  scaleIconBox,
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
import {useWebSocket} from '../WebSocket/WebSocketContext';
import {equipmentDataDuplicateDetails} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {SubNavigation} from '../../navigation/SubNavigation';
import {ADDEQUIPMENT, CREATEEQUIPMENT, TOP_TABS_NAVIGATION} from '../../utils/constants';
import {isPreWorkSignatureMissing} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {useWorkOrderListStore} from '../workorder/Store/WorkOrderListStore';
import ShowMessageModal from '../workflow/WorkFlowModals/ShowMessageModal';
import SignatureIcon from '../../assets/Images/signature.svg';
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
import Icon from 'react-native-vector-icons/Ionicons';

const Equipment = ({route, navigation, dynamicHeader, eqptData, eqptLoaded, pageName, refreshCustomerEquipments, isCustEquipRefreshing}) => {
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

  const [custNameFromdb, setcustNameFromdb] = useState('');
  const [viewMode, setViewMode] = useState('list');
  const [preSignatureRequiredVisible, setPreSignatureRequiredVisible] = useState(false);
 const isConnected = useIsConnected();
 const erpSearch = useLoginDetailsStore(state => state.erp_search);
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
  // Customer mode (dynamicHeader) gets its list from the parent via eqptData.
  // Read it through a ref so a new eqptData doesn't recreate
  // getWorkOrdersDetails and re-run the whole focus effect a second time.
  const eqptDataRef = useRef(eqptData);
  eqptDataRef.current = eqptData;

  useEffect(() => {
    if (!dynamicHeader) return;
    setWorkOrderList(eqptData);
    setWoListforFilter(eqptData);
    setSearch('');
  }, [dynamicHeader, eqptData]);

  // Customer mode waits on the parent's local query, and also on the effect
  // above copying eqptData into state — otherwise there's one render where
  // eqptLoaded is true but the list is still [] and the empty state flashes.
  // woListforFilter is only ever assigned eqptData itself in this mode, so a
  // reference mismatch means that sync hasn't happened yet. Every other
  // caller keeps the original loading flag driven by getWorkOrdersDetails.
  const showSkeleton = dynamicHeader
    ? eqptLoaded === false || woListforFilter !== eqptData
    : loading;

  const getWorkOrdersDetails = React.useCallback(async (showLoader = true) => {
    const user = useLoginDetailsStore.getState()?.[Strings.EMPID];

    if (dynamicHeader) {
      // The list is already in hand, so show it right away. WoData is only
      // used to build mBoardProps, so load it without holding up the list.
      setUId(user);
      setWorkOrderList(eqptDataRef.current);
      setWoListforFilter(eqptDataRef.current);
      const res = await getWorkorderDetailsasync(woId, user, custId);
      setWoData(res);
      return;
    }

    if (showLoader) setLoading(true);
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setUId(user);
    setWorkOrderList(res?.WorkOrderDetails?.equipments);
    setWoListforFilter(res?.WorkOrderDetails?.equipments);

    setWoData(res);

    if (showLoader) {
      setTimeout(() => {
        setLoading(false);
      }, 20);
    }
  }, [woId, custId, dynamicHeader]);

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

  const handlerLongClick = useCallback(tag => {
    setDeleteTagModalVisible(true);
    SetDeleteTag(tag);
  }, []);

  const handlerClick = useCallback(tag => {
    setTagNameModalVisible(true);
    SetTagFullName(tag);
  }, []);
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
  const equipmentUpdate = useCallback((equipId, woWfId) => {
    setWorkOrderList(previous =>
      previous?.filter(item => item?.equipment_id !== equipId),
    );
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

  const handleAddEquipmentPress = async () => {
  const currentRoute = route?.params;

  // Equipment can be reached without ever mounting TopTabsNavigation (e.g. the
  // WO list's direct Equipment shortcut), so its pre-work signature gate never
  // gets a chance to apply — check it here before allowing a new equipment add.
  const currentStatus = useWorkOrderListStore.getState().workOrdersById[currentRoute?.assignmentId]?.status;
  const missingPreWork = await isPreWorkSignatureMissing(currentRoute?.sono, currentStatus);
  if (missingPreWork) {
    setPreSignatureRequiredVisible(true);
    return;
  }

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

  if (custEquipCount > 0 || workOrderList?.length > 0 || (erpSearch && isConnected)) {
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

  // List helpers: stable props so React.memo(EquipmentCard) can skip
  // re-rendering cards whose data hasn't changed.
  const listMBoardProps = useMemo(
    () => ({
      sono: WoData?.WorkOrderDetails?.id,
      interfacenumber: WoData?.WorkOrderDetails?.interfacenumber,
      custNo: WoData?.WorkOrderDetails?.Customer?.id,
      customerName: WoData?.WorkOrderDetails?.Customer?.name,
      customerDesc: WoData?.WorkOrderDetails?.description,
      WoData: WoData,
    }),
    [WoData],
  );

  const equipKeyExtractor = useCallback(
    (item, index) => String(item?.equipment_id ?? index),
    [],
  );

  const renderCustEquipCard = useCallback(
    ({item, index}) => (
      <EquipmentCard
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
        mBoardProps={listMBoardProps}
        deleteProp={pageName === 'Customer' ? '' : equipmentDeleteProp?.equipment}
        assignmentId={MathTruncHandler(route?.params?.assignmentId)}
        canCreateTag={canCreateEquipmentTag}
        canDeleteTag={canDeleteEquipmentTag}
        canDeleteEquipment={canDeleteEquipmentRecord}
      />
    ),
    [
      woViewExpanded,
      settagViewExpanded,
      handlerClick,
      handlerLongClick,
      navigation,
      woId,
      uId,
      route,
      pageName,
      listMBoardProps,
      canCreateEquipmentTag,
      canDeleteEquipmentTag,
      canDeleteEquipmentRecord,
    ],
  );

  // Work-order list card: same props the old ScrollView/map passed.
  const renderWoEquipCard = useCallback(
    ({item, index}) => (
      <EquipmentCard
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
        mBoardProps={listMBoardProps}
        equipmentUpdate={equipmentUpdate}
        deleteProp={pageName === 'Customer' ? '' : equipmentDeleteProp?.equipment}
        assignmentId={MathTruncHandler(route?.params?.assignmentId)}
        canCreateTag={canCreateEquipmentTag}
        canDeleteTag={canDeleteEquipmentTag}
        canDeleteEquipment={canDeleteEquipmentRecord}
      />
    ),
    [
      woViewExpanded,
      settagViewExpanded,
      handlerClick,
      handlerLongClick,
      navigation,
      woId,
      uId,
      route,
      pageName,
      listMBoardProps,
      equipmentUpdate,
      canCreateEquipmentTag,
      canDeleteEquipmentTag,
      canDeleteEquipmentRecord,
    ],
  );

  const RenderRefreshIcon = () =>
    (refreshCustomerEquipments && isConnected && erpSearch) ? (
      <Pressable
        onPress={refreshCustomerEquipments}
        disabled={isCustEquipRefreshing}
        hitSlop={10}
        style={styles.refreshIconBtn}
      >
        <Icon name="sync" size={theme.iconSize.base} />
      </Pressable>
    ) : null;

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
                <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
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
                <View style={{ flexShrink: 1 }}>
                  <Text
                    style={styles.titleColor(fontSize)}
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.5}>
                    Equipments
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
                    <AddIcon width={theme.iconSize.base} height={theme.iconSize.base} />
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
              style={{ flexShrink: 1 }}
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
          {RenderRefreshIcon()}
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
        {isCustEquipRefreshing ? (
          <View style={styles.refreshLoaderView}>
            <ActivityIndicator size={32} color={Colors.blue7} />
          </View>
        ) : showSkeleton ? (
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
              <View style={{flex: 1}}>
                {workOrderList?.length > 0 ? (
                  // Virtualized so only on-screen cards mount; each card runs
                  // its own tag/memory-board/attachment queries on mount.
                  <FlatList
                    data={workOrderList}
                    keyExtractor={equipKeyExtractor}
                    renderItem={renderCustEquipCard}
                    keyboardShouldPersistTaps="always"
                    initialNumToRender={8}
                    maxToRenderPerBatch={8}
                    windowSize={7}
                    ListFooterComponent={<View style={EquipmentStyles.bottomStyle} />}
                  />
                ) : (
                  <EmptyListView message={Strings.NOEQUIPMENTS} style={{flex: 1}} />
                )}
              </View>
            ) : (
              <View style={{flex: 1}}>
                {WoData &&
                WoData.WorkOrderDetails &&
                workOrderList?.length > 0 ? (
                  // Virtualized so only on-screen cards mount and run their
                  // per-card queries.
                  <FlatList
                    style={{marginTop: 5}}
                    data={workOrderList}
                    keyExtractor={equipKeyExtractor}
                    renderItem={renderWoEquipCard}
                    keyboardShouldPersistTaps="always"
                    initialNumToRender={8}
                    maxToRenderPerBatch={8}
                    windowSize={7}
                    ListFooterComponent={<View style={EquipmentStyles.bottomStyle} />}
                  />
                ) : (
                  <EmptyListView message={Strings.NOEQUIPMENTS} style={{flex: 1}} />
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
      {preSignatureRequiredVisible && (
        <ShowMessageModal
          messageModalVisible={preSignatureRequiredVisible}
          showMessage="This work order does not have a pre-work signature. Please add it first."
          multipleActions={true}
          primaryResponseButton="Sign"
          primaryButtonIcon={SignatureIcon}
          handleMessageModal={() => {
            setPreSignatureRequiredVisible(false);
            // No signature pad accessible from here — send them to the
            // Details tab instead, which auto-opens it for a missing
            // pre-work signature the same way it does everywhere else.
            const currentRoute = route?.params;
            SubNavigation({
              to: TOP_TABS_NAVIGATION,
              navigation,
              params: {
                sono: currentRoute?.sono,
                custNo: currentRoute?.custNo,
                customerName: currentRoute?.customerName,
                interfacenumber: currentRoute?.interfacenumber,
                customerDesc: currentRoute?.customerDesc,
                assignmentId: currentRoute?.assignmentId,
                screen: Strings.DETAILS,
              },
            });
          }}
          secondaryResponseButton={Strings.CANCEL}
          closeModal={() => setPreSignatureRequiredVisible(false)}
        />
      )}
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
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.LibText,
    letterSpacing: 0.14,
    paddingHorizontal: 5,
  }),
  eqinfoDetailsText2: {
    fontWeight: theme.fontWeight.bold,
    color: Colors.INBLACK,
  },
  titleColor: fontSize => ({
    color: Colors.black3,
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
  }),
  backButtonIcon: iconSize => ({
    // marginTop: 2,
    width: scaleIconBox(theme.iconSize.px25),
    height: scaleIconBox(theme.iconSize.px25),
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
  refreshIconBtn: {
    paddingHorizontal: 8,
  },
  refreshLoaderView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
