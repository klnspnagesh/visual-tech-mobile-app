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

const SponsorTables = ({context}) => {
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = React.useState(null);
  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };
  return (
    <View style={styles.container}>
      {context?.map(item => (
        <Collapse
          key={item.sponsor_id}
          isExpanded={expandedId === item.sponsor_id}
          onToggle={() => toggleAccordion(item.sponsor_id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.sponsor_id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {item.sponsor_id}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.sponsor_id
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
                <Text style={styles.decText(fontSize)}>{item.sponsor_id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Created_By}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.created_by}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Date}
                </Text>
                <Text style={styles.decText(fontSize)}>
                  {moment(item.created_date).format(YEARMONTHDATE.DisplayDate)}
                </Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Name}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.name}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText(fontSize)}>
                  {TransactionTable_Values.Customer_Id}
                </Text>
                <Text style={styles.decText(fontSize)}>{item.company_id}</Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default SponsorTables;

const styles = StyleSheet.create({
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  collapseHeaderView: {
    marginTop: 5,
    marginLeft: 10,
  },
  detailsContainer: {
    marginBottom: 5,
    borderRadius: 4,
    borderWidth: 0.3,
    borderColor: Colors.gray1,
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  decBody: {
    marginTop: 5,
    marginLeft: 15,
    flexDirection: FlexProps.DIRECTIONROW,
    width: '90%',
  },
  decText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
  }),
  subHeddingText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
});
