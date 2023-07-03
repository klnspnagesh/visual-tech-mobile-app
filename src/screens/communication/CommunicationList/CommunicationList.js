import {View, SectionList} from 'react-native';
import React from 'react';
import CommunicationRenderItem from './CommunicationRenderItem';
import CustomText from '../../../components/atoms/CustomText';
import {CommunicationListStyles} from './CommunicationListStyles';

const CommunicationList = ({conversations, params, navigation, token}) => {
  const renderHeader = ({section}) => {
    return (
      <CustomText
        txtStyle={CommunicationListStyles.headerStyle}
        text={section.title}
      />
    );
  };

  return (
    <View>
      {console.log(conversations)}
      <SectionList
        sections={conversations}
        keyExtractor={item => item.sid}
        renderSectionHeader={renderHeader}
        renderItem={({item}) => (
          <CommunicationRenderItem
            token={token}
            navigation={navigation}
            item={item}
          />
        )}
      />
    </View>
  );
};

export default CommunicationList;
