import {ActivityIndicator, View} from 'react-native';
import React from 'react';
import {SMALL} from '../../../utils/constants';
import Colors from '../../../utils/Colors';

const WorkflowSaveLoader = () => {
  return (
    <View style={{marginTop: 2}}>
      <ActivityIndicator size={SMALL} color={Colors.blue7} />
    </View>
  );
};

export default WorkflowSaveLoader;
