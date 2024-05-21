import {
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ScrollView,
} from 'react-native';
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

  return (
    <View>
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
                <View style={styles.collpaseHedView}>
                  <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                    {item.work_order_step_id}
                  </Text>
                  <Icon
                    name={
                      expandedId !== item.id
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
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>{'Id : '}</Text>
                <Text style={styles.detailsText(fontSize)}>{item.id}</Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>{'Date : '}</Text>
                <Text style={styles.detailsText(fontSize)}>
                  {moment(item.created_date).format('DD/MM/YYYY')}
                </Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {'Workorder Workflow Id : '}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.workorder_workflow_id}
                </Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {'Step Id : '}
                </Text>
                <Text style={styles.detailsText(fontSize)}>{item.step_id}</Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {'Workorder Id : '}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.work_order_id}
                </Text>
              </View>
              <View style={styles.detailsRow}>
                <Text style={styles.detailsLabel(fontSize)}>
                  {'Sponsor Id : '}
                </Text>
                <Text style={styles.detailsText(fontSize)}>
                  {item.sponsor_id}
                </Text>
              </View>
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
