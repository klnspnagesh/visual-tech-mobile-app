import React from 'react';
import {Text, View} from 'react-native';
import WorkorderStyles from './WorkFlowStyles';
import Strings from '../../utils/Strings';


const WorkFlow = () => {
  return (
    <View style={WorkorderStyles.mainView}>
      <View>
        <Text>{Strings.hi}</Text>
      </View>
    </View>
  );
};

export default WorkFlow;
