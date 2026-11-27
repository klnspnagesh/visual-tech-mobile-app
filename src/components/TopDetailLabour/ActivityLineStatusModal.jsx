import React, { useEffect, useMemo, useState } from 'react';
import {
  Modal,
  View,
  Text,
  // TextInput, // used by the commented-out search bar
  Pressable,
  FlatList,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
// import Icon from 'react-native-vector-icons/MaterialIcons'; // used only by commented-out code
import Colors from '../../utils/Colors';
import { theme } from '../../theme';
import { Varaitions } from '../../utils/constants';
import { SearchDimensions, scaleIconBox } from '../../utils/Values';
import Strings from '../../utils/Strings';
import Search from '../../screens/workorder/search/Search';
import { HandleModeChange } from '../../utils/OrientationChange';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import { labor_test_ids } from '../../utils/AutomationTestId';
import { getWoStatusIcon } from '../../utils/WoStatusIcons';
import { useFontSize } from '../FontSizeContext';

// Diameter of the grey circle behind each status icon (unscaled)
const STATUS_ICON_CIRCLE = 52;
// Status tiles per row, icon above the name, as on the web
const STATUS_COLUMNS = 3;

/**
 * Searchable list of activity line statuses.
 *
 * statuses:      every status the division allows (default_statuses)
 * currentStatus: left out of the list, since picking it changes nothing
 * onSelect:      called with the picked status; the modal closes itself
 */
const ActivityLineStatusModal = ({
  visible,
  onClose,
  onSelect,
  statuses = [],
  currentStatus,
  // getStatusIcon, // per-status icon no longer shown
}) => {
  const iconSizeValue = theme.iconSize.px22;
  // Re-renders on a size-setting change so the icon circles (scaleIconBox) track their icons
  const { iconPercent } = useFontSize();
  const insets = useSafeAreaInsets();
  const orientation = HandleModeChange();
  const [searchText, setSearchText] = useState('');

  // Start every opening with an empty search
  useEffect(() => {
    if (visible) setSearchText('');
  }, [visible]);

  const filteredStatuses = useMemo(() => {
    const query = searchText.trim().toLowerCase();
    return statuses.filter(
      status =>
        status !== currentStatus &&
        (!query || String(status).toLowerCase().includes(query)),
    );
  }, [statuses, currentStatus, searchText]);

  const handleSelect = status => {
    onSelect?.(status);
    onClose?.();
  };

  const renderItem = ({ item }) => {
    const { Icon: StatusIcon, color: statusIconColor } = getWoStatusIcon(item);
    return (
      <Pressable
        testID={labor_test_ids.labor_change_status_option(item)}
        accessible={true}
        accessibilityLabel={labor_test_ids.labor_change_status_option(item)}
        onPress={() => handleSelect(item)}
        style={({ pressed }) => [styles.tile, pressed && styles.itemPressed]}>
        {/* Replaced by the wo_status_icons SVGs
        <Icon name={getStatusIcon?.(item) || 'label-outline'} size={20} color={Colors.black3} />
        */}
        <View style={styles.statusIconCircle(STATUS_ICON_CIRCLE)}>
          <StatusIcon width={theme.iconSize.base} height={theme.iconSize.base} color={statusIconColor} />
        </View>
        {/* One status per row, icon left of the text; replaced by the 3-column tiles
        <Text style={styles.itemText}>{item}</Text>
        */}
        <Text style={styles.tileText} numberOfLines={2}>{item}</Text>
      </Pressable>
    );
  };

  return (
    <Modal
      key={orientation}
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'translate-with-padding'}
        style={[styles.keyboardWrapper, { paddingTop: insets.top }]}
      >
        <View style={styles.overlay}>
          <Pressable
            style={StyleSheet.absoluteFillObject}
            accessible={false}
            onPress={onClose}
          />

          <View
            style={styles.container(orientation)}
            testID={labor_test_ids.labor_activity_status_modal}
            accessibilityLabel={labor_test_ids.labor_activity_status_modal}
          >
            {/* ===== Header ===== */}
            <View style={styles.header}>
              <Text style={styles.headerTitle}>Change Activity Status</Text>
              <Pressable
                testID={labor_test_ids.labor_activity_status_modal_close}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_activity_status_modal_close}
                onPress={onClose}
                hitSlop={10}>
                <CloseIcon width={iconSizeValue} height={iconSizeValue} />
              </Pressable>
            </View>

            {!!currentStatus && (
              <Text style={styles.currentText} numberOfLines={2}>
                Current : <Text style={styles.currentValue}>{currentStatus}</Text>
              </Text>
            )}

            {/* ===== Search ===== */}
            <Search
              onChangeText={setSearchText}
              placeholder={Strings.SEARCH}
              value={searchText}
              borderWidth={1}
              borderColor={Colors.gray4}
              width={SearchDimensions.WIDTH100}
              height={SearchDimensions.HEIGHT}
              backgroundColor={Colors.white}
              inputStyle={styles.searchInputStyle}
              containerStyle={styles.searchContainer}
              borderBottomWidth={4}
              borderBottomColor={Colors.shadowColor}
              isIconVisible={true}
              automationTestId={labor_test_ids.labor_activity_status_search}
            />
            {/* Replaced by the shared Search component
            <View style={styles.searchBar}>
              <Icon name="search" size={20} color={Colors.black3} />
              <TextInput
                testID={labor_test_ids.labor_activity_status_search}
                accessibilityLabel={labor_test_ids.labor_activity_status_search}
                value={searchText}
                onChangeText={setSearchText}
                placeholder="Search status"
                placeholderTextColor="#999"
                style={styles.searchInput}
                autoCorrect={false}
                autoCapitalize="none"
                returnKeyType="search"
              />
              {!!searchText && (
                <Pressable
                  testID={labor_test_ids.labor_activity_status_search_clear}
                  accessible={true}
                  accessibilityLabel={labor_test_ids.labor_activity_status_search_clear}
                  onPress={() => setSearchText('')}
                  hitSlop={10}>
                  <Icon name="close" size={18} color={Colors.black3} />
                </Pressable>
              )}
            </View>
            */}

            <FlatList
              data={filteredStatuses}
              keyExtractor={(item, index) => `${item}_${index}`}
              renderItem={renderItem}
              // re-render the tiles when the icon setting changes (scaleIconBox)
              extraData={iconPercent}
              numColumns={STATUS_COLUMNS}
              keyboardShouldPersistTaps="handled"
              style={styles.list}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No statuses found</Text>
              }
            />
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

