import {View, FlatList} from 'react-native';
import React from 'react';
import {DETAILS_PAGE} from '../../utils/constants';
import CommunicationRenderItem from '../communication/CommunicationList/CommunicationRenderItem';

const WOCommunicationList = ({navigation, dataArr}) => {
  return (
    <View>
      <FlatList
        data={dataArr}
        keyExtractor={item => item?.sid?.toString()}
        renderItem={({item}) => (
          <CommunicationRenderItem
            navigation={navigation}
            item={item}
            page={DETAILS_PAGE}
          />
        )}
      />
    </View>
  );
};

export default WOCommunicationList;
