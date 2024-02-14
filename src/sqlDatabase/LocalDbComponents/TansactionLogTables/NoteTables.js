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

const NoteTables = ({context}) => {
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
                      {item.title}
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
                  {moment(item.date_created).format(YEARMONTHDATE.DisplayDate)}
                </Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.Title}
                </Text>
                <Text style={styles.decText}>{item.title}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.Content}
                </Text>
                <Text style={styles.decText} numberOfLines={1}>
                  {item.content}
                </Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.Work_Order_Id}
                </Text>
                <Text style={styles.decText}>{item.wrk_ord_nbr}</Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default NoteTables;

const styles = StyleSheet.create({
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  detailsContainer: {
    marginBottom: 5,
    borderRadius: 4,
    borderWidth: 0.3,
    borderColor: Colors.gray1,
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  collapseHeaderView: {
    marginTop: 5,
    marginLeft: 10,
  },
  decBody: {
    marginTop: 5,
    marginLeft: 15,
    flexDirection: FlexProps.DIRECTIONROW,
    width: '90%',
  },
  decText: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.gray1,
  },
  subHeddingText: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  },
});
