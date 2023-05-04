import React from 'react';
import {View, Text, Alert} from 'react-native';
import Workorderstyles from './WorkorderStyles';

export default function Workorder() {
  return (
    <View style={Workorderstyles.mainView}>
      <Text style={Workorderstyles.textView}>WorkOrder Page</Text>
    </View>
  );
}
