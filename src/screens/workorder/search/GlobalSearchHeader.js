import React from 'react';
import {theme} from '../../../theme';
import {View, Text, Pressable} from 'react-native';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import FilterIcon from '../../../assets/Images/Filter.svg';
import {GlobalSearchStyles as styles} from './GlobalSearchStyles';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {GLOBAL_SEARCH_TOUR_ID} from './GlobalSearchWalkthrough';

const GlobalSearchHeader = React.memo(
  ({navigation, onFilterPress, isFilterActive, onLayout, onTitlePress}) => {
    const {fontSize} = useFontSize();
    const titleTourRef = useWalkthroughTarget(GLOBAL_SEARCH_TOUR_ID, 'title');
    const filterTourRef = useWalkthroughTarget(GLOBAL_SEARCH_TOUR_ID, 'filter');
    return (
      <View style={styles.headerWrapper} onLayout={onLayout}>
        <View style={styles.headerRow}>
          <Pressable
            testID={global_search_test_ids.global_search_back_button}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_back_button}
            onPress={() => navigation.goBack()}
            style={styles.backButton}>
            <ArrowIcon width={theme.iconSize.px26} height={theme.iconSize.px26} />
          </Pressable>
          <Pressable
            ref={titleTourRef}
            testID={global_search_test_ids.global_search_header_title}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_header_title}
            style={styles.headerTitleWrapper}
            onPress={onTitlePress}>
            <Text
              style={styles.headerTitle(fontSize)}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              Global Search
            </Text>
          </Pressable>
          <Pressable
            ref={filterTourRef}
            testID={global_search_test_ids.global_search_filter_button}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_filter_button}
            onPress={onFilterPress}
            style={styles.filterButton}
            hitSlop={8}>
            <FilterIcon
              width={theme.iconSize.px22}
              height={theme.iconSize.px22}
              color={isFilterActive ? Colors.blue7 : Colors.black3}
            />
          </Pressable>
        </View>
        <View style={styles.divider} />
      </View>
    );
  },
);

export default GlobalSearchHeader;
