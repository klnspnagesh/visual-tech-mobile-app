import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
} from 'react-native';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';

const DynamicTableInfo = ({route}) => {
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
  };

  const imageSource = titleImageMap[totalObj?.title];

  return (
    <View style={{flex: 1, backgroundColor: 'white'}}>
      <ScrollView contentContainerStyle={{padding: 10}}>
        <View style={{paddingHorizontal: 10, marginBottom: 10}}>
          <Text style={styles.headerTextStyle(fontSize)}>
            {totalObj?.title}
          </Text>
        </View>

        {totalObj?.content?.map((item, index) => (
          <TouchableOpacity
            key={index}
            style={styles.itemContainer}
            onPress={() => toggleExpand(index)}
            activeOpacity={0.7}>
            <View style={styles.row}>
              {imageSource && (
                <Image source={imageSource} style={styles.image} />
              )}
              <Text style={styles.itemName(fontSize)}>{item?.name}</Text>
            </View>

            {expandedItems.includes(index) && (
              <Text style={styles.itemDetails(fontSize)}>
                {JSON.stringify(item, null, 2)}
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  itemContainer: {
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: Colors.gray4,
    marginTop: 5,
    borderRadius: 5,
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
  itemDetails: fontSize => ({
    marginTop: 8,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray9,
  }),
  headerTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  }),
});

export default DynamicTableInfo;
