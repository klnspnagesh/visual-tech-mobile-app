import React, { memo, useCallback, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TextInput,
  Pressable,
  useWindowDimensions,
} from 'react-native';
// import Icon from 'react-native-vector-icons/Ionicons';
import { Checkbox } from 'react-native-paper';
import { scale, isTablet, responsiveFont } from '../../utils/Responsive';
import CartItemCounter from '../../components/CartItemCounter';
import { FontsFamily } from '../../utils/Values';
import { partsCostMethod } from '../../utils/constants';
import Colors from '../../utils/Colors';

const PART_WIDTH = scale(110);
const DESC_WIDTH = scale(200);
const CART_COL_WIDTH = isTablet() ? 170 : scale(130);
const HEADER_HEIGHT = 40;
const ROW_HEIGHT = isTablet() ? scale(40) : 60;

const PartsTableView = ({
  data = [],
  RegistrycartCounter = {},
  handleIncrement,
  handleDecrement,
  handleAddPress,
  handleManualChange,
  onDeletePress,
  editingPartNumber,
  setEditingPartNumber,
  navigateToPartsDetails,
  counterKeyField = 'part_number',
  hasSearched,
  isSearching,
  screenName,
  onSerialCheck,
  partSerialChecksApiData,
  onEditCost,
}) => {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const descWidth = isLandscape ? width * 0.6 : DESC_WIDTH;

  const headerScrollRef = useRef(null);
  const contentScrollRef = useRef(null);

  const [rowHeights, setRowHeights] = useState({});
  const [serialRowHeights, setSerialRowHeights] = useState({});
  const [expandedPart, setExpandedPart] = useState(null);

  const toggleExpand = useCallback((key) => {
    setExpandedPart(prev => (prev === key ? null : key));
  }, []);

  const handleRowLayout = useCallback((key, height) => {
    setRowHeights(prev => {
      if (prev[key] === height) return prev;
      return { ...prev, [key]: height };
    });
  }, []);

  const handleContentScroll = useCallback((event) => {
    const x = event.nativeEvent.contentOffset.x;
    headerScrollRef.current?.scrollTo({ x, animated: false });
  }, []);

  const handleSerialRowLayout = useCallback((partKey, serialKey, h) => {
    setSerialRowHeights(prev => {
      if (prev[partKey]?.[serialKey] === h) return prev;
      return { ...prev, [partKey]: { ...(prev[partKey] ?? {}), [serialKey]: h } };
    });
  }, []);

  const renderSerialRows = (item) => {
    const serialId = item?.[counterKeyField];
    return (
      <View style={styles.serialContainer}>
        {item.data.map((serialItem, si) => {
          const isLastSerial = si === item.data.length - 1;
          const serialKey = serialItem.serialNo ?? si;
          const editCostVal =
            partSerialChecksApiData?.[serialId]?.[serialItem.serialNo]?.cost ??
            serialItem.edit_cost ?? '';
          const errorMsg =
            partSerialChecksApiData?.[serialId]?.[serialItem.serialNo]?.errorMsg;

          return (
            <View
              key={serialKey}
              style={[!isLastSerial && styles.serialRowBorder]}
              onLayout={(e) => handleSerialRowLayout(item?.[counterKeyField]?.toString(), serialKey, e.nativeEvent.layout.height)}
            >
              <View style={styles.serialRow}>
                <View style={styles.serialContent}>
                  <Text style={styles.serialNo}>{serialItem.serialNo}</Text>
                </View>
              </View>

              {item.cost_method === '7' && (
                <View style={styles.costRow}>
                  <TextInput
                    style={[styles.costInput, !!errorMsg && styles.costInputError]}
                    value={String(editCostVal)}
                    maxLength={10}
                    onChangeText={(cost) => onEditCost?.(cost, serialItem, item)}
                    placeholder="Enter Cost"
                    placeholderTextColor="#bbb"
                    keyboardType="decimal-pad"
                  />
                  <Text style={styles.costLabel}>/ {serialItem.cost}</Text>
                </View>
              )}
              {!!errorMsg && <Text style={styles.costError}>{errorMsg}</Text>}
            </View>
          );
        })}
      </View>
    );
  };

  const safeData = Array.isArray(data) ? data : [];

  return (
    <View style={styles.container}>
      {/* Sticky header — outside the vertical ScrollView so it never scrolls away */}
      <View style={styles.stickyHeaderRow}>
        <ScrollView
          horizontal
          ref={headerScrollRef}
          scrollEnabled={false}
          showsHorizontalScrollIndicator={false}
          style={styles.horizontalScroll}
        >
          <View style={[styles.scrollableHeader, { height: HEADER_HEIGHT }]}>
            <Text style={styles.headerPart}>Part Number</Text>
            <Text style={[styles.headerDesc, { width: descWidth }]}>Description</Text>
          </View>
        </ScrollView>
        <View style={[styles.cartHeaderCell, { height: HEADER_HEIGHT }]}>
          <Text style={styles.cartHeaderText}>Cart</Text>
        </View>
      </View>

      {/* Outer vertical ScrollView — handles up/down scrolling for the entire table */}
      <ScrollView
        style={styles.verticalScroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {safeData.length === 0 && !isSearching && (
          <Text style={styles.emptyText}>
            {screenName === 'Registry'
              ? 'No cart items'
              : !hasSearched
              ? 'Please search a part number'
              : 'No Parts Found'}
          </Text>
        )}
        <View style={styles.tableWrapper}>

          {/* LEFT: horizontal ScrollView for scrollable columns */}
          <ScrollView
            horizontal
            ref={contentScrollRef}
            onScroll={handleContentScroll}
            scrollEventThrottle={16}
            showsHorizontalScrollIndicator={false}
            nestedScrollEnabled
            style={styles.horizontalScroll}
          >
            <View>
              {/* Rows */}
              {safeData.length > 0 && (
                safeData.map((item, index) => {
                  const key = item?.[counterKeyField]?.toString() ?? String(index);
                  const isSerialPart =
                    partsCostMethod.includes(item?.cost_method) && item?.data?.length > 0;
                  const isLast = index === safeData.length - 1;

                  const isExpanded = expandedPart === key;
                  return (
                    <View
                      key={key}
                      style={[styles.itemContainer, isLast && styles.lastItemContainer]}
                      onLayout={(e) => handleRowLayout(key, e.nativeEvent.layout.height)}
                    >
                      {isSerialPart ? (
                        <Pressable style={styles.rowContent} onPress={() => toggleExpand(key)}>
                          <Text style={styles.chevron}>{isExpanded ? '▲' : '▼'}</Text>
                          <Text style={styles.partNumber}>{item?.part_number}</Text>
                          <Text
                            style={[styles.description, { width: descWidth }]}
                            onPress={() => navigateToPartsDetails?.(item)}
                          >
                            {item?.description}
                          </Text>
                        </Pressable>
                      ) : (
                        <View style={styles.rowContent}>
                          <Text style={styles.partNumber}>{item?.part_number}</Text>
                          <Text
                            style={[styles.description, { width: descWidth }]}
                            onPress={() => navigateToPartsDetails?.(item)}
                          >
                            {item?.description}
                          </Text>
                        </View>
                      )}
                      {isSerialPart && isExpanded && renderSerialRows(item)}
                    </View>
                  );
                })
              )}
            </View>
          </ScrollView>

          {/* RIGHT: sticky cart column — never scrolls horizontally */}
          <View style={[styles.cartSection, safeData.length === 0 && { borderLeftWidth: 0 }]}>
            {safeData.map((item, index) => {
              const key = item?.[counterKeyField]?.toString() ?? String(index);
              const counterKey = item?.[counterKeyField];
              const qty = RegistrycartCounter?.[counterKey]?.count || 0;
              const isSerialPart =
                partsCostMethod.includes(item?.cost_method) && item?.data?.length > 0;
              const cellHeight = rowHeights[key];
              const isLast = index === safeData.length - 1;

              if (isSerialPart) {
                const partSerialHeights = serialRowHeights[key] ?? {};
                const isExpanded = expandedPart === key;
                return (
                  <View
                    key={key}
                    style={[
                      styles.cartCell,
                      styles.serialCartCell,
                      { height: cellHeight ?? ROW_HEIGHT },
                      isLast && styles.lastCartCell,
                    ]}
                  >
                    <View style={[{ height: ROW_HEIGHT }, styles.serialHeaderCartCell]}>
                      <CartItemCounter
                        handleAddPress={handleAddPress}
                        handleDecrement={handleDecrement}
                        handleIncrement={handleIncrement}
                        handleManualChange={handleManualChange}
                        onDeletePress={onDeletePress}
                        value={qty}
                        item={item}
                        setEditingPartNumber={setEditingPartNumber}
                        editingPartNumber={editingPartNumber}
                        containerStyle={styles.counterContainer}
                        floatingStyle={styles.counterFloating}
                        vertical
                        disable
                      />
                    </View>
                    {isExpanded && item.data.map((serialItem, si) => {
                      const serialKey = serialItem.serialNo ?? si;
                      const itemH = partSerialHeights[serialKey];
                      return (
                        <View
                          key={serialKey}
                          style={[
                            styles.serialCheckboxRow,
                            itemH ? { height: itemH } : undefined,
                            si < item.data.length - 1 && styles.serialCheckboxRowBorder,
                          ]}
                        >
                          <View style={styles.checkboxWrapper}>
                            <Checkbox
                              color={Colors.blue7}
                              uncheckedColor="#dcdcdc"
                              status={serialItem.matched ? 'checked' : 'unchecked'}
                              onPress={() => onSerialCheck?.(serialItem, counterKey, item.cost_method, item.description)}
                            />
                          </View>
                        </View>
                      );
                    })}
                  </View>
                );
              }

              return (
                <View
                  key={key}
                  style={[
                    styles.cartCell,
                    { height: cellHeight ?? ROW_HEIGHT },
                    isLast && styles.lastCartCell,
                  ]}
                >
                  <CartItemCounter
                    handleAddPress={handleAddPress}
                    handleDecrement={handleDecrement}
                    handleIncrement={handleIncrement}
                    handleManualChange={handleManualChange}
                    onDeletePress={onDeletePress}
                    value={qty}
                    item={item}
                    setEditingPartNumber={setEditingPartNumber}
                    editingPartNumber={editingPartNumber}
                    containerStyle={styles.counterContainer}
                    floatingStyle={styles.counterFloating}
                    vertical
                    isSerialPart={false}
                    onSerialCheck={onSerialCheck}
                    partNumber={item.part_number}
                    costMethod={item.cost_method}
                    description={item.description}
                  />
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default memo(PartsTableView);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    margin: scale(8),
    borderWidth: 1,
    borderRadius: 8,
    borderColor: '#ccc',
    overflow: 'hidden',
  },

  stickyHeaderRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#ccc',
  },

  verticalScroll: {
    flex: 1,
  },

  tableWrapper: {
    flexDirection: 'row',
  },

  // Left: horizontal scroll area
  horizontalScroll: {
    flex: 1,
  },

  scrollableHeader: {
    flexDirection: 'row',
    backgroundColor: '#f2f2f2',
    alignItems: 'center',
    paddingHorizontal: scale(10),
  },

  headerPart: {
    width: PART_WIDTH,
    fontWeight: '600',
    fontSize: 14,
  },

  headerDesc: {
    width: DESC_WIDTH,
    fontWeight: '600',
    fontSize: 14,
  },

  itemContainer: {
    borderTopWidth: 1,
    borderColor: '#eee',
  },

  lastItemContainer: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  rowContent: {
    flexDirection: 'row',
    alignItems: 'center',
    height: ROW_HEIGHT,
    paddingHorizontal: scale(10),
  },

  partNumber: {
    width: PART_WIDTH,
    fontSize: 14,
  },

  description: {
    width: DESC_WIDTH,
    fontSize: 14,
    color: '#1a73e8',
    textDecorationLine: 'underline',
  },

  // Right: sticky cart column
  cartSection: {
    width: CART_COL_WIDTH,
    backgroundColor: '#fff',
    borderLeftWidth: 1,
    borderLeftColor: '#ccc',
  },

  cartHeaderCell: {
    backgroundColor: '#f2f2f2',
    justifyContent: 'center',
    alignItems: 'center',
    width: CART_COL_WIDTH,
  },

  cartHeaderText: {
    fontWeight: '600',
    fontSize: 14,
  },

  cartCell: {
    borderTopWidth: 1,
    borderTopColor: '#eee',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: scale(5),
    paddingVertical: scale(10),
  },

  serialCartCell: {
    justifyContent: 'flex-start',
    alignItems: 'center',
    paddingVertical: 0,
  },

  serialHeaderCartCell: {
    justifyContent: 'center',
    alignItems: 'center',
  },

  serialCheckboxRow: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },

  serialCheckboxRowBorder: {
    // borderBottomWidth:1,
    borderBottomColor: '#c0c0c0',
  },

  checkboxWrapper: {
    transform: [{ scale: 1.5 }],
  },

  lastCartCell: {
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },

  counterContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  counterFloating: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
    width: CART_COL_WIDTH - scale(10),
  },


  chevron: {
    fontSize: 12,
    color: '#888',
    marginLeft: 6,
  },

  serialContainer: {
    marginHorizontal: 4,
    marginBottom: 10,
    overflow: 'hidden',
  },

  serialHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    // backgroundColor: '#f5f5f5',
    // borderBottomWidth: 0.5,
    borderBottomColor: '#ccc',
  },

  serialHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap:7
  },

  serialHeaderText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: isTablet() ? responsiveFont(7.5) : responsiveFont(13),
    color: Colors.black,
  },

  serialRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  serialRowBorder: {
    borderBottomColor: '#c0c0c0',
  },

  serialContent: {
    flex: 1,
    padding: 6,
  },

  serialNo: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222',
  },

  costRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: scale(8),
    paddingVertical: scale(6),
    gap: scale(6),
  },

  costInput: {
    borderWidth: 1,
    borderColor: '#dcdcdc',
    borderRadius: 8,
    fontSize: 16,
    fontWeight: '500',
    color: '#222',
    padding: 6,
    width: scale(100),
  },

  costInputError: {
    borderColor: '#e53935',
  },

  costLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#222',
  },

  costError: {
    fontSize: scale(10),
    color: '#e53935',
    marginTop: scale(2),
    marginLeft: scale(8),
  },

  emptyText: {
    textAlign: 'center',
    marginTop: 20,
    fontSize: 14,
    color: 'black',
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    width: '100%',
  },
});
