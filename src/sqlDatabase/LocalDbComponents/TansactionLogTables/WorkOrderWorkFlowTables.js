import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React from 'react';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import {WoDetailsStyles} from '../../../screens/workorderdetails/WoDetailsStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../../utils/Strings';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  YEARMONTHDATE,
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import moment from 'moment';
import {TransactionTable_Values} from '../../../utils/constants';

const WorkOrderWorkFlowTables = ({context}) => {
  const [expandedId, setExpandedId] = React.useState(null);
  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };
  return (
    <View style={styles.container}>
      {context?.map(item => (
        <Collapse
          key={item.id}
          isExpanded={expandedId === item.id}
          onToggle={() => toggleAccordion(item.id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {item.work_order_workflow_id}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.id
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONUPOUTLINE
                      }
                      size={IconSizes.SMALL}
                      color={Colors.shadow}
                      style={WoDetailsStyles.topView}
                    />
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View style={styles.collapseBodyView}>
              <View>
                <View style={styles.decBody}>
                  <Text style={styles.subHeddingText}>
                    {TransactionTable_Values.Id}
                  </Text>
                  <Text style={styles.decText}>{item.id}</Text>
                </View>
                <View style={styles.decBody}>
                  <Text style={styles.subHeddingText}>
                    {TransactionTable_Values.Date}
                  </Text>
                  <Text style={styles.decText}>
                    {moment(item.created_date).format(
                      YEARMONTHDATE.DisplayDate,
                    )}
                  </Text>
                </View>
              </View>
              <View>
                <View style={styles.decBody}>
                  <Text style={styles.subHeddingText}>
                    {TransactionTable_Values.Work_Order_Id}
                  </Text>
                  <Text style={styles.decText}>{item.work_order_id}</Text>
                </View>
                <View style={styles.decBody}>
                  <Text style={styles.subHeddingText}>
                    {TransactionTable_Values.Sponsor_Id}
                  </Text>
                  <Text style={styles.decText}>{item.sponsor_id}</Text>
                </View>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.Name}
                </Text>
                <Text style={styles.decText}>{item.label}</Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default WorkOrderWorkFlowTables;

const styles = StyleSheet.create({
  collapseBodyView: {
    borderRadius: 4,
    borderWidth: 0.2,
    borderColor: Colors.gray1,
  },
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  collapseHeaderView: {
    marginTop: 5,
    marginLeft: 10,
  },
  decBody: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 3,
    marginLeft: 10,
  },
  decText: {
    fontSize: FontsValues.SMALL,
    color: Colors.gray1,
    letterSpacing: 0.5,
  },
  subHeddingText: {
    fontSize: FontsValues.SMALL,
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    marginLeft: 2,
  },
});
