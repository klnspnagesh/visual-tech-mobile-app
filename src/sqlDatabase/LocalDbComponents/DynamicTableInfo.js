import React, {useState, useEffect, useMemo} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import ShareIcon from '../../assets/Images/share.svg';
import {theme} from '../../theme';
import {SearchDimensions} from '../../utils/Values';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {useNavigation} from '@react-navigation/native';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import Search from '../../screens/workorder/search/Search';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import { local_db_test_ids } from '../../utils/AutomationTestId';
import EmptyListView from '../../components/molecules/EmptyListView';
import { findLocalDbTable, fetchLocalTableRows } from './LocalDbTables';

// A search matching more rows than this filters the list without expanding them all.
const AUTO_EXPAND_LIMIT = 20;
// Longer values (parts `data`, workflow_folder_data) are cut in the expanded row; Share has the full row.
const LONG_VALUE_LIMIT = 1000;

const DynamicTableInfo = ({ route }) => {
  const navigation = useNavigation();

  const tableInfo = route?.params?.info;

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedItems, setExpandedItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    let cancelled = false;
    const table = findLocalDbTable(tableInfo?.id);
    if (!table) {
      setLoading(false);
      return undefined;
    }
    fetchLocalTableRows(table).then(result => {
      if (cancelled) return;
      setRows(result);
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [tableInfo?.id]);

  const totalObj = useMemo(() => ({ title: tableInfo?.title, content: rows }), [tableInfo?.title, rows]);

  const toggleExpand = index => {
    setExpandedItems(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index],
    );
  };

  const renderItemText = (item) => {
    const title = totalObj?.title;

    const mapping = {
      assignment: `Assignment Id : ${MathTruncHandler(item?.assignment_id) || MathTruncHandler(item?.work_order_id)}`,
      Attachment: `Attachment Id : ${MathTruncHandler(item?.id)}`,
      browse: `Browse Id : ${MathTruncHandler(item?.browse_id)}`,
      'call Type': ` Call Type : ${item?.call_type_code} (${MathTruncHandler(item?.call_type_id)})`,
      Contact: item?.name,
      Customer: `${item?.name} (${MathTruncHandler(item?.customer_id)})`,
      'WorkOrder Equipment': `equipment_id : ${MathTruncHandler(item?.equipment_id)}`,
      Equipment: `Equipment Id : ${MathTruncHandler(item?.equipment_id)}`,
      'Work Order': item?.name,
      Tags: item?.tag_data,
      Technician: item?.name,
      Note: `note_id : ${MathTruncHandler(item?.note_id)}`,
      Sponsor: item?.name,
      UUID: item?.uuid_id,
      'Work Order Workflow': item?.label_workflow,
      'Workflow Step Table': item?.step_name,
      'Workflow Step Choice': `workflow_step_id : ${MathTruncHandler(item?.workflow_step_id)}`,
      Workflow: item?.workflow_name,
      manufacturer: `${item?.manufacturer_code} (${MathTruncHandler(item?.manufacturer_id)})`,
      'Equipment Type': `${item?.equipment_code} (${MathTruncHandler(item?.equipment_type_id)})`,
      'Work Order Type': item?.work_order_type_code,
      'Work Order Step': `Workorder WorkflowStepId : ${MathTruncHandler(item?.work_order_workflow_step_id)}`,
      Division: ` ${item?.division_name}  (${MathTruncHandler(item?.division_id)})`,
      master_Form: ` ${item?.name} (${MathTruncHandler(item?.master_form_id)})`,
      reason: ` Reason Id :${MathTruncHandler(item?.reason_id)} (${item?.request_code})`,
      master_Field: `${item?.field_name} (${MathTruncHandler(item?.master_field_id)})`,
      status: `${item?.status} (${MathTruncHandler(item?.status_id)})`,
      user: `${item?.user_name} (${MathTruncHandler(item?.user_id)})`,
        'Recent View': `Recent View Id : (${MathTruncHandler(item?.recent_view_id)})`,
      'AI Alias': `${item?.field_key} - ${item?.alias_count} aliases`,
      Estimate: `${item?.name ?? '-'} (${MathTruncHandler(item?.estimate_id) ?? '-'})`,
      'Estimate Equipment': `Estimate Id : ${MathTruncHandler(item?.work_order_id) ?? '-'} - equipment_id : ${MathTruncHandler(item?.equipment_id) ?? '-'}`,
      'Estimate Workflow': `Estimate Workflow Id : ${MathTruncHandler(item?.work_order_workflow_id) ?? '-'}`,
      'Estimate Workflow Step': `Estimate WorkflowStepId : ${MathTruncHandler(item?.work_order_workflow_step_id) ?? '-'}`,
      Proposal: `${item?.name || item?.proposal_name || '-'} (${MathTruncHandler(item?.proposal_id) ?? '-'})`,
      'Activity Line': `${item?.technician_code ?? '-'} - ${item?.status ?? '-'} (WO ${MathTruncHandler(item?.work_order_id) ?? '-'})`,
      Timesheet: `Timesheet Id : ${MathTruncHandler(item?.work_order_timesheet_id) ?? '-'}`,
      'Attachment Link': `Attachment Link Id : ${MathTruncHandler(item?.attachment_link_id) ?? '-'}`,
      'Link Relation': `${item?.link_type ?? '-'} (${MathTruncHandler(item?.link_relation_id) ?? '-'})`,
      'Workflow Folder': `Sponsor Id : ${MathTruncHandler(item?.sponsor_id) ?? '-'}`,
      'Tag Maintenance': `${item?.tag_data ?? '-'} (${item?.color ?? '-'})`,
      Parts: `${item?.part_number ?? '-'} (${item?.whs_code ?? '-'})`,
    };
    const textValue = mapping[title];
    if (!textValue) return null;

    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={styles.itemName}>
          {textValue}
        </Text>
      </View>
    );
  };

  // Each row's values lowercased once per load, so typing doesn't re-stringify every row.
  const searchableRows = useMemo(
    () =>
      rows.map(item => ({
        item,
        text: Object.values(item)
          .filter(value => value !== null && value !== undefined)
          // If value is object (like pdf_mapping_fields), convert to string
          .map(value => (typeof value === 'object' ? JSON.stringify(value) : String(value)))
          .join('\n')
          .toLowerCase(),
      })),
    [rows],
  );

  const filteredData = useMemo(() => {
    const query = searchQuery.toLowerCase();
    if (!query) return rows; // show all if search is empty
    return searchableRows.filter(row => row.text.includes(query)).map(row => row.item);
  }, [rows, searchableRows, searchQuery]);

  // Expand the matches only when there are few enough to render.
  useEffect(() => {
    if (!searchQuery || filteredData.length > AUTO_EXPAND_LIMIT) {
      setExpandedItems([]);
      return;
    }
    setExpandedItems(filteredData.map((_, index) => index));
  }, [searchQuery, filteredData]);

