import React from 'react';
import {Text, View} from 'react-native';
import WorkFlowStyles from '../../screens/workflow/WorkFlowStyles';

const WorkFlow = ({navigation}) => {
  return (
    <View style={WorkFlowStyles.listPageMainView}>
      <View>
        <Text style={WorkFlowStyles.header1}>This is work flow</Text>
      </View>
    </View>
  );
};

export default WorkFlow;
