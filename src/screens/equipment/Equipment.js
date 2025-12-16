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
  TouchableOpacity,
} from 'react-native';
import EquipmentStyles from './EquipmentStyles';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {getWorkorderDetailsasync} from '../../services/WorkOrderService';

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
import {WoListImageModal} from '../workorder/modals/wolistimagemodal/WoListImageModal';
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
const Equipment = ({route, navigation, dynamicHeader, eqptData, pageName}) => {
  const {fontSize, iconSize} = useFontSize();
  const {saveFlagForTabRender} = useTabData();
  const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();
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
  const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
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
  const {cusEquipmentPosition, setCustomerEquipmentPosition} =
    useWorkflowContext();
  const [custNameFromdb, setcustNameFromdb] = React.useState('');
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
  return (
    <View style={EquipmentStyles.mainView} edges={{top: !dynamicHeader ? "additive" : "off" }}>
      {!dynamicHeader && (
        <View>
          <View style={styles.threeViews}>
            <View style={styles.backButtonView}>
              <TouchableOpacity onPress={handleBackButton}>
                <Image
                  source={require('../../assets/Images/Backimg.png')}
                  style={styles.backButtonIcon(iconSize)}
                />
              </TouchableOpacity>
            </View>

            <CommonSyncIcon
            isConnected={isConnected}
            onPress={handleSyncPress}
            containerStyle={styles.SyncImg}
          />   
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
                <View style={styles.Addbutton}>
                  <Pressable
                    style={({pressed}) => ({
                      opacity: pressed ? 0.4 : 1,
                    })}
                    onPress={() => {
                      route = route?.params;
                      if (custEquipCount > 0 || workOrderList?.length > 0) {
                        SubNavigation({
                          to: ADDEQUIPMENT,
                          navigation: navigation,
                          params: {
                            sono: route?.sono,
                            jobStatus: route?.jobStatus,
                            custNo: route?.custNo,
                            customerName: route?.customerName,
                            interfacenumber:
                              route?.route?.params?.interfacenumber ||
                              route?.interfacenumber,
                            customerDesc:
                              route?.route?.params?.customerDesc ||
                              route?.customerDesc,
                            work_order_workflow_id:
                              route?.route?.params?.work_order_workflow_id || 0,
                            workorder_step_id: 0,
                            pageName: route?.pageName,
                            // creation_type: 'Duplicate',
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
                            sono: route?.sono,
                            jobStatus: route?.jobStatus,
                            custNo: route?.custNo,
                            customerName: route?.customerName,
                            interfacenumber:
                              route?.route?.params?.interfacenumber ||
                              route?.interfacenumber,
                            customerDesc:
                              route?.route?.params?.customerDesc ||
                              route?.customerDesc,
                            work_order_workflow_id:
                              route?.route?.params?.work_order_workflow_id || 0,
                            workorder_step_id: 0,
                            type: 'Add',
                            // refreshnewEquipment: refreshnewEquipment,
                            pageName: route?.pageName,
                          },
                        });
                      }
                    }}>
                    <Image
                      source={require('../../assets/Images/Addimg.png')}
                      style={{
                        width: IconSizes.SEMISMALL,
                        height: IconSizes.SEMISMALL,
                        resizeMode: 'contain',
                      }}
                    />
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
          <View style={styles.eqinfoDetails}>
            <TouchableOpacity
              onPress={() => {
                const params = route?.route?.params || route?.params;
                navigation.navigate('TOP_CUST_TABS_NAVIGATION', {
                  screen: 'INFO_CUSTOMER',
                  custItem: params?.custNo || params?.custId,
                  wonum: params?.sono,
                  status: params?.jobStatus,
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
            </TouchableOpacity>
          </View>
          <View style={[styles.bottomLine]} />
        </View>
      )}

      {woListforFilter?.length > 0 && (
        <View style={{width: '100%',marginTop:8}}>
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
        {ImageModalVisible && <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          customerNum={custId}
          workOrderAttachments={workOrderAttachments}
          SetActiveObject={SetWoImage}
        />}
         {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={() => setDataSyncModalVisible(false)}
        handleModal={DataSyncModalVisible}
        navigation={navigation}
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
    width: '85%',
    alignItems: 'center',
  },
  cameraIcon: {
    flexDirection: FlexProps.DIRECTIONROW,
    width: '5%',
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
    // backgroundColor: 'red',
    // width: (WINDOWWIDTH * 50) / 100,
  }),
  backButtonIcon: iconSize => ({
    marginTop: 2,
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
    SyncImg: {
 paddingHorizontal: 5, width: 30
  }
});
