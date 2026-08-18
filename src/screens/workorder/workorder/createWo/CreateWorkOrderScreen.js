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
  SearchDimensions,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../../utils/Values';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {workorderListAsync} from '../../../../services/AuthService';
import Strings from '../../../../utils/Strings';
import CustomText from '../../../../components/atoms/CustomText';
import {HandleModeChange} from '../../../../utils/OrientationChange';

import DuplicateWoCreationModal from './DuplicateWoCreationModal';
import Colors from '../../../../utils/Colors';
import {useFontSize} from '../../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../../components/organisms/WorkOrderSkeleton';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {getCustomerNamesBatch} from '../../../../utils/CustomerNameById';
import {fetchWoListBasedOnTech} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import ArrowIcon from '../../../../assets/Images/arrow.svg';
import CommonSyncIcon from './CommonSyncIcon';
import DataSyncModal from '../../../../components/organisms/DataSyncModal';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import { moderateScale, isTablet, scale } from '../../../../utils/Responsive';
import Search from '../../search/Search';
import { notesTagsTypes } from '../../../../utils/constants';
import { work_order_test_ids } from '../../../../utils/AutomationTestId';

const CreateWorkOrderScreen = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [data, setData] = useState([]);
  const [filteredWorkorders, setFileteredWorkorders] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [selectedObj, setselectedObj] = useState(null);
  const [cID, setCID] = useState(data?.work_order_id);
  const [custID, setCustID] = useState(data?.customer_id);
  const [interfaceNo, setinterfaceNo] = useState(data?.interface_number);
   const isConnected = useIsConnected();
  let orientation = HandleModeChange();
  const {handleDuplicateModal, duplicateModalStatus} = WorkOrderUseContext();
   const [DataSyncModalVisible, setDataSyncModalVisible] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const res = await fetchWoListBasedOnTech();
        if (res) {
          const customerMap = await getCustomerNamesBatch(res.map(item => item.customer_id));
          const updatedData = res.map(item => ({
            ...item,
            customer_name: customerMap[item.customer_id] ?? null,
          }));
          const filteredList = updatedData.filter(
            item => item?.reference_type !== notesTagsTypes.unapplied_time
          );
          setData(filteredList);
          setFileteredWorkorders(filteredList);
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
const closeSyncErrorModal = () => {
  setDataSyncModalVisible(false)
}

  const searchFilterFunction = (text) => {
    const lowercaseText = text?.toLowerCase();
    const matchedWorkorders = text
      ? [...data].filter(
        item =>
          item?.customer_name?.toLowerCase()?.includes(lowercaseText) ||
          item?.name?.toLowerCase()?.includes(lowercaseText) ||
          item?.interface_number?.toLowerCase()?.includes(lowercaseText) ||
          item?.description?.toLowerCase()?.includes(lowercaseText),
      )
      : data;
    setFileteredWorkorders(matchedWorkorders);
    setSearchText(text);
  }


  const getDisplayId = (item) => {
  const interfaceNo = Number(item?.interface_number);
  return interfaceNo > 0
    ? interfaceNo
    : item?.work_order_id;
};
  return (
    <View style={{flex:1,backgroundColor:'white'}}>
      <View style={styles.mainView}>
        <View style={styles.backButtonView}>
          <Pressable
            testID={work_order_test_ids.duplicate_wo_list_back}
            accessible={true}
            accessibilityLabel={work_order_test_ids.duplicate_wo_list_back}
            hitSlop={{
              top: scale(30),
              bottom: scale(30),
              left: scale(30),
              right: scale(30),
            }}
            onPress={() => {
              navigation.goBack();
            }}
            style={({ pressed }) => ({
              opacity: pressed ? 0.6 : 1,
            })}>
            <ArrowIcon width={28} height={28} />
          </Pressable>
        </View>
        {!isConnected && <CommonSyncIcon
          SyncErrorMsgModal={handleSyncPress}
        />}   
        <View style={styles.headerView}>
          <Text style={styles.headerTextView(fontSize)}>
            {Strings.CREATE_WO}
          </Text>
        </View>
      </View>
      <View
        style={styles.borderLine}
      />

      <Pressable
        testID={work_order_test_ids.duplicate_wo_list_create_new}
        accessible={true}
        accessibilityLabel={work_order_test_ids.duplicate_wo_list_create_new}
        style={{alignItems: 'center', alignSelf: 'flex-start'}}
        onPress={() => {
          SubNavigation({
            to: 'CreateWorkOrderUi',
            params: {type: 'Add'},
            navigation: navigation,
          });
        }}>
        <View style={{paddingHorizontal: scale(10)}}>
          <View style={styles.createBtnContainer}>
            <View style={styles.createBtnInner}>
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

      {data?.length > 3 && (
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

      <View style={styles.descView}>
        <Text style={styles.descTextView(fontSize)}>{Strings.DUPLICATEWODESC}</Text>
      </View>

      <ScrollView
        contentContainerStyle={{paddingBottom: scale(20)}}    showsVerticalScrollIndicator={true}>
  {loading ? (
    <WorkOrderSkeleton />
  ) : (
    filteredWorkorders?.map((item, index) => (
      <Pressable
        key={item.id}
        testID={work_order_test_ids.duplicate_wo_list_item(item.id)}
        accessible={true}
        accessibilityLabel={work_order_test_ids.duplicate_wo_list_item(item.id)}
        style={styles.centeredView}
        onPress={() => DuplicateWo(item)}>
        <View style={styles.woViewcreate(orientation)}>
          <View>
            <CustomText
              txtStyle={styles.woNameText(fontSize)}
            text={`${item?.name || ''} #${MathTruncHandler(getDisplayId(item))}`}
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

          <View style={styles.woCustNameandstatusView}><View style={styles.wocustNameView}>
              <Text style={styles.customerTextHeading(fontSize)}>
                Description: 
                <Text
                  style={styles.customerText(fontSize)}
                  numberOfLines={2}>
                  {' '}{item?.description}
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
        ModalVisible={closeSyncErrorModal}
        handleModal={DataSyncModalVisible}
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
    flexDirection: 'row',
  },
  mainView: {
    height: 30,
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: scale(5),              // was: 5
  },
  headerView: {
    flex: 0.95,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  headerTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  createBtnContainer: {
    flexDirection: 'row',
    paddingHorizontal: scale(10),             // was: 10
    borderColor: 'gray',
    borderWidth: 1,
    borderRadius: moderateScale(8),           // was: 8
    justifyContent: 'center',
    alignItems: 'center',
  },
  createBtnInner: {
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  wobtn: fontSize => ({
    marginLeft: scale(4),                     // was: 4
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
  }),
  descView: {
    paddingHorizontal: scale(10),             // was: 10
    marginTop: scale(4),                      // was: 4
  },
  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
    color: Colors.black,
  }),
  woViewcreate: orientation => ({
    width: '98%',        // tablet-aware width
    paddingVertical: scale(4),                // was: 5
    marginTop: scale(3),                      // was: 3
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: moderateScale(4),          // was: 10
    paddingRight: scale(5),                   // was: 5
  }),
  woNameText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: scale(5),                     // was: 5
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  woCustNameandstatusView: {
    paddingHorizontal: scale(5),              // was: 5
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  wocustNameView: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginLeft: scale(3),                     // was: 3
  },
  customerTextHeading: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  customerText: (fontSize, orientation) => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.black,
    marginTop: scale(2),                      // was: 2
    width: isTablet() ? '70%' : '60%',        // tablet gets more room
    paddingHorizontal: scale(5),              // was: 5
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  centeredView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  borderLine: {
    width: '100%',
    height: 2,                         // was: 2
    backgroundColor: Colors.blue7,
    marginVertical: scale(5),                 // was: 5
  },
  innerView: {
    flexDirection: FlexProps.DIRECTIONROW,
  },
});