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
  FontsValues,
  IconSizes,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';

const TechniciansTables = ({context}) => {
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
            <View style={styles.decBody}>
              <Text style={styles.decText(fontSize)}>{item.address}</Text>
            </View>
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

export default TechniciansTables;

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
  decText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
  }),
});
