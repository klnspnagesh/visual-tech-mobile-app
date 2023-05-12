
import React from 'react';
import {Text, View, SafeAreaView} from 'react-native';
import CustomerStyles from '../../screens/customer/CustomerStyles';

const Customer = () => {
  return (
    <SafeAreaView>
      <View>
        <Text style={CustomerStyles.header1}>This is Customer info</Text>
      </View>
    </SafeAreaView>
  );
};

export default Customer;
