import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  Dimensions,
} from 'react-native';
import {
  FontsValues,
  FontsFamily,
  paddingValues,
  FlexProps,
  JustifyContentProps,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  IconNames,
  alignProps,
} from '../../utils/Values';
import {HandleModeChange} from '../../utils/OrientationChange';
import Icon from 'react-native-vector-icons/Ionicons';

import {CREATEEQUIPMENT,TOP_TABS_NAVIGATION, notesTagsTypes, Varaitions, WINDOWWIDTH} from '../../utils/constants';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';

import {SubNavigation} from '../../navigation/SubNavigation';
import db from '../../sqlDatabase/SqliteMainDb';
import {useFontSize} from '../FontSizeContext';
import {SafeAreaView} from 'react-native-safe-area-context';
import {EventRegister} from 'react-native-event-listeners';
import DetailHeaderModal from '../../screens/workorderdetails/modals/DetailHeaderModal';
import {useIsFocused} from '@react-navigation/native';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
const BackArrow = '../../assets/Images/backArroweimg.png';

const CustDynamicHeader = ({route, navigation, title}) => {
  const [customerTotalData, setcustomerTotalData] = React.useState([]);
  const [collapsableValue, setcollapsableValue] = React.useState(false);
  const [detailsHeaderModalVisable, setDetailsHeaderModalVisable] =
    React.useState(false);
  const [attachmentPicker, setAttachmentPicker] = React.useState(false);
  const isFocused = useIsFocused();
  const orientation = HandleModeChange();
  const {fontSize, iconSize} = useFontSize();
  const {saveFlagForTabRender} = useTabData();
  const handleIconPress = () => {
    SubNavigation({
      to: 'CustomerEditScreen',
      params: {custNo: route?.custItem},
      navigation: navigation,
    });
  };
  const refreshnewEquipment = () => {
    navigation.goBack();
  };
  const custData = () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM customer WHERE customer_id=?',
        [route?.custItem],
        async (_, results) => {
          if (results.rows.length > 0) {
            const customerAllData = [];
            for (let i = 0; i < results.rows.length; i++) {
              customerAllData.push(results.rows.item(i));
            }
            setcustomerTotalData(customerAllData);
          } else {
            /* empty */
          }
        },
        (_, _error) => {},
      );
    });
  };
  React.useEffect(() => {
    custData();
  }, []);

  React.useEffect(() => {
    setDetailsHeaderModalVisable(false);
  }, [isFocused]);

  const expandAllCustomersHandle = async () => {
    setcollapsableValue(!collapsableValue);
    EventRegister.emit('EXPANDED_ALL_CUSTOMERS', collapsableValue);
  };

  const getActionOnHeader = async () => {
    if (title === 'Library') {
      setDetailsHeaderModalVisable(false);
      setAttachmentPicker(!attachmentPicker);
    }
  };

  const handleNewStatusPush = _newStatus => {};

  return (
    <SafeAreaView>
      <View>
        <View style={styles.subView}>
          <View style={styles.backButtonView}>
            <TouchableOpacity
              onPress={() => {
                if(route?.from_screen === Strings.WORKORDERLIST || route?.params?.from_screen === Strings.WORKORDERLIST){
                  navigation.navigate('BottomtabsNavigation', {
                    screen: 'work order',
                    params: {},
                    navigation: navigation,
                  });
                }else if(route?.from_screen === Strings.FILEROOM || route?.params?.from_screen === Strings.FILEROOM){
                  navigation.navigate('BottomtabsNavigation', {
                    screen: Strings.MEDIACENTER,
                    params: {},
                    navigation: navigation,
                  });
                }
                else{
                  SubNavigation({
                    to: TOP_TABS_NAVIGATION,
                    screen: Strings.DETAILS,
                    params: {
                      sono: route?.wonum,
                      interfacenumber: route?.interfacenumber,
                      custNo: route?.custItem,
                      customerName: route?.custName,
                      customerDesc: route?.customerDesc,
                      jobStatus: route?.status,
                      woObject: route?.custItem,
                    },
                    navigation: navigation,
                  });
                  saveFlagForTabRender(true);
                }
              }}>
              <Image
                source={require(BackArrow)}
                style={styles.backbutton(iconSize)}
              />
            </TouchableOpacity>
          </View>
          <View style={styles.titileView}>
            {customerTotalData?.map(item => (
              <View
                style={{
                  flex: 1,
                  flexDirection: FlexProps.DIRECTIONROW,
                  justifyContent: 'space-between',
                }}>
                <View style={styles.custTitleView(orientation)}>
                  <TouchableOpacity onPress={() => expandAllCustomersHandle()}>
                    <View style={styles.nameView(orientation)}>
                      <Text numberOfLines={1} style={styles.title1(fontSize)}>
                        {item.name}
                      </Text>
                      <Text numberOfLines={1} style={styles.title2(fontSize)}>
                        {' '}
                        ({item.customer_id})
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
                <View style={styles.rightSideView(orientation)}>
                  {route?.status === 'COMPL' ? (
                    ''
                  ) : (
                    <View>
                      {title === Strings.TITLECUSTINFO ? (
                        <TouchableOpacity onPress={handleIconPress}>
                          <Icon
                            name={'pencil'}
                            size={increaseIconSize(IconSizes.SMALL, iconSize)}
                            color={Colors.shadow}
                            style={{height: 24, width: 24}}
                          />
                        </TouchableOpacity>
                      ) : title === 'Library' ? (
                            <TouchableOpacity onPress={() => getActionOnHeader()}>
                              <Image
                                source={require('../../assets/Images/Addimg.png')}
                                style={styles.customerPlusIcon}
                              />
                            </TouchableOpacity>
                      ) : title === Strings.TITLECUSTEQUIPMENTS ? (
                              <TouchableOpacity
                                onPress={() => {
                                  SubNavigation({
                                    to: CREATEEQUIPMENT,
                                    navigation: navigation,
                                    params: {
                                      equipment_id: 0,
                                      sono: 0,
                                      jobStatus: route?.status,
                                      custNo: route?.custItem,
                                      customerName: route?.custName,
                                      interfacenumber:
                                        route?.interfacenumber,
                                      customerDesc: route?.customerDesc,
                                      work_order_workflow_id:
                                        0,
                                      workorder_step_id: 0,
                                      type: 'Add',
                                      refreshnewEquipment: refreshnewEquipment,
                                      pageName: 'Customer',
                                    },
                                  });
                                }}>
                                <Image
                                  source={require('../../assets/Images/Addimg.png')}
                                  style={styles.customerPlusIcon}
                                />
                              </TouchableOpacity>
                      ) : (
                        ''
                      )}
                    </View>
                  )}
                </View>
              </View>
            ))}
          </View>
        </View>
        <View style={styles.borderLine(orientation)} />
        <DetailHeaderModal
          handleWorkFlowHeaderModal={() => setDetailsHeaderModalVisable(false)}
          handleWorkflowHeaderCloseModal={detailsHeaderModalVisable}
          navigation={navigation}
          route={route}
          isFocused={isFocused}
          isSearch={Strings.GLOBALSEARCH}
          handleNewStatusPush={handleNewStatusPush}
          title={title}
          reference_id={route?.custItem}
          reference_type={notesTagsTypes.customer}
          wonum={route?.wonum}
          attachmentPicker={attachmentPicker}
        />
      </View>
    </SafeAreaView>
  );
};
export default CustDynamicHeader;

