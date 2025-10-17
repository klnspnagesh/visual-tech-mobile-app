import React, {useState} from 'react';

import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  FlatList,
} from 'react-native';

import Icon from 'react-native-vector-icons/Ionicons';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';

import {useFontSize} from '../../components/FontSizeContext';

import {WINDOWWIDTH} from '../../utils/constants';

import {SafeAreaView} from 'react-native-safe-area-context';

import Strings from '../../utils/Strings';

import {useNavigation} from '@react-navigation/native';
import { MathTruncHandler } from '../../components/MathTruncHandler';

const DynamicTableInfo = ({route}) => {
  const navigation = useNavigation();

  const {fontSize} = useFontSize();

  const totalObj = route?.params?.info;

  const [expandedItems, setExpandedItems] = useState([]);

  const toggleExpand = index => {
    setExpandedItems(prev =>
      prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index],
    );
  };

  const titleImageMap = {
    'Work Order': require('../../assets/Images/wotable.png'),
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
     'Work Order type': require('../../assets/Images/ContactTables.png'),
    Division: require('../../assets/Images/WoWoFlowTable.png'),
    master_form: require('../../assets/Images/NotesTable.png'),
  };

  const imageSource = titleImageMap[totalObj?.title];

  const renderItemText = item => {
    console.log(item, 'itemmmm');
    const title = totalObj?.title;

    const mapping = {
      Equipments: item?.equipment_type,
      'Work Order': item?.name,
      Tags: item?.tag_data,

      Customers: item?.name,

      Attachments: `Attachment id : ${MathTruncHandler(item?.id)}`,

      Technicians: item?.name,

      Notes: `note_id : ${MathTruncHandler(item?.note_id)}`,

      Sponsor: item?.name,
      Contact: item?.name,
      'WorkOrder Equipment': `equipment_id : ${MathTruncHandler(item?.equipment_id)}`,

      UUID: item?.uuid_id,

      assignment: MathTruncHandler(item?.assignment_id) || MathTruncHandler(item?.work_order_id),

      'Work Order Workflow': item?.label_workflow,

      'Workflow Step Tables': item?.step_name,

      'WorkFlow Step Choice': `workflow_step_id : ${item?.workflow_step_id}`,

      WorkFlows: item?.workflow_name,

      manufacturer: item?.manufacturer_name,
      'Equipment type': item?.equipment_code,
      'work order type': item?.work_order_type_code,
      'Work Order Step': `Workorder WorkflowStepId : ${MathTruncHandler(item?.work_order_workflow_step_id)}`,
      Division: ` ${item?.division_name}  ${item?.division_id}`,
      master_form: ` ${item?.name} (${item?.master_form_id})`,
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
      <View style={{flexDirection: 'row', alignItems: 'center'}}>
             <Text style={styles.itemName(fontSize)}>{textValue}</Text>
      </View>
 
    ) : null;
  };

  const sortedData = Array.isArray(totalObj?.content)
  ? [...totalObj.content].sort((a, b) => {
      const valA = String(a.name || a.equipment_type || a.manufacturer_name || a.tag_data || a.work_order_type_code || a.label_workflow || a.workflow_name || '');
      const valB = String(b.name || b.equipment_type || b.manufacturer_name || b.tag_data || b.work_order_type_code || b.label_workflow || b.workflow_name || '');
      return valA.localeCompare(valB);
    })
  : [];


  return (
    <SafeAreaView style={styles.mainView}>
      <View style={styles.subMainView}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.backButton}
          hitSlop={{top: 10, bottom: 10, left: 10, right: 10}}>
          <Icon name={Strings.ARROWBACK} size={24} color={Colors.shadow} />
        </TouchableOpacity>

        <View style={styles.titleStyle}>
          <Text
            style={{
              fontSize: 18,
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
              color: Colors.black,
            }}
          >
            {totalObj?.title
              ?.trim()
              .toLowerCase()
              .replace(/[_\s]+/g, ' ')
              .replace(/^./, (char) => char.toUpperCase())}
          </Text>
        </View>

      </View>

      <View style={{borderBottomColor: Colors.blue7, borderBottomWidth: 2}} />

      <View style={{marginBottom: 10, marginTop: 10}}>
        <Text style={styles.headerTextStyle(fontSize)}>
          {totalObj?.title
            ?.trim()
            .toLowerCase()
            .replace(/[_\s]+/g, ' ')
            .replace(/^./, (char) => char.toUpperCase())}
        </Text>

      </View>

      <FlatList
        data={sortedData}
        keyExtractor={(item, index) => index.toString()}
        renderItem={({item, index}) => {
          const masterData = Object.hasOwn(item, 'pdf_mapping_fields')
            ? {
                ...item,
                pdf_mapping_fields: JSON.parse(item?.pdf_mapping_fields),
              }
            : item;

          return (
            <TouchableOpacity
              style={styles.itemContainer}
              onPress={() => toggleExpand(index)}
              activeOpacity={0.7}>
              <View style={styles.row}>
                <View style={{flexDirection: 'row'}}>
                  {imageSource && (
                    <Image source={imageSource} style={styles.image} />
                  )}
                  {renderItemText(item)}
                </View>
              </View>
              {expandedItems.includes(index) && (
                <View style={{ padding: 10 }}>
                  {Object.keys(masterData)
                    .sort((a, b) => a.localeCompare(b))
                    .map((key) => {
                      const displayKey = key.replace(/_/g, ' ');
                      const value = masterData[key];
                      return (
                        <Text key={key} style={styles.itemDetails(fontSize)}>
                          {displayKey}: {String(value)}
                        </Text>
                      );
                    })}
                </View>

              )}
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.listEmptyComponent}>
            <Text style={styles.noDataText}>No {totalObj?.title} found</Text>
          </View>
        }
        contentContainerStyle={{paddingHorizontal: 8}}
      />
    </SafeAreaView>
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

  titleWrapper: {
    position: 'absolute',

    left: 0,

    right: 0,

    marginTop: 9,

    alignItems: 'center',
  },

  headerTitle: fontSize => ({
    fontSize: 18,

    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,

    color: Colors.black,
  }),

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

  uuidtext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),

    fontWeight: 'bold',

    color: Colors.black,

    width: (WINDOWWIDTH * 70) / 100,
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
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    height: 25,
    backgroundColor: Colors.white,
  },

  backButton: {
    // width: 40,
    // height: 30,
    padding: 10,
    zIndex: 10,
  },
  headerFixed: {
    width: '100%',
    paddingVertical: 8,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
  mainView: {flex: 1, backgroundColor: 'white'},
  subMainView: {
    width: '100%',
    // padding: 8,
    flexDirection: 'row',
  },
});

export default DynamicTableInfo;
