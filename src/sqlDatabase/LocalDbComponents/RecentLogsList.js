import {View, Text, StyleSheet, FlatList, ActivityIndicator, Pressable} from 'react-native';
import React, {useState, useEffect} from 'react';
import {theme} from '../../theme';
import {FlexProps, alignProps, JustifyContentProps, SearchDimensions} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {local_db_test_ids} from '../../utils/AutomationTestId';
import {getRecentLogs} from '../../services/RecentLogsServices';
import Search from '../../screens/workorder/search/Search';
import Strings from '../../utils/Strings';
import SortIcon from '../../assets/Images/sortUp.svg';

const LogsTextData = ({labelName, labelValue}) => {
  return (
    <Text style={styles.labelText}>{labelName} : <Text style={styles.valueText}>{String(labelValue ?? '-')}</Text></Text>
  )
}

const getLogItemId = (item, index) => item?.id ?? item?.log_id ?? index;

function RecentLogItem({item, index}) {
  const itemId = getLogItemId(item, index);

  return (
    <View
      testID={local_db_test_ids.recent_logs_list_toggle(itemId)}
      accessible={true}
      accessibilityLabel={local_db_test_ids.recent_logs_list_toggle(itemId)}
      style={styles.containerView}>
        <LogsTextData labelName={"Log Id"} labelValue={itemId}/>
        <LogsTextData labelName={"Reference Id"} labelValue={item?.reference_id}/>
        <LogsTextData labelName={"Request Url"} labelValue={item?.request_url}/>
    </View>
  );
}

export default function RecentLogsList() {
  const [recentLogsData, setRecentLogsData] = useState([]);
  const [recentLogsLoading, setRecentLogsLoading] = useState(true);
  const [recentLogsError, setRecentLogsError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState('asc');

  const handleSort = () => {
    setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
  };

  useEffect(() => {
    setRecentLogsLoading(true);
    setRecentLogsError(null);
    getRecentLogs()
      .then(res => {
        const logs = Array.isArray(res) ? res : res?.data || res?.logs || [];
        setRecentLogsData(logs);
      })
      .catch(error => {
        console.warn('Failed to fetch recent logs:', error?.message);
        setRecentLogsError(error?.message || 'Failed to fetch recent logs');
        setRecentLogsData([]);
      })
      .finally(() => {
        setRecentLogsLoading(false);
      });
  }, []);

  if (recentLogsLoading) {
    return (
      <View style={styles.loaderContainer}>
        <ActivityIndicator size="large" color={Colors.blue7} />
        <Text style={styles.loadingText}>Loading recent logs...</Text>
      </View>
    );
  }

  if (recentLogsError) {
    return (
      <View style={styles.noData}>
        <Text>{recentLogsError}</Text>
      </View>
    );
  }

  if (!recentLogsData?.length) {
    return (
      <View style={styles.noData}>
        <Text style={styles.noDataText}>No Data</Text>
      </View>
    );
  }

  const filteredLogsData = recentLogsData.filter(item => {
    if (!searchQuery) return true;
    return Object.values(item ?? {}).some(value => {
      if (value === null || value === undefined) return false;
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      return stringValue.toLowerCase().includes(searchQuery.toLowerCase());
    });
  });

  const sortedLogsData = [...filteredLogsData].sort((a, b) => {
    const idA = getLogItemId(a);
    const idB = getLogItemId(b);
    const numA = Number(idA);
    const numB = Number(idB);
    const comparison =
      !isNaN(numA) && !isNaN(numB)
        ? numA - numB
        : String(idA).localeCompare(String(idB));
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return (
    <View style={styles.container}>
      <View style={styles.searchSortRow}>
        <View style={styles.searchFlex}>
          <Search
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
          testID={local_db_test_ids.recent_logs_list_sort_button}
          accessible={true}
          accessibilityLabel={local_db_test_ids.recent_logs_list_sort_button}
          onPress={handleSort}
          style={styles.sortBtn}>
          <Text style={styles.sortText}>Sort</Text>
          <SortIcon
            width={theme.iconSize.sm}
            height={theme.iconSize.sm}
            style={[{marginLeft: 5}, sortOrder === 'desc' ? styles.sortIconFlipped : null]}
          />
        </Pressable>
      </View>
      <FlatList
        contentContainerStyle={styles.listContent}
        data={sortedLogsData}
        keyExtractor={(item, index) => getLogItemId(item, index).toString()}
        renderItem={({item, index}) => <RecentLogItem item={item} index={index} />}
        ListEmptyComponent={
          <View style={styles.noData}>
            <Text style={styles.noDataText}>No Data found</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  searchSortRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: 6,
    paddingHorizontal: 10,
  },
  searchFlex: {
    flex: 1,
  },
  searchInputText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    height: SearchDimensions.HEIGHT,
  },
  sortBtn: {
    height: SearchDimensions.HEIGHT,
    width: 90,
    marginLeft: 10,
    backgroundColor: '#f2f2f2',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 6,
    flexDirection: FlexProps.DIRECTIONROW,
  },
  sortText: {
    textAlign: 'center',
    color: Colors.black,
    letterSpacing: 0.5,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
  },
  sortIconFlipped: {
    transform: [{rotate: '180deg'}],
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
    alignItems: 'flex-start',
  },
  labelText: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.darkGray,
  },
  valueText: {
    flexShrink: 1,
    flex: 1,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: '#000',
  },
  containerView: {
    borderWidth: 1,
    borderColor: '#e7dcdc',
    borderRadius: 8,
    paddingVertical: 10,
    // paddingHorizontal: 12,
    marginBottom: 10,
    // marginTop: 10,
    backgroundColor: '#fff',
    elevation: 1,
    padding: 8,
  },
  listContent: {
    padding: 10,
    flexGrow: 1,
  },
  noData: {
    flex: 1,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  noDataText: {
    fontSize: theme.fontSize.base,
    color: Colors.INGRAY,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  loadingText: {
    marginTop: 10,
    color: Colors.grayDark,
  },
});
