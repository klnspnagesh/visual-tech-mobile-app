import {ActivityIndicator, View} from 'react-native';
import React from 'react';
import {SMALL} from '../../../utils/constants';

const WorkflowSaveLoader = () => {
  return (
    <View style={{marginTop: 2}}>
      <ActivityIndicator size={SMALL} />
    </View>
  );
};

export default WorkflowSaveLoader;
