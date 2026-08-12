import React, {useState} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Alert,
  Pressable
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import ShareIcon from '../../assets/Images/share.svg';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
  SearchDimensions,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import Strings from '../../utils/Strings';
import {useNavigation} from '@react-navigation/native';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import Search from '../../screens/workorder/search/Search';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import { local_db_test_ids } from '../../utils/AutomationTestId';


const DynamicTableInfo = ({ route }) => {
  const navigation = useNavigation();

  const {fontSize} = useFontSize();
  const totalObj = route?.params?.info;

  const [expandedItems, setExpandedItems] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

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
    };
    const textValue = mapping[title];
    if (!textValue) return null;

    return (
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text style={[styles.itemName(fontSize)]}>
          {textValue}
        </Text>
      </View>
    );
  };


  React.useEffect(() => {
    if (!searchQuery) {
      setExpandedItems([]);
      return;
    }

    const matchedIndexes = filteredData.map((item, index) => {
      const isMatch = Object.values(item).some(value => {
        if (!value) return false;
        const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
        return stringValue.toLowerCase().includes(searchQuery.toLowerCase());
      });
      return isMatch ? index : null;
    }).filter(i => i !== null);

    setExpandedItems(matchedIndexes);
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


  const filteredData = Array.isArray(totalObj?.content)
    ? totalObj?.content?.filter(item => {
      if (!searchQuery) return true; // show all if search is empty
      // Loop through all keys in item
      return Object.values(item).some(value => {
        if (value === null || value === undefined) return false;
        // If value is object (like pdf_mapping_fields), convert to string
        const stringValue =
          typeof value === 'object' ? JSON.stringify(value) : String(value);
        return stringValue.toLowerCase().includes(searchQuery.toLowerCase());
      });
    })
    : [];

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
          <Icon name={Strings.ARROWBACK} size={24} color={Colors.shadow} />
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
          height={SearchDimensions.HEIGHT}
          backgroundColor={Colors.white}
          inputStyle={styles.subinputStyle}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible={true}
        />
        </View>


      <FlatList
        data={filteredData}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({ item, index }) => {
          const masterData = Object.hasOwn(item, 'pdf_mapping_fields')
            ? { ...item, pdf_mapping_fields: JSON.parse(item?.pdf_mapping_fields) }
            : item;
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
                  <ShareIcon width={22} height={22} />
                </Pressable>
              </View>
              {expandedItems.includes(index) && (
                <View style={{ padding: 10 }}>
                  {Object.keys(masterData)
                    .sort((a, b) => a.localeCompare(b))
                    .map((key) => {
                      const displayKey = key.replace(/_/g, ' ');
                      const value = String(masterData[key]);
                      return (
                        <Text
                          key={key}
                          style={[styles.itemDetails(fontSize)]}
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
          <View style={styles.listEmptyComponent}>
            <Text style={styles.noDataText}>No {formatTitle(totalObj?.title)} found</Text>
          </View>
        }
        contentContainerStyle={{ paddingHorizontal: 8 }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  listEmptyComponent: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  itemContainer: {
    marginBottom: 10,
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: '#fff',
    elevation: 2,
    overflow: 'hidden',
    marginTop: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    width: '100%',
  },
  noDataText: {
    textAlign: 'center',
    fontSize: 16,
    color: 'gray',
  },
  row: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  backButton: {
    padding: 10,
    zIndex: 10,
  },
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
  noDataText: {
    fontSize: 16,
    color: 'gray',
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
  itemName: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
    width: '90%',
  }),
  itemDetails: fontSize => ({
    letterSpacing: 0.5,
    width: '100%',
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
  }),
  headerTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  }),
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
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
  }),
  mainView: { flex: 1, backgroundColor: 'white' },
  subMainView: {
    width: '100%',
    flexDirection: 'row',
  },
  subinputStyle: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 15,
    height: 42,
    marginTop: 2,
  },
  mainStyle: {
    fontSize: 18,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
  },
  hitSlopStyle:{ top: 10, bottom: 10, left: 10, right: 10 },
  submaskView:{borderBottomColor: Colors.blue7, borderBottomWidth: 2 },
  flatListSubView:{ flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
});

export default DynamicTableInfo;
