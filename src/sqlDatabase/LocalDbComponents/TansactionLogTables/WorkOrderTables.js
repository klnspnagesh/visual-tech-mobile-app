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
import {FlexProps, FontsValues, IconSizes} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

const WorkOrderTables = ({context}) => {
  const [expandedId, setExpandedId] = React.useState(null);
  console.log(context, 'context');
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
                      {item.work_order_id}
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
            <View style={styles.decBody}>
              <Text style={styles.decText}>{item.note}</Text>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default WorkOrderTables;

const styles = StyleSheet.create({
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
  },
  collapseHeaderView: {
    marginTop: 5,
    marginLeft: 10,
  },
  decBody: {
    marginTop: 5,
    marginLeft: 15,
  },
  decText: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.gray1,
  },
});
