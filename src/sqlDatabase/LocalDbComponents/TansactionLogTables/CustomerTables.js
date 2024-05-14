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
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {TransactionTable_Values} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

const CustomerTables = ({context}) => {
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = React.useState(null);

  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };

  return (
    <View style={styles.container}>
      {context?.map(item => (
        <Collapse
          key={item.customer_id}
          isExpanded={expandedId === item.customer_id}
          onToggle={() => toggleAccordion(item.customer_id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.customer_id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {item.name}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.customer_id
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
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {TransactionTable_Values.Customer_Id}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.customer_id}
                </Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {TransactionTable_Values.City}
                </Text>
                <Text style={styles.detailsText(fontSize)}>{item.city}</Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {TransactionTable_Values.Address}
                </Text>
                <Text style={styles.detailsText(fontSize)}>{item.address}</Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {TransactionTable_Values.Address_2}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.address2}
                </Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {TransactionTable_Values.Telephone}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.telephone}
                </Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {TransactionTable_Values.Telephone_2}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.telephone_2}
                </Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default CustomerTables;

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
    marginTop: 5,
    marginLeft: 15,
  },
  decText: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.gray1,
  },
  detailsContainer: {
    marginBottom: 5,
    borderRadius: 4,
    borderWidth: 0.3,
    borderColor: Colors.gray1,
    paddingHorizontal: 5,
  },
  detailsRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 3,
    marginLeft: 10,
  },
  detailsLabel: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.black2,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    marginLeft: 2,
  }),
  detailsText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray1,
    letterSpacing: 0.5,
  }),
});
