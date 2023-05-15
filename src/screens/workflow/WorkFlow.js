import React from 'react';
import {Text, View} from 'react-native';
import WorkorderStyles from './WorkFlowStyles';


const WorkFlow = () => {
  return (
    <View style={WorkorderStyles.mainView}>
      <View>
        <Text>This is work flow</Text>
      </View>
    </View>
  );
};

export default WorkFlow;
