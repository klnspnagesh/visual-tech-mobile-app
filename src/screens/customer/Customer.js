import React from 'react';
import {Text, View} from 'react-native';
import CustomerStyles from '../../screens/customer/CustomerStyles';
import Strings from '../../utils/Strings';

const Customer = () => {
  return (
    <View>
      <Text style={CustomerStyles.header1}>{Strings.HI}</Text>
    </View>
  );
};

export default Customer;
