import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {workorderListAsync} from '../../../../services/AuthService';
import Strings from '../../../../utils/Strings';
import CustomText from '../../../../components/atoms/CustomText';
import {HandleModeChange} from '../../../../utils/OrientationChange';

import DuplicateWoCreationModal from './DuplicateWoCreationModal';
import Colors from '../../../../utils/Colors';
import {useFontSize} from '../../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../../components/organisms/WorkOrderSkeleton';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {getCustomerDataFromDb} from '../../../../utils/CustomerNameById';
import {fetchWoListBasedOnTech} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import CommonSyncIcon from './CommonSyncIcon';
import DataSyncModal from '../../../../components/organisms/DataSyncModal';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';

const CreateWorkOrderScreen = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [data, setData] = useState([]);
  const [selectedObj, setselectedObj] = useState(null);
  const [cID, setCID] = useState(data?.work_order_id);
  const [custID, setCustID] = useState(data?.customer_id);
  const [interfaceNo, setinterfaceNo] = useState(data?.interface_number);
   const isConnected = useIsConnected();
  let orientation = HandleModeChange();
  const iconSizeValue = increaseIconSize(25, iconSize);
  const {handleDuplicateModal, duplicateModalStatus} = WorkOrderUseContext();
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);
  const getWorkOrdersList = React.useCallback(async () => {
    setLoading(true);
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const res = await workorderListAsync(user);
      setWorkOrderList(res?.WorkOrderList);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  }, []);

useEffect(() => {
    getWorkOrdersList();
  }, [getWorkOrdersList]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetchWoListBasedOnTech();
        if (res) {
          const updatedData = await Promise.all(
            res.map(async item => {
              try {
                const customerNameFromDb = await getCustomerDataFromDb(
                  item.customer_id,
                );
                return {...item, customer_name: customerNameFromDb?.name};
              } catch (error) {}
            }),
          );
          setData(updatedData);
          setCID(updatedData?.work_order_id);
          setinterfaceNo(updatedData?.interface_number);
        }
      } catch (error) {
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const DuplicateWo = item => {
    handleDuplicateModal();
    setselectedObj(item);
    setCID(item?.work_order_id);
    setCustID(item?.customer_id);
    setinterfaceNo(item?.interface_number);
  };
 const handleSyncPress = () => {
  setDataSyncModalVisible(true);
};
  return (
    <View style={{flex:1,backgroundColor:'white'}}>
      <View style={styles.mainView}>
        <View style={[styles.backButtonView, { flexDirection: 'row', alignItems: 'center' }]}>
          <Pressable
            hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}

            onPress={() => {
              navigation.goBack();
            }}
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
            })}>
            <ArrowIcon width={28} height={28} />
          </Pressable>
        </View>
             <CommonSyncIcon
            isConnected={isConnected}
            onPress={handleSyncPress}
            containerStyle={styles.SyncImg}
          />   
        <View style={styles.headerView(orientation)}>
          <Text style={styles.headerTextView(fontSize)}>
            {Strings.CREATE_WO}
          </Text>
        </View>
      </View>
      <View
        style={styles.borderLine}
      />

      <Pressable
        style={{alignItems: 'center', alignSelf: 'flex-start'}}
        onPress={() => {
          SubNavigation({
            to: 'CreateWorkOrderUi',
            params: {type: 'Add'},
            navigation: navigation,
          });
        }}>
        <View style={{paddingHorizontal: 10}}>
          <View
            style={{
              flexDirection: 'row',
              width: orientation === Strings.LANDSCAPE ? 'auto' : 'auto',
              paddingHorizontal: 10,
              borderColor: 'gray',
              borderWidth: 1,
              borderRadius: 8,
              justifyContent: 'center',
              alignItems: 'center',
            }}>
            <View
              style={{
                justifyContent: 'center',
                alignItems: 'center',
                flexDirection: 'row',
              }}>
              <Icon
                name={'add'}
                size={increaseIconSize(IconSizes.SMALL, iconSize)}
                color={Colors.black}
              />

              <View>
                <Text style={styles.wobtn(fontSize)}>
                  {Strings.CREATENEWWO}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </Pressable>

      <View style={styles.descView}>
        <Text style={styles.descTextView(fontSize)}>{Strings.DUPLICATEWODESC}</Text>
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingBottom: 20,
        }}
        showsVerticalScrollIndicator={true}
      >
  {loading ? (
    <WorkOrderSkeleton />
  ) : (
    data?.map((item, index) => (
      <Pressable
        key={item.id}
        style={styles.centeredView}
        onPress={() => DuplicateWo(item)}>
        <View style={styles.woViewcreate(orientation)}>
          <View>
            <CustomText
              txtStyle={styles.woNameText(fontSize)}
              text={`${item?.name || ''} #${item?.interface_number ? MathTruncHandler(item?.interface_number) : MathTruncHandler(item?.work_order_id)}`}
            />
          </View>

          <View style={styles.woCustNameandstatusView}>
            <View style={styles.wocustNameView}>
              <Text
                numberOfLines={1}
                style={styles.customerTextHeading(fontSize)}>
                Customer Name:
              </Text>
              <Text
                numberOfLines={1}
                style={styles.customerText(fontSize, orientation)}>
                {item?.customer_name}
              </Text>
            </View>
          </View>

          <View style={styles.woCustNameandstatusView}>
            <View style={styles.wocustNameView}>
              <Text style={styles.customerTextHeading(fontSize)}>
                Description:
                <Text
                  style={styles.customerText(fontSize)}
                  numberOfLines={2}>
                  {item?.description}
                </Text>
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    ))
  )}
</ScrollView>


      {duplicateModalStatus && (
        <DuplicateWoCreationModal
          handleDuplicateModal={handleDuplicateModal}
          duplicateModalStatus={duplicateModalStatus}
          cID={cID}
          navigation={navigation}
          route={route}
          customerId={custID}
          interfaceNo={interfaceNo}
          totalItem={selectedObj}
        />
      )}
       {DataSyncModalVisible &&<DataSyncModal
        ModalVisible={() => setDataSyncModalVisible(false)}
        handleModal={DataSyncModalVisible}
        navigation={navigation}
      />}
    </View>
  );
};

export default CreateWorkOrderScreen;

const styles = StyleSheet.create({
  backButtonView: {
    flex: 0.05,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  mainView: {
    height: 30,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: 5,
  },
  headerView: orientation => ({
    flex: 0.95,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),
  headerTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),

  innerView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
  wobtn: fontSize => ({
    marginLeft: 4,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
  }),
  descView: {paddingHorizontal: 10, marginTop: 4},
  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    color: Colors.black,
  }),
  woViewcreate: orientation => ({
    width: orientation === Strings.LANDSCAPE ? '98%' : '98%',
    paddingVertical: 5,
    marginTop: 3,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 10,
    paddingRight: 5,
  }),
  woNameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: 5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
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
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  customerText: (fontSize, orientation) => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.black,
    marginTop: 2,
    width: '60%',
    paddingHorizontal: 5,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  centeredView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  borderLine: {
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  },
    SyncImg: {
 paddingHorizontal: 5, width: 30
  }
});
