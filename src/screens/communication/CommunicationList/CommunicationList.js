import {View, SectionList} from 'react-native';
import React from 'react';
import CommunicationRenderItem from './CommunicationRenderItem';
import CustomText from '../../../components/atoms/CustomText';
import {CommunicationListStyles} from './CommunicationListStyles';
import {COM_TAB} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {COMMUNICATION_TOUR_ID} from '../CommunicationWalkthrough';

const CommunicationList = React.memo(
  ({conversations, params, navigation, token}) => {
    const {fontSize} = useFontSize();
    const dayTourRef = useWalkthroughTarget(COMMUNICATION_TOUR_ID, 'day');

    // Only the first day's header is the tour target; the wrapper is a plain
    // block in the list's column, so it doesn't move the header.
    const renderHeader = ({section}) => {
      const header = (
        <CustomText
          txtStyle={CommunicationListStyles.headerStyle(fontSize)}
          text={section.title}
        />
      );
      if (section !== conversations?.[0]) return header;
      return (
        <View ref={dayTourRef} collapsable={false}>
          {header}
        </View>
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
