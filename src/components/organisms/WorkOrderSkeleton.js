import React from 'react';
import {  FlatList } from 'react-native';
import { MessageListLoader } from './SkeletonLoader';

const data = Array.from({ length: 10 }, (_, index) => ({ key: String(index) }));

const WorkOrderSkeleton = () => {
  return (
    <FlatList
      data={data}
      renderItem={({ item }) => <MessageListLoader />}
      keyExtractor={(item) => item.key}
    />
  );
};

export default WorkOrderSkeleton;
