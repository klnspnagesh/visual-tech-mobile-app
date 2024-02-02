import React from 'react';
import {Image, StyleSheet, Text, TouchableOpacity, View} from 'react-native';
import {WoDetailsStyles} from '../../screens/workorderdetails/WoDetailsStyles';
import Colors from '../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  paddingValues,
} from '../../utils/Values';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../utils/Strings';
import WorkOrderTables from './TansactionLogTables/WorkOrderTables';
import TagTables from './TansactionLogTables/TagTables';
import NoteTables from './TansactionLogTables/NoteTables';
import AttachmentTables from './TansactionLogTables/AttachmentTables';

const DynamicAccordion = ({allTablesData}) => {
  const [accordionData, setAccordionData] = React.useState([
    {id: 1, title: 'Work Orders', content: allTablesData.Work_orders},
    {id: 2, title: 'Tags', content: allTablesData.Tags},
    {id: 3, title: 'Equipements', content: []},
    {id: 4, title: 'Customers', content: []},
    {id: 5, title: 'Attachments', content: allTablesData.Attachments},
    {id: 6, title: 'Notes', content: allTablesData.Notes},
    // Add more accordion items as needed
  ]);

  const [expandedId, setExpandedId] = React.useState(null);

  const toggleAccordion = id => {
    setExpandedId(prevId => (prevId === id ? null : id));
  };

  return (
    <View style={styles.container}>
      {accordionData.map(item => (
        <Collapse
          key={item.id}
          isExpanded={expandedId === item.id}
          onToggle={() => toggleAccordion(item.id)}>
          <CollapseHeader>
            <TouchableOpacity
              onPress={() => toggleAccordion(item.id)}
              style={styles.collapseHeaderView}>
              <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
                <View style={styles.contactView}>
                  <View style={styles.collpaseHedView}>
                    <Text style={styles.headerTextStyle}>{item.title}</Text>
                    <Icon
                      name={
                        expandedId !== item.id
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
            {item.title === 'Work Orders' && (
              <WorkOrderTables context={item.content} />
            )}
            {item.title === 'Tags' && <TagTables context={item.content} />}
            {item.title === 'Notes' && <NoteTables context={item.content} />}
            {item.title === 'Attachments' && (
              <AttachmentTables context={item.content} />
            )}
          </CollapseBody>
        </Collapse>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  collpaseHedView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    marginLeft: 5,
  },
  container: {
    flex: 1,
    padding: 5,
  },
  body: {
    padding: 5,
    backgroundColor: '#ecf0f1',
  },
  collapseHeaderView: {
    marginTop: 5,
    justifyContent: 'center',
  },
  headerTextStyle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.MEDIUM,
    color: Colors.blue,
    paddingLeft: paddingValues.PADDING_5,
    marginTop: 1,
  },
});

export default DynamicAccordion;
