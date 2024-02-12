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
  alignProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import moment from 'moment';

const WorkflowStepTables = ({context}) => {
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
                      {item.step_name}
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
            <View style={styles.detailsContainer}>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>{'Id : '}</Text>
                <Text style={styles.decText}>{item.id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>{'Date : '}</Text>
                <Text style={styles.decText}>
                  {moment(item.created_date).format('DD/MM/YYYY')}
                </Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>{'WorkFlow Id : '}</Text>
                <Text style={styles.decText}>{item.workflow_id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>{'Step Id : '}</Text>
                <Text style={styles.decText}>{item.step_id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>{'Step Required : '}</Text>
                <Text style={styles.decText} numberOfLines={1}>
                  {item.step_required === 0 ? 'false' : 'true'}
                </Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default WorkflowStepTables;

const styles = StyleSheet.create({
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
    width: '90%',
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
  detailsContainer: {
    marginBottom: 5,
    borderRadius: 4,
    borderWidth: 0.3,
    borderColor: 'gray',
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
});
