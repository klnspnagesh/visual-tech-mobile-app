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

const work_order_equipmentTable  = ({context}) => {
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const {fontSize, iconSize} = useFontSize();
  // eslint-disable-next-line react-hooks/rules-of-hooks
  const [expandedId, setExpandedId] = React.useState(null);
  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };

  function formatKey(key) {
  // Example: convert snake_case or camelCase to normal text
  return key
    .replace(/_/g, ' ')            // replace underscores with spaces
    .replace(/([A-Z])/g, ' $1')    // add space before capital letters
    .replace(/\b\w/g, c => c.toUpperCase()) // capitalize first letter of each word
    .trim();
}
  return (
    <View style={styles.container}>
      {context?.map(item => (
        <Collapse
          key={item.contact_id}
          isExpanded={expandedId === item.contact_id}
          onToggle={() => toggleAccordion(item.contact_id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.contact_id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      WO Equipment # {item?.equipment_id}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item.contact_id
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
    {Object.entries(item).map(([key, value]) => (
      <View key={key} style={styles.decBody}>
        <Text style={styles.subHeddingText(fontSize)}>
          {formatKey(key)} :
        </Text>
        <Text style={styles.decText(fontSize)}>{String(value)}</Text>
      </View>
    ))}
  </View>
</CollapseBody>

        </Collapse>
      ))}
    </View>
  );
};

export default work_order_equipmentTable;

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
