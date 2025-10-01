import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import WorkOrderTables from './TansactionLogTables/WorkOrderTables';
import TagTables from './TansactionLogTables/TagTables';
import NoteTables from './TansactionLogTables/NoteTables';
import AttachmentTables from './TansactionLogTables/AttachmentTables';
import CustomerTables from './TansactionLogTables/CustomerTables';
import EquipmentTables from './TansactionLogTables/EquipmentTables';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {
  alignProps,
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  JustifyContentProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import TechniciansTables from './TansactionLogTables/TechniciansTables';
import WorkOrderWorkFlowTables from './TansactionLogTables/WorkOrderWorkFlowTables';

import WorkOrderStepTables from './TansactionLogTables/WorkOrderStepTables';
import WorkFlowTables from './TansactionLogTables/WorkFlowTables';
import WorkFlowStepChoiceTables from './TansactionLogTables/WorkFlowStepChoiceTables';
import SponsorTables from './TansactionLogTables/SponsorTables';
import WorkflowStepTables from './TansactionLogTables/WorkflowStepTables';
import ContactTables from './TansactionLogTables/ContactTables';
import work_order_equipmentTable from './TansactionLogTables/work_order_equipmentTable';
import {useFontSize} from '../../components/FontSizeContext';
import UuidTable from './TansactionLogTables/UuidTable';
import AssignmentTable from './TansactionLogTables/AssignmentTable';
import {Image} from 'react-native';
import {SubNavigation} from '../../navigation/SubNavigation';
import {DYNAMICTABLEINFO, WINDOWWIDTH} from '../../utils/constants';
import ManufacturerTables from './TansactionLogTables/ManufacturerTables';
import EquipmentTypeTables from './TansactionLogTables/EquipmentTypeTables';
import DivisionTypeTable from './TansactionLogTables/DivisionTypeTable';
import MasterFormTable from './TansactionLogTables/MasterFormTable';

const DynamicAccordion = ({allTablesData, navigation}) => {
  const {fontSize, iconSize} = useFontSize();

  const accordionData = [
    {
      id: 1,
      title: 'Work Order',
      component: WorkOrderTables,
      content: allTablesData.Work_orders,
    },
    {id: 2, title: 'Tags', component: TagTables, content: allTablesData.Tags},
    {
      id: 3,
      title: 'Equipments',
      component: EquipmentTables,
      content: allTablesData.Equipments,
    },
    {
      id: 4,
      title: 'Customers',
      component: CustomerTables,
      content: allTablesData.Customers,
    },
    {
      id: 5,
      title: 'Attachments',
      component: AttachmentTables,
      content: allTablesData.Attachments,
    },
    {
      id: 6,
      title: 'Notes',
      component: NoteTables,
      content: allTablesData.Notes,
    },
    {
      id: 7,
      title: 'Technicians',
      component: TechniciansTables,
      content: allTablesData.Technicians,
    },
    {
      id: 8,
      title: 'Work Order Workflow',
      component: WorkOrderWorkFlowTables,
      content: allTablesData.Workorder_workflow,
    },
    {
      id: 9,
      title: 'Work Order Step',
      component: WorkOrderStepTables,
      content: allTablesData.work_order_step,
    },
    {
      id: 10,
      title: 'WorkFlows',
      component: WorkFlowTables,
      content: allTablesData.work_Flows,
    },
    {
      id: 11,
      title: 'WorkFlow Step Choice',
      component: WorkFlowStepChoiceTables,
      content: allTablesData.workflow_step_choice,
    },
    {
      id: 12,
      title: 'Workflow Step Tables',
      component: WorkflowStepTables,
      content: allTablesData.workflow_step,
    },
    {
      id: 13,
      title: 'Sponsor',
      component: SponsorTables,
      content: allTablesData.sponsor,
    },
    {
      id: 14,
      title: 'Contact',
      component: ContactTables,
      content: allTablesData.Contact,
    },
    {
      id: 15,
      title: 'WorkOrder Equipment',
      component: work_order_equipmentTable,
      content: allTablesData.Work_order_equipment,
    },
    {
      id: 16,
      title: 'UUID',
      component: UuidTable,
      content: allTablesData.UUID,
    },
    {
      id: 17,
      title: 'assignment',
      component: AssignmentTable,
      content: allTablesData.Assignment,
    },
    {
      id: 18,
      title: 'manufacturer',
      component: ManufacturerTables,
      content: allTablesData.manufacturer,
    },
    {
      id: 19,
      title: 'Equipment type',
      component: EquipmentTypeTables,
      content: allTablesData.equipment_type,
    },
    {
      id: 20,
      title: 'Division',
      component: DivisionTypeTable,
      content: allTablesData.division,
    },
     {
      id: 19,
      title: 'work order type',
      component: EquipmentTypeTables,
      content: allTablesData.work_order_type,
    },
    {
      id: 21,
      title: 'master_form',
      component: MasterFormTable,
      content: allTablesData?.master_form,
    },
  ];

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
    manufacturer: require('../../assets/Images/WoEqptTables.png'),
    'Equipment type': require('../../assets/Images/WoEqptTables.png'),
    'work order type': require('../../assets/Images/WoEqptTables.png'),
    Division: require('../../assets/Images/woflowTable.png'),
    master_form: require('../../assets/Images/NotesTable.png'),
  };

  const tableNavigate = item => () =>
    SubNavigation({
      to: DYNAMICTABLEINFO,
      navigation: navigation,
      params: {info: item},
    });

  const [expandedId, setExpandedId] = useState(null);

  const toggleAccordion = id =>
    setExpandedId(prevId => (prevId === id ? null : id));

  return (
    <View
      style={{
        flex: 1,
        paddingHorizontal: 10,
      }}>
       
      <FlatList
        data={[...accordionData].sort((a, b) =>
          a?.title?.toLowerCase().localeCompare(b?.title?.toLowerCase())
        )}
        keyExtractor={item => item.id.toString()}
        renderItem={({ item }) => {
          const isExpanded = expandedId === item.id;
          if (!item?.content || item?.content?.length === 0) {
            return null
          }
          return (
            <View
              style={[
                styles.collapseHeaderView,
                {
                  marginBottom: 10,
                  borderRadius: 8,
                  backgroundColor: '#fff',
                  elevation: 2,
                  overflow: 'hidden',
                  // backgroundColor: 'red',
                },
              ]}>
              <TouchableOpacity onPress={tableNavigate(item)}>
                <View
                  style={[
                    {
                      padding: 10,
                      flexDirection: FlexProps.DIRECTIONROW,
                      justifyContent: JustifyContentProps.SPACEBETWEEN,
                      alignItems: alignProps.ITEMSCENTER,
                    },
                  ]}>
                  <View
                    style={{
                      flexDirection: FlexProps.DIRECTIONROW,
                      alignItems: alignProps.ITEMSCENTER,
                    }}>
                    <Image
                      source={titleImageMap[item?.title]}
                      style={{
                        width: 27,
                        height: 27,
                        resizeMode: 'contain',
                        marginLeft: 6,
                      }}
                    />
                    {console.log(item,'skdjfdshf')}
                    <Text style={styles.headerTextStyle(fontSize)}>
                      {item?.title
                        ?.replace(/\s+/g, ' ')              // replace multiple spaces with one
                        .replace(/[-_]/g, ' ')              // remove dashes and underscores, replace with space
                        .replace(/^./, (char) => char.toUpperCase())}
                    </Text>


                  </View>
                  <Icon
                    name={
                      isExpanded ? 'chevron-forward-outline' : 'chevron-forward'
                    }
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    color={Colors.shadow}
                    style={{ marginLeft: 3 }}
                  />
                </View>
              </TouchableOpacity>
            </View>
          );
        }}
        showsVerticalScrollIndicator={false}
        ListFooterComponent={<View style={{ marginBottom: 20 }} />}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  collapseHeaderView: {
    marginTop: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
    borderColor: '#CCCCCC',
    // width: (WINDOWWIDTH * 95) / 100,
  },
  headerTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    color: Colors.blue7,
    paddingLeft: 10,
    marginTop: 1,
  }),
});

export default DynamicAccordion;