const styles = StyleSheet.create({
  custTitleView: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '90%' : '77.5%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  }),
  line: {
    borderBottomWidth: 2,
    width: WINDOWWIDTH,
  },
  nameView: orientation => ({
    flexDirection: 'row',
    marginLeft: orientation === Varaitions.LANDSCAPE ? '0%' : '10%',
    justifyContent: 'center',
    alignItems: 'center',
  }),
  flexDir: {flexDirection: FlexProps.DIRECTIONROW},
  bottomView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingHorizontal: paddingValues.PADDING_10,
    marginTop: 2,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  image: {
    marginTop: 2,
    marginRight: 3,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  title2: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    justifyContent: JustifyContentProps.CONTENTCENTER,
    marginTop: 5,
    marginLeft: 3,
  }),
  title1: fontSize => ({
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    letterSpacing: 0.4,
  }),
  subView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    width: '100%',
    height: 30,
    alignItems: alignProps.ITEMSCENTER,
  },
  borderLine: orientation => ({
    width:
      orientation === Varaitions.LANDSCAPE
        ? Dimensions.get(Varaitions.WINDOW).width
        : WINDOWWIDTH,
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  }),
  mainView: {marginTop: 20},
  pencilIconView: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  backbutton: iconSize => ({
    width: increaseIconSize(IconSizes.MEDIUM, iconSize),
    height: increaseIconSize(IconSizes.MEDIUM, iconSize),
  }),
  titileView: {
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  backButtonView: {
    height: 30,
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 7,
  },
  rightSideView: orientation => ({
    height: 30,
    width: orientation === Varaitions.LANDSCAPE ? '12%' : '10%',
    alignSelf: alignProps.SELFCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  }),
  pencilIcon: _orientation => ({
    height: 40,
    width: 40,
  }),
  customerPlusIcon: {
    width: 15,
    height: 19,
    padding: 9,
    // marginBottom: 7,
    resizeMode: 'contain',
  },
});
