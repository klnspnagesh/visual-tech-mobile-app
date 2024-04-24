//customer workorders
import React, {useState} from 'react';
import {
  View,
  SafeAreaView,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  LettersSpacing,
  SearchDimensions,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import Search from '../../workorder/search/Search';
import Workorderstyles from '../../workorder/workorder/WorkorderStyles';
import moment from 'moment';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  WINDOWHEIGHT,
  WINDOWWIDTH,
} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import CustomText from '../../../components/atoms/CustomText';
import {SubNavigation} from '../../../navigation/SubNavigation';
import Loader from '../../../utils/Loader';

const CustSettings = ({route, navigation, data}) => {
  const {fontSize} = useFontSize();
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = useState('');
  const [customerWorkOrders, setcustomerWorkOrders] = React.useState([]);

  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.id?.toString().toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) ||
            item?.tags?.some(tag =>
              tag.name?.toLowerCase().includes(lowercaseText),
            ),
        )
      : woListforFilter;
    setcustomerWorkOrders(searchResults);
    setSearch(text);
  };

  const getCustomerWoInfo = React.useCallback(() => {
    setLoading(true);
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM work_order WHERE customer_id=?',
        [route.params.custItem.Customer.id],
        (_, results) => {
          if (results.rows.length > 0) {
            let custWoData = [];
            for (let i = 0; i < results.rows.length; i++) {
              custWoData.push(results.rows.item(i));
            }

            setcustomerWorkOrders(custWoData);
            setLoading(false);
          } else {
          }
        },
        (_, error) => {
          setLoading(false);
        },
      );
    });
  }, [route?.params?.custItem?.Customer?.id]);

  React.useEffect(() => {
    getCustomerWoInfo();
  }, [getCustomerWoInfo]);

  return (
    <SafeAreaView style={Workorderstyles.mainView}>
      <Search
        onChangeText={text => searchFilterFunction(text)}
        placeholder={'Search'}
        value={search}
        width={SearchDimensions.WIDTH}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.searchbgColor}
        inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
        borderBottomWidth={2}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
      />
      <ScrollView style={{height: '86%'}}>
        <View>
          {!loading ? (
            <View>
              {/* <Text>testing</Text> */}
              {customerWorkOrders?.map((item, index) => (
                <TouchableOpacity
                  key={item.id}
                  style={[styles.centeredView]}
                  onPress={() => {
                    SubNavigation({
                      to: TOP_TABS_NAVIGATION,
                      screen: Strings.DETAILS,
                      params: {
                        sono: route?.params?.custItem?.id,
                        interfacenumber:
                          route?.params?.custItem?.interfacenumber,
                        custNo: route?.params?.custItem?.Customer?.id,
                        customerName: route?.params?.custItem?.Customer?.name,
                        customerDesc: route?.params?.custItem?.description,

                        jobStatus: route?.params?.custItem?.status,
                        // cookies: params?.cookies,
                        attachment: route?.params?.custItem?.attachments,
                        woObject: route?.params?.custItem,
                      },
                      navigation: navigation,
                    });
                  }}
                  // onPress={() => {
                  //   SubNavigation({
                  //     to: TOP_TABS_NAVIGATION,
                  //     screen: Strings.DETAILS,
                  //     params: {
                  //       sono: route?.params?.custItem?.id,
                  //       interfacenumber:
                  //         route?.params?.custItem?.interfacenumber,
                  //       custNo: route?.params?.custItem?.Customer?.id,
                  //       customerName:
                  //         route?.params?.custItem?.Customer?.name,
                  //       customerDesc: route?.params?.custItem?.description,
                  //       jobStatus: route?.params?.custItem?.status,
                  //       cookies: route?.params?.cookies,
                  //       attachment: route?.params?.custItem?.attachments,
                  //       woObject: item,
                  //     },
                  //     navigation: navigation,
                  //   });
                  // }}
                >
                  <View style={styles.bordertextView}>
                    <View style={styles.nameanddate}>
                      <View>
                        <CustomText
                          txtStyle={styles.woNameText(fontSize)}
                          text={Strings.WORKORDERNAME + item?.interface_number}
                        />
                      </View>

                      <View>
                        <Text style={styles.dateView(fontSize)}>
                          {moment(item.created_date).format(
                            'h:mm A [on] MM/DD/YY',
                          )}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.woCustNameandstatusView}>
                      <View style={styles.wocustNameView}>
                        <Text style={styles.customerTextHeading(fontSize)}>
                          Note :
                          <Text style={styles.customerText(fontSize)}>
                            {item?.description}
                          </Text>
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ) : (
            <View>
              {/* <Loader /> */}
              <WorkOrderSkeleton />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

export default CustSettings;

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
  },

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
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  customerText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    width: 170,
    // marginLeft: 5,
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPRO,
  }),
  centeredView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  bordertextView: {
    height: 'auto',
    width: (WINDOWWIDTH * 96) / 100,
    borderWidth: 0.5,
    borderColor: 'gray',
    marginTop: 10,
    borderRadius: 2,
    padding: 8,
  },
  nameanddate: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginRight: 5,
  },
  dateView: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    marginTop: 2,
  }),
});
