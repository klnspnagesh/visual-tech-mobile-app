import React from 'react';
import {View, Text, StyleSheet} from 'react-native';
import {createShimmerPlaceholder} from 'react-native-shimmer-placeholder';
import LinearGradient from 'react-native-linear-gradient';
import {WINDOWWIDTH} from '../../../utils/constants';

const ShimmerPlaceholder = createShimmerPlaceholder(LinearGradient);

const AddWorkFlowPageSkeleton = () => {
  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <ShimmerPlaceholder style={styles.backIcon} />
        <ShimmerPlaceholder style={styles.title} />
        <ShimmerPlaceholder style={styles.saveIcon} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        <ShimmerPlaceholder style={styles.searchBar} />

        <View style={styles.workflowLists}>
          {/* Workflow List Skeleton */}
          <ShimmerPlaceholder style={styles.workflowItem} />
          <ShimmerPlaceholder style={styles.workflowItem2} />
          <ShimmerPlaceholder style={styles.workflowItem} />
          <ShimmerPlaceholder style={styles.workflowItem3} />
          <ShimmerPlaceholder style={styles.workflowItem} />
          <ShimmerPlaceholder style={styles.workflowItem4} />
          <ShimmerPlaceholder style={styles.workflowItem5} />
          <ShimmerPlaceholder style={styles.workflowItem4} />

          {/* Add more items as needed */}
        </View>

        {/* Selected Workflows */}
        <View style={styles.selectedWorkflows}>
          {/* Selected Workflow Item Skeleton */}
          <ShimmerPlaceholder style={styles.selectedWorkflowItem} />
          <ShimmerPlaceholder style={styles.selectedWorkflowItem} />
          <ShimmerPlaceholder style={styles.selectedWorkflowItem} />
          <ShimmerPlaceholder style={styles.selectedWorkflowItem} />
          <ShimmerPlaceholder style={styles.selectedWorkflowItem} />
          {/* Add more items as needed */}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'white',
    padding: 10,
    height: '100%',
    width: '100%',
  },
  header: {
    height: '5%',
    marginBottom: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backIcon: {
    width: 20,
    height: 30,
    borderRadius: 5,
    marginRight: 10,
  },
  title: {
    flex: 1,
    height: 30,
    borderRadius: 5,
    marginRight: 10,
  },
  saveIcon: {
    width: 20,
    height: 30,
    borderRadius: 5,
  },
  content: {
    flex: 1,
  },
  searchBar: {
    marginTop: 17,
    height: 35,
    width: (WINDOWWIDTH * 95) / 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 20,
  },
  workflowLists: {
    marginBottom: 20,
  },
  workflowItem: {
    height: 30,
    width: (WINDOWWIDTH * 76) / 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 10,
  },
  workflowItem2: {
    height: 30,
    width: (WINDOWWIDTH * 70) / 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 10,
  },
  workflowItem3: {
    height: 30,
    width: (WINDOWWIDTH * 45) / 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 10,
  },
  workflowItem4: {
    height: 30,
    width: (WINDOWWIDTH * 65) / 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 10,
  },
  workflowItem5: {
    height: 30,
    width: (WINDOWWIDTH * 55) / 100,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 10,
  },
  selectedWorkflows: {
    flex: 1,
  },
  selectedWorkflowItem: {
    height: 50,
    backgroundColor: '#E0E0E0',
    borderRadius: 5,
    marginBottom: 10,
    width: (WINDOWWIDTH * 95) / 100,
  },
});

export default AddWorkFlowPageSkeleton;
