import React, {useEffect, useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ScrollView,
  StyleSheet,
} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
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
const EMAIL_ICON = require('../../../../assets/Images/Backimg.png');
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {getUserFromStorageAsync} from '../../../../services/LocalStorage';
import {workorderListAsync} from '../../../../services/AuthService';
import Strings from '../../../../utils/Strings';
import CustomText from '../../../../components/atoms/CustomText';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../../utils/constants';
import DuplicateWoCreationModal from './DuplicateWoCreationModal';
import Colors from '../../../../utils/Colors';
import {useFontSize} from '../../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../../components/organisms/WorkOrderSkeleton';
import {getWODuplicateList} from '../../../../services/CreateWoService';
import {WorkOrderUseContext} from './CreateWorkOrderContext/WorkOrderContext';
import {getCustomerDataFromDb} from '../../../../utils/CustomerNameById';
import {fetchWoListBasedOnTech} from '../../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
const CreateWorkOrderScreen = ({route, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
  const [loading, setLoading] = React.useState(false);
  const [workOrderList, setWorkOrderList] = React.useState([]);
  const [data, setData] = useState([]);
  const [selectedObj, setselectedObj] = useState(null);
  const [cID, setCID] = useState(data?.work_order_id);
  const [custID, setCustID] = useState(data?.customer_id);
  const [interfaceNo, setinterfaceNo] = useState(data?.interface_number);

  let orientation = HandleModeChange();

  const {handleDuplicateModal, duplicateModalStatus} = WorkOrderUseContext();

  const getWorkOrdersList = React.useCallback(async () => {
    setLoading(true);
    try {
      const user = await getUserFromStorageAsync(Strings.EMPID);
      const res = await workorderListAsync(user);

      setWorkOrderList(res?.WorkOrderList);
    } catch (error) {
    } finally {
      setLoading(false); // Ensures loading stops only after data is processed
    }
  }, []);

  React.useEffect(() => {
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
              const customerNameFromDb = await getCustomerDataFromDb(
                item.customer_id,
              );

              return {...item, customer_name: customerNameFromDb.name};
            }),
          );

          setData(updatedData);
          setCID(updatedData?.work_order_id);
          setinterfaceNo(updatedData?.interface_number);
        }

        // setData(updatedData);

        // if (res) {
        //   setCID(res?.work_order_id);
        // }
      } catch (error) {
      } finally {
        setLoading(false); // Stops spinner only after the data is fetched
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

  return (
    <SafeAreaView>
      <View style={styles.mainView}>
        <View style={styles.backButtonView}>
          <TouchableOpacity
            onPress={() => {
              navigation.goBack();
            }}>
            <Image
              source={EMAIL_ICON}
              style={styles.emailIconStyle(iconSize)}
            />
          </TouchableOpacity>
        </View>

        <View style={styles.headerView(orientation)}>
          <Text style={styles.headerTextView(fontSize)}>
            {Strings.CREATE_WO}
          </Text>
        </View>
      </View>
      <View
        style={{
          width: '100%',
          height: 2,
          backgroundColor: Colors.blue7,
          marginVertical: 5,
        }}
      />

      <TouchableOpacity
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

              // width: '30%',
              width: orientation === Strings.LANDSCAPE ? 'auto' : 'auto',
              paddingHorizontal: 10,
              borderColor: 'gray',
              borderWidth: 1,
              borderRadius: 8,
              // justifyContent: 'center',
              // alignItems: 'center',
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
              />

              <View>
                <Text style={styles.wobtn(fontSize)}>
                  {Strings.CREATENEWWO}
                </Text>
              </View>
            </View>
          </View>
        </View>
      </TouchableOpacity>

      <View style={styles.descView}>
        <Text style={styles.descTextView(fontSize)}>{Strings.WODESC}</Text>
      </View>

      <ScrollView style={{height: '86%'}}>
        {loading ? (
          <View>
            {/* <Loader /> */}
            <WorkOrderSkeleton />
          </View>
        ) : (
          <View>
            {data?.map((item, index) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.centeredView]}
                onPress={() => DuplicateWo(item)}>
                <View style={styles.woViewcreate(orientation)}>
                  <View>
                    <View>
                      {/* <CustomText
                        txtStyle={styles.woNameText(fontSize)}
                        text={`${item?.name || ''} #${
                          item?.work_order_id || ''
                        }`}
                      /> */}

                      <CustomText
                        txtStyle={styles.woNameText(fontSize)}
                        text={`${item?.name || ''} #${
                          item?.interface_number || ''
                        }`}
                      />
                    </View>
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
                        {''}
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
              </TouchableOpacity>
            ))}
          </View>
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
    </SafeAreaView>
  );
};

export default CreateWorkOrderScreen;

const styles = StyleSheet.create({
  backButtonView: {
    width: (WINDOWWIDTH * 5) / 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emailIconStyle: iconSize => ({
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  mainView: {
    // flex: 1,
    width: WINDOWWIDTH,
    height: 30,
    flexDirection: FlexProps.DIRECTIONROW,
    // justifyContent: 'center',
    // alignItems: 'center',
    // paddingVertical: 4,
    paddingHorizontal: 10,
  },
  headerView: orientation => ({
    // flex: 1,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 90) / 100
        : (WINDOWWIDTH * 90) / 100,
    // marginTop: 1,
    // height: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: 'red',
  }),
  backbtn: {paddingHorizontal: 10},
  headerTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  borderView: {borderWidth: 0.7, borderColor: Colors.blue7, height: 2},
  createView: orientation => ({
    marginTop: 8,
    marginLeft: 10,
    // height: 'auto',
    // width: 'auto',
    // width: orientation === Varaitions.LANDSCAPE ? 'auto' : 'auto',
    borderWidth: 1,
    borderColor: Colors.black,
    // borderRadius: 10,
    // justifyContent: JustifyContentProps.CONTENTCENTER,
    // alignItems: alignProps.ITEMSCENTER,
    // backgroundColor: 'red',
  }),
  innerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    // width: 'auto',
    // backgroundColor: 'red',
  },
  wobtn: fontSize => ({
    marginLeft: 4,
    // marginTop: 1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    // backgroundColor: 'violet',
  }),
  descView: {paddingHorizontal: 10, marginTop: 4},
  descTextView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    letterSpacing: 0.2,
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

    // width: 170,
    // marginLeft: 5,
    // backgroundColor: 'red',
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  }),
  centeredView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  loaderView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: (WINDOWHEIGHT * 30) / 100,
  },
  lastItemMargin: {
    marginBottom: 100, // Adjust the margin bottom for the last item
  },
});
