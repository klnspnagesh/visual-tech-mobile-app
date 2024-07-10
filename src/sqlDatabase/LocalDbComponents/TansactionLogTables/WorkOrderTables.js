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
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import moment from 'moment';
import {TransactionTable_Values} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

const WorkOrderTables = ({context}) => {
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = React.useState(null);
  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };

  // const extraFields = Object.keys(data).filter(key =>
  //   key.startsWith('extra_field_'),
  // );

  return (
    <View style={styles.container}>
      {context?.map((item, index) => (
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
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {item.name}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.id
                          ? Strings.CHEVRONDOWNOUTLINE
                          : Strings.CHEVRONUPOUTLINE
                      }
                      size={increaseIconSize(IconSizes.SMALL, iconSize)}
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
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Id}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.work_order_id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Date}
                </Text>
                <Text style={styles.decText(fontSize)}>
                  {moment(item.work_order_date).format(
                    YEARMONTHDATE.DisplayDate,
                  )}
                </Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Customer_Id}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.customer_id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Status}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.status}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Description}
                </Text>
                <Text style={styles.decText(fontSize)} numberOfLines={1}>
                  {item.description}
                </Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.WorkOrder_Name}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.name}</Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.ReasonForWo}
                </Text>
                <Text style={styles.decText(fontSize)} numberOfLines={1}>
                  {item.reason}
                </Text>
              </View>

              <View key={index} style={{paddingHorizontal: 10}}>
                {Object.entries(item).map(
                  ([key, value]) =>
                    key.startsWith('extra_field_') && (
                      <Text key={key} style={styles.subHeddingText(fontSize)}>
                        {key} : <Text>{value}</Text>
                      </Text>
                    ),
                )}
              </View>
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
  decText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray1,
    letterSpacing: 0.5,
    width: 200,
  }),
  subHeddingText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    marginLeft: 2,
  }),
  detailsContainer: {
    marginBottom: 5,
    borderRadius: 4,
    borderWidth: 0.3,
    borderColor: Colors.gray1,
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
});
