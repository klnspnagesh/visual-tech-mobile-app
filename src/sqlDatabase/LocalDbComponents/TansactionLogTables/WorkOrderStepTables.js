import {StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import React, {useState, useRef} from 'react';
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
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import moment from 'moment';
import {useFontSize} from '../../../components/FontSizeContext';

const WorkOrderStepTables = ({context}) => {
  const {fontSize, iconSize} = useFontSize();
  const [expandedId, setExpandedId] = useState(null);
  const [showFloatingIcon, setShowFloatingIcon] = useState(false);

  const scrollViewRef = useRef(0);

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
    <View>
      {context?.map(item => (
        <Collapse
          key={item.id}
          isExpanded={expandedId === item?.work_order_workflow_step_id}
          onToggle={() => toggleAccordion(item?.work_order_workflow_step_id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item?.work_order_workflow_step_id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={styles.collpaseHedView}>
                  <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                    Work Order Step # {item?.work_order_workflow_step_id}
                  </Text>
                  <Icon
                    name={
                      expandedId !== item?.work_order_workflow_step_id
                        ? Strings.CHEVRONDOWNOUTLINE
                        : Strings.CHEVRONUPOUTLINE
                    }
                    size={increaseIconSize(IconSizes.SMALL, iconSize)}
                    color={Colors.shadow}
                    style={WoDetailsStyles.topView}
                  />
                </View>
              </View>
            </TouchableOpacity>
          </CollapseHeader>
          <CollapseBody>
            <View style={styles.detailsContainer}>
              {Object.keys(item).map(key => {
                let value = item[key];

                // Format date fields
                if (key.toLowerCase().includes('date') && value) {
                  value = moment(value).format('DD/MM/YYYY');
                }

                // Show 'null' as text for null values
                if (value === null) {
                  value = 'null';
                }

                // Convert label to readable format
                const label = key
                  .replace(/_/g, ' ') // replace underscores with spaces
                  .replace(/\b\w/g, l => l.toUpperCase()); // capitalize each word

                return (
                  <View key={key} style={styles.detailsRow}>
                    <Text style={styles.detailsLabel(fontSize)}>
                      {label + ' : '}
                    </Text>
                    <Text style={styles.detailsText(fontSize)}>
                      {value.toString()}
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

export default WorkOrderStepTables;

const styles = StyleSheet.create({
  scrollView: {
    flex: 1,
  },
  collapseHeaderView: {
    marginTop: 5,
    marginLeft: 10,
  },
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
  },
  noDataText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    color: Colors.gray1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    textAlign: 'center',
  }),
  detailsContainer: {
    borderRadius: 4,
    borderWidth: 0.2,
    borderColor: 'gray',
    paddingHorizontal: 5,
  },
  detailsRow: {
    flexDirection: 'row',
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
  floatingIcon: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    backgroundColor: 'blue', // Change as per your design
    borderRadius: 30,
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