export default ActivityLineStatusModal;

const styles = StyleSheet.create({
  keyboardWrapper: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 12,
  },
  container: orientation => ({
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '100%',
    maxWidth: 480,
    alignSelf: 'center',
    backgroundColor: Colors.white,
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 16,
    maxHeight: '70%',
  }),
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  headerTitle: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
    color: Colors.black3,
  },
  currentText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 8,
  },
  currentValue: {
    color: '#2F80ED',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 10,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  searchInputStyle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    height: 42,
    marginTop: 2,
  },
  searchContainer: {
    marginBottom: 8,
  },
  list: {
    flexGrow: 0,
    flexShrink: 1,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  // Round grey backdrop behind each status icon; the box is scaled with the icon setting
  statusIconCircle: size => {
    const box = scaleIconBox(size);
    return {
      width: box,
      height: box,
      borderRadius: box / 2,
      backgroundColor: Colors.woStatusIconBg,
      alignItems: 'center',
      justifyContent: 'center',
    };
  },
  itemPressed: {
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  itemText: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
    color: Colors.black3,
  },
  // Fixed share of the row (not flex: 1) so a short last row keeps tile widths
  tile: {
    width: `${100 / STATUS_COLUMNS}%`,
    alignItems: 'center',
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 4,
    borderRadius: 8,
  },
  tileText: {
    textAlign: 'center',
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  emptyText: {
    textAlign: 'center',
    paddingVertical: 16,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: '#999',
  },
});
