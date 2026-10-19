import React, {useState, useEffect, useCallback,useRef} from 'react';
import {View, Text, StyleSheet, FlatList, ActivityIndicator,Pressable, useWindowDimensions} from 'react-native';
import {TransactionTable_Values, dropdownOptions} from '../../utils/constants';
import db from '../../sqlDatabase/SqliteMainDb';
import TransactionList from './TransactionList';
import THeader from './THeader';
import DynamicAccordion from './DynamicAccordion';
import RecentLogsList from './RecentLogsList';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import SortModal from './SortModal';
import {theme} from '../../theme';
import { alignProps, FlexProps, JustifyContentProps, SearchDimensions } from '../../utils/Values';
import EmptyListView from '../../components/molecules/EmptyListView';
import SortIcon from '../../assets/Images/sortUp.svg';
import { local_db_test_ids } from '../../utils/AutomationTestId';
import Search from '../../screens/workorder/search/Search';
 
const DbTransaction = ({navigation}) => {
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const [transactionData, setTransactionData] = useState([]);
  const [selectedOption, setSelectedOption] = useState(dropdownOptions[1]);
  const [allTablesData, setAllTablesData] = useState({});
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [sortOrder, setSortOrder] = useState('asc');
  const [tableSortOrder, setTableSortOrder] = useState('asc');
    const [reqTypeSortOrder, setreqTypeSortOrder] = useState('asc');
  const [searchQuery, setSearchQuery] = useState('');

  const buttonRef = useRef(null);

  useEffect(() => {
    if (!buttonRef.current || !modalVisible) return;
    buttonRef.current.measureInWindow(() => {});
  }, [screenWidth, screenHeight, modalVisible]);
 
 
  const fetchTableData = useCallback((query, key, processRow) => {
    return new Promise(resolve => {
      db.transaction(tx => {
        tx.executeSql(
          query,
          [],
          async (_tx, res) => {
            const items = [];
            for (let i = 0; i < res.rows.length; ++i) {
              const item = res.rows.item(i);
              items.push(processRow ? await processRow(item) : item);
            }
            setAllTablesData(prev => ({...prev, [key]: items}));
            resolve();
          },
          () => {
            setAllTablesData(prev => ({...prev, [key]: []}));
            resolve();
            return false;
          },
        );
      });
    });
  }, []);

  const getOfflineData = useCallback(async () => {
      setLoading(true); 
    const queries = [
      ['SELECT_Transactions', 'Transactions'],
      ['SELECT_Work_order', 'Work_orders'],
      ['SELECT_Tag', 'Tags'],
      ['SELECT_Assignment', 'Assignment'],
      ['SELECT_Notes', 'Notes'],
      ['SELECT_Customer', 'Customers'],
      ['SELECT_Equipment', 'Equipments'],
      ['SELECT_AI_ALIAS', 'AI_Alias'],
      ['SELECT_Technician', 'Technicians'],
      ['SELECT_Work_order_workflow', 'Workorder_workflow'],
      ['SELECT_Work_order_step', 'work_order_step'],
      ['SELECT_Work_Flows', 'work_Flows'],
      ['SELECT_Workflow_step_choice', 'workflow_step_choice'],
      ['SELECT_Sponsor', 'sponsor'],
      ['SELECT_Workflow_step', 'workflow_step'],
      ['SELECT_Contact', 'Contact'],
      ['SELECT_Work_order_equipment', 'Work_order_equipment'],
      ['SELECT_UUID', 'UUID'],
      ['SELECT_MASTER_FORM', 'master_form'],
      ['SELECT_WORK_ORDER_TYPE', 'work_order_type'],
      ['SELECT_STATUS', 'status'],
      ['SELECT_CALLTYPE', 'calltype'],
      ['SELECT_MANUFACTURER', 'manufacturer'],
      ['SELECT_EQUIPMENT_TYPE', 'equipment_type'],
      ['SELECT_DIVISION', 'division'],
      ['SELECT_MASTERFIELD', 'master_field'],
      ['SELECT_BROWSE', 'browse'],
      ['SELECT_REASON', 'reason'],
      ['SELECT_RECENTVIEW', 'recent_view'],
      ['SELECT_SPONSORMAINTENANCE', 'sponsor_maintenance'],
      ['SELECT_USER', 'user'],

    ];

    await Promise.all(
      queries.map(([queryKey, stateKey]) =>
        fetchTableData(TransactionTable_Values[queryKey], stateKey),
      ),
    );

    await fetchTableData(
      TransactionTable_Values.SELECT_Attachment,
      'Attachments',
      item => ({
        ...item,
        thumbnail: item.thumbnail_url || item.original_path_url || item.path_url,
      }),
    );

    // Fetch transaction data separately for display
    fetchTableData(
      TransactionTable_Values.SELECT_Transactions,
      'Transactions',
    ).then(() => {
      db.transaction(tx => {
        tx.executeSql(
          TransactionTable_Values.SELECT_Transactions,
          [],
          (_tx, res) => {
            const temp = [];
            for (let i = 0; i < res.rows.length; ++i) {
              temp.push(res.rows.item(i));
            }
            temp.sort((a, b) => Number(b.transaction_id) - Number(a.transaction_id));
            setTransactionData(temp);
              setLoading(false);
          },
          () => {
            setLoading(false);
            return false;
          },
        );
      });
    });
  }, [fetchTableData]);

  useEffect(() => {
    getOfflineData();
  }, [getOfflineData]);
 
const handleSort = (key) => {
  const sortedData = [...transactionData];
  if (key === 'transaction_id') {
    const newOrder = sortOrder === 'asc' ? 'desc' : 'asc';
    sortedData.sort((a, b) =>
      newOrder === 'asc'
        ? Number(a.transaction_id) - Number(b.transaction_id)
        : Number(b.transaction_id) - Number(a.transaction_id)
    );
    setSortOrder(newOrder);
  } else if (key === 'table_name') {
    const newOrder = tableSortOrder === 'asc' ? 'desc' : 'asc';
    sortedData.sort((a, b) =>
      newOrder === 'asc'
        ? a.table_name.localeCompare(b.table_name)
        : b.table_name.localeCompare(a.table_name)
    );
    setTableSortOrder(newOrder);
  }
  else if (key === 'request_type') {
    const newOrder = reqTypeSortOrder === 'asc' ? 'desc' : 'asc';
    sortedData.sort((a, b) =>
      newOrder === 'asc'
        ? a.transaction_type.localeCompare(b.transaction_type)
        : b.transaction_type.localeCompare(a.transaction_type)
    );
    setreqTypeSortOrder(newOrder);
  }
  setTransactionData(sortedData);
  setModalVisible(false); // close modal
};

const filteredTransactionData = transactionData.filter(item => {
  if (!searchQuery) return true;
  const query = searchQuery.toLowerCase();
  const searchableValues = [
    item?.server_id,
    item?.client_id,
    item?.table_name,
    item?.transaction_type,
    item?.request_uri,
  ];
  return searchableValues.some(
    value => value !== null && value !== undefined && String(value).toLowerCase().includes(query),
  );
});

  return (
     <View style={styles.container}>
      <THeader
        navigation={navigation}
        handleDropdownChange={setSelectedOption}
        selectedOption={selectedOption}
      />
      {selectedOption.key === dropdownOptions[1].key && transactionData?.length > 0 && (
        <View style={styles.searchSortRow}>
          <View style={styles.searchFlex}>
            <Search
              automationTestId={local_db_test_ids.db_transaction_search}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder={Strings.SEARCH}
              borderWidth={1}
              borderColor={Colors.gray4}
              elevation={5}
              width={'100%'}
              height={SearchDimensions.HEIGHT}
              backgroundColor={Colors.white}
              borderBottomWidth={4}
              borderBottomColor={Colors.shadowColor}
              isIconVisible={true}
              inputStyle={styles.searchInputText}
            />
          </View>
          <Pressable
            ref={buttonRef}
            testID={local_db_test_ids.db_transaction_sort_button}
            accessible={true}
            accessibilityLabel={local_db_test_ids.db_transaction_sort_button}
            activeOpacity={0.7}
            onPress={() => setModalVisible(true)}
            style={styles.sortBtn}>
            <Text style={styles.sortText}>Sort</Text>
            <SortIcon
              width={theme.iconSize.sm}
              height={theme.iconSize.sm}
              style={{ marginLeft: 5 }}
            />
          </Pressable>
        </View>
      )}

 
      <SortModal visible={modalVisible} onClose={() => setModalVisible(false)} buttonRef={buttonRef}>
        <Text style={styles.sortBy}>Sort By</Text>
       <View style={styles.bottomline} />
        <Pressable
          testID={local_db_test_ids.db_transaction_sort_by_id}
          accessible={true}
          accessibilityLabel={local_db_test_ids.db_transaction_sort_by_id}
          onPress={()=>handleSort('transaction_id')}>
          <Text style={styles.textStyle}>
            Transaction Id
          </Text>
        </Pressable>
        <Pressable
          testID={local_db_test_ids.db_transaction_sort_by_type}
          accessible={true}
          accessibilityLabel={local_db_test_ids.db_transaction_sort_by_type}
          onPress={() => handleSort('request_type')}>
        <Text style={styles.textStyle}>Transaction Type</Text>
        </Pressable>
       <Pressable
          testID={local_db_test_ids.db_transaction_sort_by_table}
          accessible={true}
          accessibilityLabel={local_db_test_ids.db_transaction_sort_by_table}
          onPress={() => handleSort('table_name')}>
    <Text style={styles.textStyle}>
      Table Name {tableSortOrder === 'asc' ? '(A-Z)' : '(Z-A)'}
    </Text>
  </Pressable>
      </SortModal>
      {selectedOption.key === dropdownOptions[2].key ? (
        <RecentLogsList />
      ) : loading ? (
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color={Colors.blue7} />
          <Text style={styles.loadingText}>Loading transactions...</Text>
        </View>
      ) : selectedOption.key === dropdownOptions[1].key ? (
        transactionData?.length > 0 ? (
          <FlatList
            contentContainerStyle={styles.listContent}
            data={filteredTransactionData}
            keyExtractor={(_, index) => index.toString()}
            renderItem={({item}) => <TransactionList item={item} />}
            ListEmptyComponent={<EmptyListView message={Strings.NO_DATA_FOUND_CAP} />}
          />
        ) : (
          <EmptyListView message={Strings.NO_DATA} />
        )
      ) : (
        <DynamicAccordion
          allTablesData={allTablesData}
          navigation={navigation}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  listContent: {
    paddingHorizontal: 10,
  },
   loaderContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems:  alignProps.ITEMSCENTER,
  },
  loadingText: {
    marginTop: 10,
    color: Colors.grayDark,
  },
    modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
     alignItems: 'flex-end',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    width: '80%',
    alignItems:alignProps.ITEMSCENTER,
  },
  sortBy: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.5,
    paddingHorizontal: 5,
    color:Colors.black
  },
  searchSortRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    padding: 10,
  },
  searchFlex: {
    flex: 1,
  },
  searchInputText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    height: SearchDimensions.HEIGHT,
  },
  // Floors, not a fixed box: "Sort" and its icon grow with the text and icon
  // sizes and spilled out of a fixed 90-wide button onto the search box.
  sortBtn: {
    minHeight: SearchDimensions.HEIGHT,
    minWidth: 90,
    paddingHorizontal: 10,
    marginLeft: 10,
    backgroundColor: '#f2f2f2',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 6,
    flexDirection:FlexProps.DIRECTIONROW
  },
  sortText: {
    textAlign: 'center',
    color: Colors.black,
    letterSpacing: 0.5,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium
  },
  bottomline: {
    width: '90%',
    borderBottomWidth: 1,
    borderBottomColor: 'gray',
  },
  textStyle: {
    marginTop: 2,
    fontSize: theme.fontSize.px17,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.5,
    padding: 5,
    color:Colors.black
  }
});

export default DbTransaction;
