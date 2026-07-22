import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Pressable,
} from 'react-native';

import Search from '../workorder/search/Search';
import Strings from '../../utils/Strings';
import Colors from '../../utils/Colors';
import { SearchDimensions } from '../../utils/Values';
import { scale } from '../../utils/Responsive';

import ListIcon from '../../assets/Images/RowView.svg';
import GridIcon from '../../assets/Images/TableView.svg';
import FilterIcon from '../../assets/Images/Filter.svg';

import PartsFilterModal from '../../Models/PartsFilterModal';
import { parts_test_ids } from '../../utils/AutomationTestId';

const PartsSearch = ({ partsData, onChangeText, value, viewMode, setViewMode, onFocus, onBlur }) => {
  const [filterVisible, setFilterVisible] = useState(false);

  const openFilter = () => setFilterVisible(true);
  const closeFilter = () => setFilterVisible(false);

  const renderViewToggle = () => (
    <View style={styles.viewToggle}>
      <Pressable
        onPress={() => setViewMode('list')}
        testID={parts_test_ids.parts_list_toggle}
        accessible={true}
        accessibilityLabel={parts_test_ids.parts_list_toggle}
        style={[
          styles.toggleBtn,
          viewMode === 'list' && styles.toggleBtnActive,
        ]}
      >
        <ListIcon width={24} height={24} fill={viewMode === 'list' ? '#1A1A1A' : '#757575'} />
      </Pressable>

      <Pressable
        onPress={() => setViewMode('grid')}
        testID={parts_test_ids.parts_grid_toggle}
        accessible={true}
        accessibilityLabel={parts_test_ids.parts_grid_toggle}
        style={[
          styles.toggleBtn,
          viewMode === 'grid' && styles.toggleBtnActive,
        ]}
      >
        <GridIcon width={24} height={24} fill={viewMode === 'grid' ? '#1A1A1A' : '#757575'} />
      </Pressable>
    </View>
  );

  return (
    <View style={styles.container}>

      {/* List / Grid Toggle */}
      {renderViewToggle()}

      {/* Search */}
      <Search
        onChangeText={onChangeText}
        value={value}
        placeholder={Strings.CatalogSearch}
        borderWidth={1}
        borderColor={Colors.gray4}
        elevation={5}
        height={SearchDimensions.HEIGHT}
        backgroundColor={Colors.white}
        inputStyle={styles.inputStyle}
        containerStyle={styles.searchContainer}
        borderBottomWidth={4}
        borderBottomColor={Colors.shadowColor}
        isIconVisible={true}
        onFocus={onFocus}
        onBlur={onBlur}
        automationTestId={parts_test_ids.parts_search_input}
      />

      {/* Filter */}
      {/* <Pressable style={styles.iconBtn} onPress={openFilter}>
        <FilterIcon width={24} height={24} />
      </Pressable> */}

      {/* Modal */}
      <PartsFilterModal
      
        visible={filterVisible}
        onClose={closeFilter}
        partsData={partsData}
        onApply={(filters) => {
          closeFilter();
        }}
      />
    </View>
  );
};

export default React.memo(PartsSearch);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    paddingVertical: 8,
    backgroundColor: Colors.white,
  },
  viewToggle: {
    flexDirection: 'row',
    backgroundColor: '#e0e0e0',
    borderRadius: 8,
    padding: 3,
    gap: 2,
  },
  toggleBtn: {
    width: 38,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: 'transparent',
  },
  toggleBtnActive: {
    backgroundColor: Colors.white,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.12,
    shadowRadius: 2,
    elevation: 2,
  },
  searchContainer: {
    flex: 1,
    alignSelf: 'center',
  },
  iconBtn: {
    width: 36,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: '#e0e0e0',
    borderRadius: 8,
    backgroundColor: Colors.white,
  },
  inputStyle: {
    fontSize: 14,
    height: 42,
    marginTop: scale(2),
  },
});