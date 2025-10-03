import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { View, Text, ScrollView } from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { getWorkorderDetailsasync } from '../../services/WorkOrderService';

import Strings from '../../utils/Strings';
import { SearchDimensions, FontsFamily, equipmentDeleteProp } from '../../utils/Values';
import Search from '../workorder/search/Search';

import Colors from '../../utils/Colors';
import { WoListImageModal } from '../workorder/modals/wolistimagemodal/WoListImageModal';
import EquipDynamicHeader from '../../components/molecules/EquipDynamicHeader';
import DeleteTagModal from '../workorder/modals/tagdeletemodal/DeleteTagModal';
import TagNameModal from '../workorder/modals/tagdeletemodal/TagNameModal';
import EquipmentCard from './components/EquipmentCard';

import EquipmentFilters from './components/filters/EquipmentFilters';
import { useFocusEffect } from '@react-navigation/native';
import TagModal from '../workorderdetails/TagModal';
import WorkOrderSkeleton from '../../components/organisms/WorkOrderSkeleton';
import { useFontSize } from '../../components/FontSizeContext';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { useWorkflowContext } from '../workflow/WorkflowContext';
import { useWebSocket } from '../WebSocket/WebSocketContext';
import { equipmentDataDuplicateDetails } from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import { getCustomerEquipmentCount } from '../../services/EquipmentServices';
import { SafeAreaView } from 'react-native-safe-area-context';
const Equipment = ({ route, navigation, dynamicHeader, eqptData, pageName }) => {
  const { fontSize } = useFontSize();
  const { saveFlagForTabRender } = useTabData();
  const { getFlagForSocketRender, resetFlagForSocketRender } = useWebSocket();
  const woId = route?.params?.custId
    ? route?.params.woId
    : route?.params?.wonum;
  const custId = route?.params?.custId
    ? route?.params.custId
    : route?.params?.custItem;

  const [WoData, setWoData] = useState(null);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [woListforFilter, setWoListforFilter] = React.useState([]);
  const [search, setSearch] = React.useState('');
  const [loading, setLoading] = React.useState(true);
  const [ColorModalVisible, setColorModalVisible] = React.useState(false);
  const [eqptDataChanged, seteqptDataChanged] = React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [equipmentId, setEquipmentId] = React.useState('');
  const [serviceId, setServiceId] = React.useState('');
  const [workflowId, setWorkflowId] = React.useState('');
  const [workOrderAttachments] = React.useState('');
  const [woViewExpanded] = React.useState(true);
  const [DeleteTagModalVisible, setDeleteTagModalVisible] =
    React.useState(false);
  const [TagNameModalVisible, setTagNameModalVisible] = React.useState(false);
  const [TagFullName, SetTagFullName] = React.useState({});
  const [Wonum] = React.useState('');
  const [tagsArr, setTagsArr] = React.useState([]);
  const [settagViewExpanded] = React.useState(false);
  const [DeleteTag, SetDeleteTag] = React.useState({});
  const [custEquipCount, setCustEquipCount] = React.useState(0);
  const [uId, setUId] = React.useState(null);
  const scrollRef = useRef(null);
  const { cusEquipmentPosition, setCustomerEquipmentPosition } =
    useWorkflowContext();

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
    const { fetchFlag, workOrderData } = getFlagForSocketRender();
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
  const getWorkOrdersDetails = React.useCallback(async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const res = await getWorkorderDetailsasync(woId, user, custId);
    setUId(user);
    dynamicHeader
      ? setWorkOrderList(eqptData)
      : setWorkOrderList(res?.WorkOrderDetails?.equipments);

    dynamicHeader
      ? setWoListforFilter(eqptData)
      : setWoListforFilter(res?.WorkOrderDetails?.equipments);

    setWoData(res);

    setTimeout(() => {
      setLoading(false);
    }, 20);
  }, [woId, custId, dynamicHeader, eqptData]);

  const handleClearAction = () => {
    setServiceId('');
    setEquipmentId('');
    setWorkflowId('');
  };
  useFocusEffect(
    React.useCallback(() => {
      setServiceId('');
      setEquipmentId('');
      setWorkflowId('');
      setSearch('');
      getWorkOrdersDetails();
      getAllCustEquipCount();
      return () => { };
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
    saveFlagForTabRender(true);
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

  useLayoutEffect(() => {
    if (!scrollRef.current || cusEquipmentPosition.length === 0) return;

    const matchingItem = cusEquipmentPosition.find(
      item => item?.cust_id === custId,
    );

    if (matchingItem && scrollRef.current) {
      requestAnimationFrame(() => {
        scrollRef.current?.scrollTo({
          y: matchingItem.EquipmentlastScrollPosition,
          animated: false,
        });
      });
    }
  }, [loading, cusEquipmentPosition, custId]);

  const handleScroll = useCallback(position => {
    setCustomerEquipmentPosition(prev => {
      // Remove any previous instance of the workOrderID
      const filteredList = prev.filter(item => item.cust_id !== custId);

      // Add the new entry with the updated step_id
      return [
        ...filteredList,
        { cust_id: custId, EquipmentlastScrollPosition: position },
      ];
    });
  }, []);

  return (
    <SafeAreaView style={EquipmentStyles.mainView}>
      {!dynamicHeader && (
        <EquipDynamicHeader
          title={'Equipment Info'}
          route={route.params}
          navigation={navigation}
          reload={''}
          navigateToDuplicateScreen={
            workOrderList?.length > 0 || custEquipCount > 0 ? true : false
          }
        />
      )}

      {woListforFilter?.length > 0 && (
        <View style={{ width: '100%', marginTop: 5 }}>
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
      )}
      {woListforFilter?.length > 0 && (
        <EquipmentFilters
          handleWOnumberfilter={handleSnoFilter} //for filtering ids
          handleWODatefilter={handleModelfilter} //for filtering types
          handleStatusFilter={handleEqTypeFilter} //for filtering modal numbers
        />
      )}
      <View style={EquipmentStyles.mainView}>
        {loading ? (
          <WorkOrderSkeleton />
        ) : (
          <View style={EquipmentStyles.mainElseView}>
            {dynamicHeader ? (
              <View>
                {workOrderList?.length > 0 ? (
                  <ScrollView
                    keyboardShouldPersistTaps="always"
                    ref={scrollRef}
                    onMomentumScrollEnd={event => {
                      const scrollY = event.nativeEvent.contentOffset.y;
                      handleScroll(scrollY);
                    }}>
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
                        deleteProp={pageName === 'Customer' ? '' : equipmentDeleteProp?.workorder}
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
                    style={{ marginTop: 5 }}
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
                        deleteProp={pageName === 'Customer' ? '' : equipmentDeleteProp?.workorder}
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
        <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          customerNum={custId}
          workOrderAttachments={workOrderAttachments}
          SetActiveObject={SetWoImage}
        />
      </View>
    </SafeAreaView>
  );
};

export default Equipment;
