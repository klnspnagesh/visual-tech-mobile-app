import React, {useState} from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import WorkOrderTables from './TansactionLogTables/WorkOrderTables';
import TagTables from './TansactionLogTables/TagTables';
import NoteTables from './TansactionLogTables/NoteTables';
import AttachmentTables from './TansactionLogTables/AttachmentTables';
import CustomerTables from './TansactionLogTables/CustomerTables';
import EquipmentTables from './TansactionLogTables/EquipmentTables';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
  paddingValues,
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

const DynamicAccordion = ({allTablesData}) => {
  const {fontSize, iconSize} = useFontSize();
  const accordionData = [
    {
      id: 1,
      title: 'Work Orders',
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
    // {
    //   id: 4,
    //   title: 'Customers',
    //   component: CustomerTables,
    //   content: allTablesData.Customers,
    // },
    // {
    //   id: 5,
    //   title: 'Attachments',
    //   component: AttachmentTables,
    //   content: allTablesData.Attachments,
    // },
    {
      id: 6,
      title: 'Notes',
      component: NoteTables,
      content: allTablesData.Notes,
    },
    // {
    //   id: 7,
    //   title: 'Technicians',
    //   component: TechniciansTables,
    //   content: allTablesData.Technicians,
    // },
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
      content: allTablesData.work_order_step
,
    },
    // {
    //   id: 10,
    //   title: 'WorkFlows',
    //   component: WorkFlowTables,
    //   content: allTablesData.work_Flows,
    // },
    // {
    //   id: 11,
    //   title: 'WorkFlow Step Choice',
    //   component: WorkFlowStepChoiceTables,
    //   content: allTablesData.workflow_step_choice,
    // },
    // {
    //   id: 12,
    //   title: 'Workflow Step Tables',
    //   component: WorkflowStepTables,
    //   content: allTablesData.workflow_step,
    // },
    // {
    //   id: 13,
    //   title: 'Sponsor',
    //   component: SponsorTables,
    //   content: allTablesData.sponsor,
    // },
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
  ];

  const [expandedId, setExpandedId] = useState(null);

  const toggleAccordion = id =>
    setExpandedId(prevId => (prevId === id ? null : id));

  return (
    <ScrollView style={styles.container}>
      {accordionData.map(item => (
        <Collapse
          key={item.id}
          isExpanded={expandedId === item.id}
          onToggle={() => toggleAccordion(item.id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.id)}
              style={styles.collapseHeaderView}>
              <View
                style={[
                  WoDetailsStyles.collapseHeaderIconTxtView,
                  styles.contactView,
                ]}>
                <View style={styles.collpaseHedView}>
                  <Text style={styles.headerTextStyle(fontSize)}>
                    {item.title}
                   
                  </Text>
                  <Icon
                    name={
                      expandedId !== item.id
                        ? 'chevron-down-outline'
                        : 'chevron-up-outline'
                    }
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    color={Colors.shadow}
                    style={{marginLeft: 3}}
                  />
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            {React.createElement(item.component, {context: item.content})}
            
          </CollapseBody>
        </Collapse>
      ))}
      <View style={{marginBottom: 20}} />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    marginLeft: 5,
  },
  container: {flex: 1, padding: 5},
  collapseHeaderView: {marginTop: 5, justifyContent: 'center'},
  headerTextStyle: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: increaseFontSize(FontsValues.LARGEMEDIUM, fontSize),
    textDecorationLine: 'underline',
    color: Colors.blue7,
    paddingLeft: paddingValues.PADDING_5,
    marginTop: 1,
  }),
});

export default DynamicAccordion;
