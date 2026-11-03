import React from 'react';
import {  FlatList } from 'react-native';
import { MessageListLoader } from './SkeletonLoader';

const data = Array.from({ length: 10 }, (_, index) => ({ key: String(index) }));

// Pass scrollEnabled={false} when rendering inside a ScrollView, so the list
// doesn't nest a second vertical scroller (and trigger RN's nesting warning).
const WorkOrderSkeleton = ({ scrollEnabled }) => {
  return (
    <FlatList
      data={data}
      scrollEnabled={scrollEnabled}
      renderItem={({ item }) => <MessageListLoader />}
      keyExtractor={(item) => item.key}
    />
  );
};

export default WorkOrderSkeleton;
