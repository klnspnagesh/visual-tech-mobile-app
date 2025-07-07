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

const WorkOrderTables = ({context}) => {
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = React.useState(null);
  const toggleAccordion = work_order_id => {
    setExpandedId(prevId => (prevId === work_order_id ? null : work_order_id));
  };

  if (!context || context.length === 0) {
    return (
      <View style={styles.noDataView}>
        <Text style={styles.noDataText(fontSize)}>No Data Found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {context?.map((item, index) => (
        <Collapse
          key={item?.work_order_id}
          isExpanded={expandedId === item?.work_order_id}
          onToggle={() => toggleAccordion(item?.work_order_id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.work_order_id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {item.name} {'#'} {item?.interface_number}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item?.work_order_id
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
              {Object.entries(item)
                .filter(([key]) => !key.startsWith('extra_field_'))
                .map(([key, value]) => (
                  <View key={key} style={styles.decBody}>
                    <Text style={styles.subHeddingText(fontSize)}>{key}</Text>
                    <Text
                      style={styles.decText(fontSize)}
                      numberOfLines={
                        typeof value === 'string' && value.length > 50
                          ? 1
                          : undefined
                      }>
                      : {String(value)}
                    </Text>
                  </View>
                ))}

              {/* Render extra fields separately */}
              <View style={styles.extraFieldsContainer}>
                {Object.entries(item)
                  .filter(([key]) => key.startsWith('extra_field_'))
                  .map(([key, value]) => (
                    <View key={key} style={styles.decBody}>
                      <Text style={styles.subHeddingText(fontSize)}>{key}</Text>
                      <Text
                        style={styles.decText(fontSize)}
                        numberOfLines={
                          typeof value === 'string' && value.length > 50
                            ? 1
                            : undefined
                        }>
                        : {value === null || value === '' ? '' : String(value)}
                      </Text>
                    </View>
                  ))}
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
  noDataText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: 'center',
  }),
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
