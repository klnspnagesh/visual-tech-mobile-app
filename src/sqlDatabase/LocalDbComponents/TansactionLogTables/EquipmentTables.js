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
import {TransactionTable_Values} from '../../../utils/constants';

const EquipmentTables = ({context}) => {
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
                    <Text style={WoDetailsStyles.headerTextStyle}>
                      {item.name}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.customer_id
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
                  {TransactionTable_Values.Customer_Id}
                </Text>
                <Text style={styles.decText}>{item.customer_id}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.model_number}
                </Text>
                <Text style={styles.decText}>{item.equipment_model}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.serial}
                </Text>
                <Text style={styles.decText}>{item.serial}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.manufacturer}
                </Text>
                <Text style={styles.decText}>{item.manufacturer}</Text>
              </View>
              <View style={styles.decBody}>
                <Text style={styles.subHeddingText}>
                  {TransactionTable_Values.instructions}
                </Text>
                <Text style={styles.decText}>{item.instructions}</Text>
              </View>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default EquipmentTables;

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
    flexDirection: FlexProps.DIRECTIONROW,
    width: '90%',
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
    paddingVertical: 5,
  },
  subHeddingText: {
    fontSize: FontsValues.SEMISMALL,
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  },
});
