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

const EquipmentTables = ({context}) => {
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = React.useState(null);

  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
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
      {context?.map(item => (
        <Collapse
          key={item?.equipment_id}
          isExpanded={expandedId === item?.equipment_id}
          onToggle={() => toggleAccordion(item?.equipment_id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item?.equipment_id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={WoDetailsStyles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                      {item?.manufacturer_code}
                      {' # '}
                      {item?.equipment_id}
                    </Text>
                    <Icon
                      name={
                        expandedId !== item?.equipment_id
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
              {Object.entries(item).map(([key, value]) => {
                const isExtraField = key.startsWith('extra_field');

                if (!isExtraField && (value === null || value === '')) {
                  return null;
                }

                const label = key
                  .replace(/_/g, ' ')
                  .replace(/\b\w/g, l => l.toUpperCase());

                return (
                  <View style={styles.decBody} key={key}>
                    <Text style={styles.subHeddingText(fontSize)}>
                      {label} :{' '}
                    </Text>
                    <Text style={styles.decText(fontSize)}>
                      {value === '' || value === null ? '—' : String(value)}
                    </Text>
                  </View>
                );
              })}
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
  decText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
  }),
  detailsContainer: {
    marginBottom: 5,
    borderRadius: 4,
    borderWidth: 0.3,
    borderColor: Colors.gray1,
    paddingHorizontal: 5,
    paddingVertical: 5,
  },
  subHeddingText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
  }),
  noDataText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: 'center',
  }),
});
