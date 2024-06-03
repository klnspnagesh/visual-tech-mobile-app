import {View, SectionList} from 'react-native';
import React from 'react';
import CommunicationRenderItem from './CommunicationRenderItem';
import CustomText from '../../../components/atoms/CustomText';
import {CommunicationListStyles} from './CommunicationListStyles';
import {COM_TAB} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';

const CommunicationList = React.memo(
  ({conversations, params, navigation, token}) => {
    const {fontSize, iconSize} = useFontSize();

    const renderHeader = ({section}) => {
      return (
        <CustomText
          txtStyle={CommunicationListStyles.headerStyle(fontSize)}
          text={section.title}
        />
      );
    };

    return (
      <View>
        <SectionList
          sections={conversations}
          initialNumToRender={5}
          keyExtractor={item => item.sid}
          renderSectionHeader={renderHeader}
          renderItem={({item}) => (
            <CommunicationRenderItem
              token={token}
              navigation={navigation}
              item={item}
              page={COM_TAB}
            />
          )}
        />
      </View>
    );
  },
);

export default CommunicationList;