const sortObjectKeys = (obj) => {
  if (Array.isArray(obj)) return obj.map(sortObjectKeys);
  if (obj !== null && typeof obj === 'object')
    return Object.keys(obj).sort().reduce((acc, key) => { acc[key] = sortObjectKeys(obj[key]); return acc; }, {});
  return obj;
};

const deepParseJson = (value) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        return deepParseJson(JSON.parse(trimmed));
      } catch {
        return value;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(deepParseJson);
  }
  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, deepParseJson(v)])
    );
  }
  return value;
};

const handleShare = async (item) => {
  try {
    const formattedData = JSON.stringify(sortObjectKeys(deepParseJson(item)), null, 2);
    const title = (totalObj?.title ?? 'log').replace(/\s+/g, '_');
    const filePath = `${RNFS.CachesDirectoryPath}/${title}_log.txt`;
    await RNFS.writeFile(filePath, formattedData, 'utf8');
    await RNShare.open({
      url: `file://${filePath}`,
      type: 'text/plain',
      filename: `${title}_log.txt`,
      failOnCancel: false,
    });
  } catch (error) {
    console.error(error);
    Alert.alert('Error', 'Failed to share data.');
  }
};

  const formatTitle = (title) => {
    if (!title) return '';

    return title
      .replace(/\s+/g, ' ')   // remove extra spaces
      .replace(/[-_]/g, ' ')  // replace - and _
      .replace(/^./, char => char.toUpperCase()); // capitalize first letter
  };

  return (
    <View style={styles.mainView}>
      <View style={styles.subMainView}>
        <Pressable
          testID={local_db_test_ids.dynamic_table_back}
          accessible={true}
          accessibilityLabel={local_db_test_ids.dynamic_table_back}
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={styles.hitSlopStyle}>
          <Icon name={Strings.ARROWBACK} size={theme.iconSize.base} color={Colors.shadow} />
        </Pressable>

        <View style={styles.titleStyle}>
          <Text style={styles.mainStyle}>
            {formatTitle(totalObj?.title)}
          </Text>
        </View>
      </View>

      <View style={styles.submaskView}/>
      <View style={{marginTop:6}}>
        <Search
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={Strings.SEARCH}
          borderWidth={1}
          borderColor={Colors.gray4}
          elevation={5}
          width={SearchDimensions.WIDTH98}
          height={SearchDimensions.HEIGHT2}
          backgroundColor={Colors.white}
          inputStyle={styles.subinputStyle}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
        </View>

      {loading ? (
        <ActivityIndicator style={styles.loader} size="large" color={Colors.blue7} />
      ) : (
      <FlatList
        data={filteredData}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({ item, index }) => {
          // Values (pdf_mapping_fields too) are shown as stored: parsing them here could
          // throw on a bad value, and String() of the parsed object read "[object Object]".
          const masterData = item;
          return (
            <Pressable
              testID={local_db_test_ids.dynamic_table_item(index)}
              accessible={true}
              accessibilityLabel={local_db_test_ids.dynamic_table_item(index)}
              style={styles.itemContainer}
              onPress={() => toggleExpand(index)}
              activeOpacity={0.7}
            >
              <View style={styles.row}>
                <View style={styles.flatListSubView}>
                  {renderItemText(item)}
                </View>
                <Pressable
                  testID={local_db_test_ids.dynamic_table_item_share(index)}
                  accessible={true}
                  accessibilityLabel={local_db_test_ids.dynamic_table_item_share(index)}
                  onPress={() => handleShare(item)} style={{ marginLeft: 10 }}>
                  <ShareIcon width={theme.iconSize.px22} height={theme.iconSize.px22} />
                </Pressable>
              </View>
              {expandedItems.includes(index) && (
                <View style={{ padding: 10 }}>
                  {Object.keys(masterData)
                    .sort((a, b) => a.localeCompare(b))
                    .map((key) => {
                      const displayKey = key.replace(/_/g, ' ');
                      const fullValue = String(masterData[key]);
                      const value = fullValue.length > LONG_VALUE_LIMIT
                        ? `${fullValue.slice(0, LONG_VALUE_LIMIT)}… (+${fullValue.length - LONG_VALUE_LIMIT} chars, share to see all)`
                        : fullValue;
                      return (
                        <Text
                          key={key}
                          style={styles.itemDetails}
                        >
                          {displayKey}: {value}
                        </Text>
                      );
                    })}
                </View>
              )}
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <EmptyListView message={`No ${formatTitle(totalObj?.title)} found`} />
        }
        contentContainerStyle={{ paddingHorizontal: 8 }}
      />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  itemContainer: {
    marginBottom: 10,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
    elevation: 2,
    marginTop: 5,
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 8,
  },
  image: {
    width: 30,
    height: 30,
    resizeMode: 'contain',
    marginRight: 10,
  },
  itemName: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: Colors.black,
    width: '90%',
  },
  itemDetails: {
    letterSpacing: 0.5,
    width: '100%',
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
  },
  headerTextStyle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.px19,
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  },
  backButton: {
    padding: 10,
    zIndex: 10,
  },
  titleStyle: {
    position: 'absolute',
    left: 0,
    right: 0,
    marginTop: 9,
    alignItems: 'center',
  },
  title: {
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: Colors.black,
  },
  mainView: { flex: 1, backgroundColor: 'white' },
  subMainView: {
    width: '100%',
    flexDirection: 'row',
  },
  // No fixed height or Android font padding, so the text centres in the box.
  subinputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    paddingVertical: 0,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  mainStyle: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  hitSlopStyle:{ top: 10, bottom: 10, left: 10, right: 10 },
  loader: { marginTop: 40 },
  submaskView:{borderBottomColor: Colors.blue7, borderBottomWidth: 2 },
  flatListSubView:{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
});

export default DynamicTableInfo;
