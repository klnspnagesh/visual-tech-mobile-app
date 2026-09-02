import {View, Text, StyleSheet, FlatList, ActivityIndicator} from 'react-native';
import React, {useState, useEffect, memo} from 'react';
import {FontsFamily, FontsValues, alignProps, JustifyContentProps} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {local_db_test_ids} from '../../utils/AutomationTestId';
import {getRecentLogs} from '../../services/RecentLogsServices';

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
        <Text>No Data</Text>
      </View>
    );
  }

  return (
    <FlatList
      contentContainerStyle={styles.listContent}
      data={recentLogsData}
      keyExtractor={(item, index) => getLogItemId(item, index).toString()}
      renderItem={({item, index}) => <RecentLogItem item={item} index={index} />}
    />
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 5,
    alignItems: 'flex-start',
  },
  labelText: {
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.darkGray,
  },
  valueText: {
    flexShrink: 1,
    flex: 1,
    fontSize: FontsValues.SEMIMEDIUM,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: '#000',
  },
  containerView: {
    borderWidth: 1,
    borderColor: '#e7dcdc',
    borderRadius: 8,
    marginTop: 10,
    backgroundColor: '#fff',
    elevation: 1,
    padding: 8,
  },
  listContent: {
    padding: 10,
  },
  noData: {
    flex: 1,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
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
