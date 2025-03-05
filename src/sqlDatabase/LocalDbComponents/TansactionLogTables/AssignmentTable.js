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

const AssignmentTable = ({context}) => {
  console.log(context, 'linedededede');
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = React.useState(null);
  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };
  return (
    <View style={styles.container}>
      {context?.map(item => (
        <Collapse
          key={item.interface_number}
          isExpanded={expandedId === item.interface_number}
          onToggle={() => toggleAccordion(item.interface_number)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.interface_number)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {item.interface_number}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.interface_number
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
                  work_order : {item.work_order_id}
                </Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  Technician_Code : {item.technician_code}
                </Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Date}
                </Text>
                <Text style={styles.decText(fontSize)}>
                  {moment(item.scheduled).format(YEARMONTHDATE.DisplayDate)}
                </Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  assignment_Id : {item.assignment_id}
                </Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  status : {item.status}
                </Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  uuid : {item.uuid_id}
                </Text>
              </View>

              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Sponsor_Id}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.sponsor_id}</Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default AssignmentTable;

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
