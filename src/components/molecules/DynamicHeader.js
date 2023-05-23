import React from 'react';
import { View, Text } from 'react-native';
import { useRoute } from '@react-navigation/native';

const DynamicHeader = () => {
  const route = useRoute();

  // Get the active tab name from the current route
  const activeTab = route.name || '';

  // Your header component JSX goes here
  return (
    <View>
      <Text>{activeTab}</Text>
    </View>
  );
};

export default DynamicHeader;
