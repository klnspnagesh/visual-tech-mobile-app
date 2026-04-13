import React, {useState} from 'react';
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  Pressable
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
  WINDOWWIDTH,
} from '../../../utils/constants';
import db from '../../../sqlDatabase/SqliteMainDb';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import WorkOrderSkeleton from '../../../components/organisms/WorkOrderSkeleton';
import CustomText from '../../../components/atoms/CustomText';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {HandleModeChange} from '../../../utils/OrientationChange';
import {useWebSocket} from '../../WebSocket/WebSocketContext';
import {useTabData} from '../../../navigation/CreateTopTabContext/TabDataContext';
import {MathTruncHandler, MathTruncStringHandler} from '../../../components/MathTruncHandler';
import { useLoginDetailsStore } from '../../../store/globalStore';

const CustSettings = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const [woListforFilter, setWoListforFilter] = useState([]);
  const [loading, setLoading] = React.useState(false);
  const [search, setSearch] = useState('');
  const [customerWorkOrders, setcustomerWorkOrders] = React.useState([]);
  let orientation = HandleModeChange();
  const {getFlagForSocketRender, resetFlagForSocketRender} = useWebSocket();
  const {saveFlagForTabRender} = useTabData();
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
  const searchFilterFunction = text => {
    const lowercaseText = text.toLowerCase();
    // Perform the search based on name, work_order_id, and description
    const searchResults = text
      ? [...woListforFilter].filter(
          item =>
            item?.work_order_id
              ?.toString()
              .toLowerCase()
              .includes(lowercaseText) || // Search by work_order_id
            item?.interface_number?.toLowerCase().includes(lowercaseText) ||
            item?.description?.toLowerCase().includes(lowercaseText) || // Search by description
            item?.name?.toLowerCase().includes(lowercaseText), // Search by name
        )
      : woListforFilter; // Reset to original list if search is empty

    setcustomerWorkOrders(searchResults); // Update filtered results
    setSearch(text); // Update search text
  };

  React.useEffect(() => {
    const {fetchFlag, workOrderData} = getFlagForSocketRender();
    setSocketUpdate(fetchFlag, workOrderData);
  }, [getFlagForSocketRender]);

  const setSocketUpdate = React.useCallback(
    async (fetchFlag, workOrderData) => {
      if (Array.isArray(workOrderData) && workOrderData?.length > 0) {
        const [firstEntry] = workOrderData;

        if (
          firstEntry?.operation === 'INSERT' &&
          firstEntry?.tableName === 'work_order'
        ) {
          setcustomerWorkOrders(previous => [
            ...previous, // Keep all the existing objects
            firstEntry?.objects[0], // Add the new object
          ]);
        } else if (
          firstEntry?.operation === 'UPDATE' &&
          firstEntry?.tableName === 'work_order'
        ) {
          setcustomerWorkOrders(previous =>
            previous.map(
              workOrder =>
                MathTruncHandler(workOrder?.work_order_id)?.toString() ===
                MathTruncHandler(firstEntry?.work_order_id)?.toString()
                  ? {...workOrder, ...firstEntry?.objects[0]} // Update the matching object
                  : workOrder, // Keep other objects unchanged
            ),
          );
        }
      }
    },
    [customerWorkOrders],
  );

  const getCustomerWoInfo = React.useCallback(() => {
    setLoading(true);

    db.transaction(tx => {
      tx.executeSql(
        `
      SELECT
        wo.*,
        a.assignment_id,
        a.technician_code
      FROM work_order wo
      LEFT JOIN assignment a
        ON a.work_order_id = wo.work_order_id
      WHERE wo.customer_id = ?
      AND a.technician_code = ?
      `,
        [route?.params?.custItem, Tech_Id],
        (_, results) => {
          let custWoData = [];

          for (let i = 0; i < results.rows.length; i++) {
            custWoData.push(results.rows.item(i));
          }

          setcustomerWorkOrders(custWoData);
          setWoListforFilter(custWoData);
          setLoading(false);
        },
        () => {
          setLoading(false);
        }
      );
    });
  }, [route?.params?.custItem]);

  React.useEffect(() => {
    getCustomerWoInfo();
  }, [getCustomerWoInfo]);

  return (
    <View style={Workorderstyles.mainView}>
      {woListforFilter?.length > 0 && (
        <View style={{marginTop:8}}>
        <Search
          onChangeText={text => searchFilterFunction(text)}
          placeholder={'Search'}
          value={search}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT}
          borderWidth={1}
          elevation={5}
          borderColor={Colors.gray4}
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
      <ScrollView style={{flex: 1, marginTop: 2}}>
        <View>
          <View>
            {loading ? (
              <WorkOrderSkeleton />
            ) : customerWorkOrders.length === 0 ? (
              <Text style={styles.noResultsText(fontSize)}>
                No results found
              </Text>
            ) : (
              customerWorkOrders?.map((item, index) => (
                <Pressable
                  key={item.id}
                  style={[styles.centeredView]}
                  disabled={true}
                  onPress={() => {
                    saveFlagForTabRender(true);
                    SubNavigation({
                      to: TOP_TABS_NAVIGATION,
                      screen: Strings.DETAILS,
                      params: {
                        sono: item?.work_order_id,
                        interfacenumber: item.interface_number,
                        custNo: item.customer_id,
                        customerName: route?.params?.custName,
                        customerDesc: item.description,
                        screen: Strings.CUSTOMER,
                        from_screen: route?.params?.from_screen,
                        route: route?.params,
                        woName: route?.params?.woName || '',
                        assignmentId: MathTruncHandler(item.assignment_id),
                      },
                      navigation: navigation,
                    });
                  }}>
                  <View style={styles.bordertextView(orientation)}>
                    <View style={styles.nameanddate}>
                      <View>
                        <CustomText
                          // numberOfLines={1}
                          txtStyle={styles.woNameText(fontSize, orientation)}
                          text={
                            item.name + ' #' + (item?.interface_number ? item.interface_number : item?.work_order_id)
                          }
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
                </Pressable>
              ))
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default CustSettings;

const styles = StyleSheet.create({
  mainView: {
    flexDirection: FlexProps.DIRECTIONROW,
    paddingVertical: 4,
  },
  woNameText: (fontSize, orientation) => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    color: Colors.black2,
    letterSpacing: LettersSpacing.NORMAL,
    marginLeft: 5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    width:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWWIDTH * 80) / 100
        : (WINDOWWIDTH * 50) / 100,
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
    letterSpacing: LettersSpacing.NORMAL,
    fontFamily: FontsFamily.SOFIAPRO,
  }),
  centeredView: {
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    width: '100%',
  },
  bordertextView: orientation => ({
    height: 'auto',
    width: orientation === Varaitions.LANDSCAPE ? '98%' : '98%',
    borderWidth: 0.5,
    borderColor: 'gray',
    marginTop: 10,
    borderRadius: 4,
    padding: 5,
  }),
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
  noResultsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    textAlign: 'center',
    marginTop: 20,
    color: Colors.black,
  }),
});
