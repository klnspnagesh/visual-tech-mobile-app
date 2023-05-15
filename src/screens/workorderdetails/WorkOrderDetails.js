import React from 'react';
import {View, Text} from 'react-native';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import { WoDetailsStyles } from './WoDetailsStyles';

const WorkOrderDetails = () => {
  return (
    <View style={WoDetailsStyles.mainView}>
      <Collapse>
        <CollapseHeader>
          <View>
            <Text>Click here</Text>
          </View>
        </CollapseHeader>
        <CollapseBody>
          <Text>Ta daa!</Text>
        </CollapseBody>
      </Collapse>
    </View>
  );
};
export default WorkOrderDetails;
