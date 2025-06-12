import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {FontsFamily, FontsValues, increaseFontSize} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import {WINDOWWIDTH} from '../../utils/constants';
import {SafeAreaView} from 'react-native-safe-area-context';
import Strings from '../../utils/Strings';

const DynamicTableInfo = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const totalObj = route?.params?.info;
  const [expandedItems, setExpandedItems] = useState([]);

  const toggleExpand = index => {
    setExpandedItems(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index],
    );
  };

  const titleImageMap = {
    'Work Orders': require('../../assets/Images/wotable.png'),
    Tags: require('../../assets/Images/TagTable.png'),
    Customers: require('../../assets/Images/CustTable.png'),
    Equipments: require('../../assets/Images/EqptTable.png'),
    Attachments: require('../../assets/Images/AttachTable.png'),
    Notes: require('../../assets/Images/NotesTable.png'),
    Technicians: require('../../assets/Images/TechsTable.png'),
    'Work Order Workflow': require('../../assets/Images/SettingsTable.png'),
    WorkFlows: require('../../assets/Images/SettingsTable.png'),
    'WorkFlow Step Choice': require('../../assets/Images/WoWoFlowTable.png'),
    'Work Order Step': require('../../assets/Images/StairCaseTable.png'),
    'Workflow Step Tables': require('../../assets/Images/woflowTable.png'),
    Sponsor: require('../../assets/Images/StarTable.png'),
    UUID: require('../../assets/Images/UuidTable.png'),
    'WorkOrder Equipment': require('../../assets/Images/WoEqptTables.png'),
    assignment: require('../../assets/Images/AssgnmentTable.png'),
    Contact: require('../../assets/Images/ContactTables.png'),
    'Equipment type': require('../../assets/Images/ContactTables.png'),
  };

  const imageSource = titleImageMap[totalObj?.title];

  const renderItemText = item => {
    const title = totalObj?.title;
    const mapping = {
      Equipments: item?.equipment_type,
      'Work Orders': item?.name,
      Tags: item?.tag_data,
      Customers: item?.name,
      Attachments: `Attachment id : ${item?.id}`,
      Technicians: item?.name,
      Notes: `note_id : ${item?.note_id}`,
      Sponsor: item?.name,
      Contact: item?.name, // Will handle uuidtext separately
      'WorkOrder Equipment': `equipment_id : ${item?.equipment_id}`,
      UUID: item?.uuid_id,
      assignment: item?.assignment_id || item?.work_order_id,
      'Work Order Workflow': item?.label_workflow,
      'Workflow Step Tables': item?.step_name,
      'WorkFlow Step Choice': `workflow_step_id : ${item?.workflow_step_id}`,
      WorkFlows: item?.workflow_name,
      manufacturer: item?.manufacturer_name,
      'Equipment type': item?.equipment_code,
      'Work Order Step': `Workorder WorkflowStepId : ${item?.work_order_workflow_step_id}`,
    };

    const textValue = mapping[title];

    if (title === 'UUID' || title === 'WorkFlows') {
      return <Text style={styles.uuidtext(fontSize)}>{textValue}</Text>;
    }

    if (title === 'Contact') {
      return (
        <>
          <Text style={styles.itemName(fontSize)}>{textValue}</Text>
        </>
      );
    }

    return textValue ? (
      <Text style={styles.itemName(fontSize)}>{textValue}</Text>
    ) : null;
  };

  return (
    <SafeAreaView style={{flex: 1, backgroundColor: 'white'}}>
      <View
        style={{
          width: '100%',
          padding: 8,
          flexDirection: 'row',
        }}>
        <View style={styles.headerContainer}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backButton}>
            <Icon name={Strings.ARROWBACK} size={24} color={Colors.shadow} />
          </TouchableOpacity>
        </View>
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            marginTop: 9,
            alignItems: 'center',
          }}>
          <Text
            style={{
              fontSize: 18,
              fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
            }}>
            {totalObj?.title}
          </Text>
        </View>
      </View>
      <View
        style={{borderBottomColor: Colors.blue7, borderBottomWidth: 2}}></View>

      <View style={{marginBottom: 10, marginTop: 10}}>
        <Text style={styles.headerTextStyle(fontSize)}>{totalObj?.title}</Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 8,
        }}>
        {Array.isArray(totalObj?.content) && totalObj.content.length > 0 ? (
          totalObj.content.map((item, index) => (
            <TouchableOpacity
              key={index}
              style={styles.itemContainer}
              onPress={() => toggleExpand(index)}
              activeOpacity={0.7}>
              <View style={styles.row}>
                <View
                  style={{
                    flexDirection: 'row',
                  }}>
                  {imageSource && (
                    <Image source={imageSource} style={styles.image} />
                  )}

                  {renderItemText(item)}
                </View>
              </View>
              {expandedItems.includes(index) && (
                <Text style={styles.itemDetails(fontSize)}>
                  {JSON.stringify(item, null, 2)}
                </Text>
              )}
            </TouchableOpacity>
          ))
        ) : (
          <View
            style={{flex: 1, justifyContent: 'center', alignItems: 'center'}}>
            <Text style={styles.noDataText}>No {totalObj?.title} found</Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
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
    overflow: 'hidden',
    marginTop: 5,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#CCCCCC',
  },
  noDataText: {
    textAlign: 'center',
    fontSize: 16,
    color: 'gray',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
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
  }),

  uuidtext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
    width: (WINDOWWIDTH * 70) / 100,
  }),
  itemDetails: fontSize => ({
    // marginTop: 8,
    // fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    // color: Colors.black,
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
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 25,
    backgroundColor: Colors.white,
  },
  backButton: {
    width: 40,
  },
  titleContainer: {
    left: 0,
    right: 0,
  },
  title: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontWeight: 'bold',
    color: Colors.black,
  }),
  dropdown: {
    height: 30,
    width: '53%',
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
  },
  placeholderStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  }),
  selectedTextStyle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    marginHorizontal: FontsValues.SMALLSEMI,
  }),
  inputSearchStyle: fontSize => ({
    height: 40,
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
  }),
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 5,
  },
});

export default DynamicTableInfo;
