import React from 'react';
import {View, Text, Pressable} from 'react-native';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import FilterIcon from '../../../assets/Images/Filter.svg';
import {GlobalSearchStyles as styles} from './GlobalSearchStyles';
import {global_search_test_ids} from '../../../utils/AutomationTestId';

const GlobalSearchHeader = React.memo(
  ({navigation, onFilterPress, isFilterActive, onLayout, onTitlePress}) => {
    const {fontSize} = useFontSize();
    return (
      <View style={styles.headerWrapper} onLayout={onLayout}>
        <View style={styles.headerRow}>
          <Pressable
            testID={global_search_test_ids.global_search_back_button}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_back_button}
            onPress={() => navigation.goBack()}
            style={styles.backButton}>
            <ArrowIcon width={26} height={26} />
          </Pressable>
          <Pressable
            testID={global_search_test_ids.global_search_header_title}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_header_title}
            style={styles.headerTitleWrapper}
            onPress={onTitlePress}>
            <Text style={styles.headerTitle(fontSize)}>Global Search</Text>
          </Pressable>
          <Pressable
            testID={global_search_test_ids.global_search_filter_button}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_filter_button}
            onPress={onFilterPress}
            style={styles.filterButton}
            hitSlop={8}>
            <FilterIcon
              width={22}
              height={22}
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
