import React, { useState } from 'react';
import { View, Text, Pressable, FlatList, StyleSheet } from 'react-native';
import WorkflowIcon from '../../../../assets/Images/WorkflowFilled.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { UserMainHeader } from '../utils/UserMainHeader';
import { user_profile_test_ids } from '../../../../utils/AutomationTestId';

const INITIAL_WORKFLOWS = [
  { id: '1', name: 'Call Type - CAI - Master Form PDF Workflow' },
  { id: '2', name: 'Call Type - TT - Web steps check' },
  { id: '3', name: 'Customer - Acceptance Form' },
  { id: '4', name: 'Work Order Type - WTS - HV322 PDF Workflow' },
  { id: '5', name: 'Widget I' },
];

const UserWorkFlowsScreen = () => {
  const [workflows, setWorkflows] = useState(INITIAL_WORKFLOWS);
  const [expanded, setExpanded] = useState(true);

  const handleAdd = () => {
    console.log('UserWorkFlowsScreen - add workflow pressed');
  };

  const handleDelete = id => setWorkflows(prev => prev.filter(workflow => workflow.id !== id));

  const renderItem = ({ item, index }) => (
    <View style={[styles.row, index === workflows.length - 1 && styles.rowLast]}>
      <Text style={styles.rowText} numberOfLines={1} ellipsizeMode="tail">
        {item.name}
      </Text>
      <Pressable
        onPress={() => handleDelete(item.id)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        style={styles.deleteButton}
        testID={user_profile_test_ids.workflow_delete(item.id)}
        accessible={true}
        accessibilityLabel={user_profile_test_ids.workflow_delete(item.id)}
      >
        <DeleteIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>
      <UserMainHeader
        Icon={WorkflowIcon}
        title="Workflows Automation"
        showAdd
        onAddPress={handleAdd}
        expanded={expanded}
        onToggle={() => setExpanded(v => !v)}
      />

      {expanded && (
        workflows.length ? (
          <View style={styles.listCard}>
            <FlatList
              data={workflows}
              renderItem={renderItem}
              keyExtractor={item => item.id}
              scrollEnabled={false}
            />
          </View>
        ) : (
          <Text style={styles.emptyText}>No workflows have been added yet</Text>
        )
      )}
    </View>
  );
};

export default UserWorkFlowsScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 12,
    paddingTop: 4,
  },
  listCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 10,
    backgroundColor: Colors.white,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray6,
  },
  rowLast: {
    borderBottomWidth: 0,
  },
  rowText: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    marginRight: 12,
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
  deleteButton: {
    flexShrink: 0,
  },
  emptyText: {
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.medium,
    color: Colors.gray5,
    textAlign: 'center',
    marginTop: 24,
  },
});
