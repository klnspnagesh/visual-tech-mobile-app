import React, {useState} from 'react';
import {
  View,
  Text,
  SectionList,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';

const workflows = [
  {
    id: '1',
    title: 'Workflow 1',
    steps: Array.from({length: 50}, (_, i) => `Step ${i + 1}`),
  },
  {
    id: '2',
    title: 'Workflow 2',
    steps: Array.from({length: 50}, (_, i) => `Step ${i + 10}`),
  },
  {
    id: '3',
    title: 'Workflow 3',
    steps: Array.from({length: 50}, (_, i) => `Step ${i + 10}`),
  }, // Example with 50 steps
];

const WorkFlowDemoView = ({worflowData}) => {
  const [expandedSections, setExpandedSections] = useState({});

  // Toggle expand/collapse
  const toggleSection = id => {
    setExpandedSections(prev => ({
      ...prev,
      [id]: !prev[id], // Toggle state
    }));
  };

  const sections = workflows.map(workflow => ({
    title: workflow?.workflow_name,
    data: expandedSections[workflow?.work_order_workflow_id]
      ? workflow?.Workflows_steps
      : [], // Show steps only if expanded
    id: workflow?.work_order_workflow_id,
  }));

  return (
    <View style={styles.container}>
      <SectionList
        sections={sections}
        keyExtractor={(item, index) => item + index}
        renderItem={({item}) => (
          <View style={styles.stepItem}>
            <Text style={styles.stepText}>{item?.name}</Text>
          </View>
        )}
        renderSectionHeader={({section}) => (
          <TouchableOpacity
            style={styles.header}
            onPress={() => toggleSection(section.id)}>
            <Text style={styles.headerText}>{section.title}</Text>
          </TouchableOpacity>
        )}
        stickySectionHeadersEnabled={true} // Makes headers sticky
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F5F5F5',
    marginTop: 0,
  },
  header: {
    backgroundColor: '#007AFF',
    padding: 15,
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  stepItem: {
    padding: 15,
    borderBottomWidth: 1,
    borderBottomColor: '#ddd',
    backgroundColor: 'white',
  },
  stepText: {
    fontSize: 16,
  },
});

export default WorkFlowDemoView;
