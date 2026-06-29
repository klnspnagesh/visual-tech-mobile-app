import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import { FontsFamily, FontsValues } from '../../../utils/Values';
import { moderateScale, scale } from '../../../utils/Responsive';
import { getWorkFlowFoldersAsync } from '../../../services/WorkflowFolderServices';
import WfWrenchIcon from '../../../assets/Images/WfWrench.svg';
import SubfolderFillIcon from '../../../assets/Images/SubfolderFill.svg';
import Search from '../../workorder/search/Search';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import AddIconSvg from '../../../assets/Images/AddIcon.svg';
import { workflows_test_ids } from '../../../utils/AutomationTestId';
import NetInfo from '@react-native-community/netinfo';
import { getWorkflowFolderData } from '../../../sqlDatabase/LocalDbComponents/DbWorkFlowFolders';
import WorkflowIsOnWorkOrderModal from './WorkflowIsOnWorkOrderModal';

// Icons should not grow much in landscape — cap at 30% above the design size.
const iconSize = (size) => Math.min(moderateScale(size), size * 1.3);

const sortTreeAlphabetically = (items) => {
  const byParent = new Map();
  for (const item of items) {
    const key = item.parentId ?? null;
    if (!byParent.has(key)) byParent.set(key, []);
    byParent.get(key).push(item);
  }
  for (const group of byParent.values()) {
    group.sort((a, b) => {
      const aIsFolder = a.type === 'folder' || a.type === 'subfolder' ? 0 : 1;
      const bIsFolder = b.type === 'folder' || b.type === 'subfolder' ? 0 : 1;
      if (aIsFolder !== bIsFolder) return aIsFolder - bIsFolder;
      return (a.name ?? '').localeCompare(b.name ?? '', undefined, { sensitivity: 'base' });
    });
  }
  const result = [];
  const final = (parentId) => {
    for (const child of (byParent.get(parentId) ?? [])) {
      result.push(child);
      final(child.id);
    }
  };
  final(null);
  return result;
};

// Returns only items whose entire ancestor chain is not collapsed.
const getVisibleItems = (allItems, collapsedFolders) => {
  if (!collapsedFolders.size) return allItems;
  const parentMap = new Map(allItems.map(item => [item.id, item.parentId]));
  return allItems.filter(item => {
    let pid = item.parentId;
    while (pid != null) {
      if (collapsedFolders.has(pid)) return false;
      pid = parentMap.get(pid);
    }
    return true;
  });
};

const BOTTOM_BUTTONS_H = Platform.OS === 'ios' ? 10 : 45;

// Fix (re-render): memoized sub-component — only re-renders when its own props change,
// so toggling one folder does not repaint every visible row.
const FolderRow = React.memo(({ item, indent, isCollapsed, toggleFolder }) => (
  <Pressable
    onPress={() => item.hasChildren && toggleFolder(item.id)}
    // style={[styles.folderRow, { paddingLeft: scale(6) + indent }]}
        style={[styles.folderRow, { paddingLeft: scale(6) }]}
  >
    {item.type === 'subfolder'
      ? <SubfolderFillIcon width={iconSize(16)} height={iconSize(16)} style={styles.rowIcon} />
      : <Icon name="folder-outline" size={iconSize(16)} color={Colors.black} style={styles.rowIcon} />
    }
    <View style={{ flex: 1 }}>
      <Text style={styles.folderName}>{item.name}</Text>
      {!!item.description && (
        <Text style={styles.folderDesc}>{item.description}</Text>
      )}
    </View>
    {item.hasChildren && (
      <Icon
        name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
        size={iconSize(16)}
        // color={Colors.blue_6}
        style={styles.chevronIcon}
      />
    )}
  </Pressable>
));

// Fix (re-render): memoized sub-component — only re-renders when count or handlers change.
const FileRow = React.memo(({ item, indent, count, wfKey, addItem, incrementItem, decrementItem, deleteItem }) => {
  const stepCount = item.step_count ?? 0;
  return (
    <View style={[styles.fileRow, { paddingLeft: scale(12) + indent }]}>
      <View style={styles.fileLeft}>
        <WfWrenchIcon width={24} height={24} style={styles.rowIcon} />
        <View style={styles.fileNameRow}>
          <Text style={styles.fileName}>{item.name}</Text>
          {stepCount > 0 && (
            <Text style={styles.stepLabel}>{`${stepCount} step${stepCount !== 1 ? 's' : ''}`}</Text>
          )}
        </View>
      </View>
      <View style={styles.counterWrapper}>
        {count === 0 ? (
          <Pressable onPress={() => addItem(wfKey)} style={styles.addButton} hitSlop={8}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_add_button}>
            <Icon name="add" size={iconSize(18)} color={Colors.white} 
            />
          </Pressable>
        ) : (
          <View style={styles.counterRow}>
              <Pressable
                accessible={true}
                accessibilityLabel={workflows_test_ids.workflow_trash_icon}
                onPress={() => deleteItem(wfKey)}
                style={styles.trashBtn} hitSlop={8}>
                <Icon name="trash-outline" size={iconSize(15)} color={Colors.black} />
              </Pressable>
            <View style={styles.qtyBox}>
              <Pressable
               accessible={true}
               accessibilityLabel={workflows_test_ids.workflow_decrement}
                onPress={() => decrementItem(wfKey)}
                style={styles.qtyBtn}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              >
                <Icon name="remove" size={iconSize(16)} color={Colors.blue7} />
              </Pressable>
              <Text style={styles.qtyText}>{count}</Text>
              <Pressable
               accessible={true}
               accessibilityLabel={workflows_test_ids. workflow_increment}
                onPress={() => incrementItem(wfKey)}
                style={styles.qtyBtn}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              >
                <Icon name="add" size={iconSize(16)} color={Colors.blue7} />
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
});

const FolderMultiSelectDropdown = React.forwardRef(({ onSelectionChange, onOpenChange, onItemDeleted }, ref) => {
  const { height: windowHeight } = useWindowDimensions();
  const wrapperRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [searchBarHeight, setSearchBarHeight] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [wrapperPageY, setWrapperPageY] = useState(0);
  const [itemCounts, setItemCounts] = useState(new Map());
  const [allItems, setAllItems] = useState([]);
  const [collapsedFolders, setCollapsedFolders] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [additionOrder, setAdditionOrder] = useState([]);
  const [modifiedItems, setModifiedItems] = useState(new Set());
  const [workflowIsOnWorkOrderModalVisible, setWorkflowIsOnWorkOrderModalVisible] = useState(false);
  const [pendingIncrementKey, setPendingIncrementKey] = useState(null);
  const originalCountsRef = useRef(new Map());
  const isSearchFocusedRef = useRef(false);
  const itemCountsRef = useRef(itemCounts);
  itemCountsRef.current = itemCounts; // always latest, no stale closure

  // Fix (re-render): onOpenChange added to deps to avoid stale closure
  useEffect(() => {
    onOpenChange?.(open);
  }, [open, onOpenChange]);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => {
      setKeyboardHeight(e.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const fetchFolders = useCallback(async () => {
    const isConnected = await NetInfo.fetch().then(state => state.isConnected);
    setIsLoading(true);
    if(isConnected) {
      getWorkFlowFoldersAsync()
        .then(data => setAllItems(sortTreeAlphabetically(Array.isArray(data) ? data : [])))
        .catch(() => setAllItems([]))
        .finally(() => setIsLoading(false));
    }else{
      const offlineData = await getWorkflowFolderData();
      setAllItems(sortTreeAlphabetically(offlineData || []));
      setIsLoading(false)
    }
  }, []);

  const effectiveMaxListH = useMemo(() => {
    const dropdownTopY = wrapperPageY + searchBarHeight + scale(4);
    const available = windowHeight - keyboardHeight - dropdownTopY - BOTTOM_BUTTONS_H - scale(8);
    return Math.max(available, scale(80));
  }, [keyboardHeight, wrapperPageY, searchBarHeight, windowHeight]);

  const visibleItems = useMemo(
    () => getVisibleItems(allItems, collapsedFolders),
    [allItems, collapsedFolders],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return visibleItems;
    // When searching, include files inside collapsed folders and also their parent folders
    const matchingItems = allItems.filter(item => item?.name?.toLowerCase()?.includes(q));
    const parentMap = new Map(allItems.map(item => [item.id, item.parentId]));
    const includedIds = new Set();
    for (const item of matchingItems) {
      includedIds.add(item.id);
      let pid = item.parentId;
      while (pid != null) {
        includedIds.add(pid);
        pid = parentMap.get(pid);
      }
    }
    return allItems.filter(item => includedIds.has(item.id));
  }, [visibleItems, allItems, searchQuery]);

  const handleSearchChange = useCallback((text) => {
    setSearchQuery(text);
    setOpen(true);
  }, []);

  const handleOpen = useCallback(() => {
    setOpen(true);
    if (!isLoading && allItems.length === 0) fetchFolders();
  }, [isLoading, allItems.length, fetchFolders]);

  // Fix (re-render): deps array added so handle is not recreated on every render
  useImperativeHandle(ref, () => ({
    removeItem: (id) => {
      const origCur = originalCountsRef.current.get(id) ?? 0;
      if (origCur <= 1) originalCountsRef.current.delete(id);
      else originalCountsRef.current.set(id, origCur - 1);
      setItemCounts(prev => {
        const next = new Map(prev);
        const cur = next.get(id) ?? 0;
        cur <= 1 ? next.delete(id) : next.set(id, cur - 1);
        return next;
      });
    },
    openDropdown: () => {
      setOpen(true);
      if (!isLoading && allItems.length === 0) fetchFolders();
    },
    initializeCounts: (countsMap) => {
      const newMap = countsMap instanceof Map ? new Map(countsMap) : new Map();
      setItemCounts(newMap);
      originalCountsRef.current = new Map(newMap);
    },
    hasUnsavedChanges: () => {
      if (itemCounts.size !== originalCountsRef.current.size) return true;
      for (const [id, count] of itemCounts) {
        if (originalCountsRef.current.get(id) !== count) return true;
      }
      return false;
    },
    discardChanges: () => {
      setItemCounts(new Map(originalCountsRef.current));
      setAdditionOrder([]);
      setModifiedItems(new Set());
      setSearchQuery('');
      setOpen(false);
      Keyboard.dismiss();
    },
  }), [isLoading, allItems.length, fetchFolders, itemCounts, additionOrder, modifiedItems]);

  const handleSave = useCallback(() => {
    originalCountsRef.current = new Map(itemCounts);
    isSearchFocusedRef.current = false;
    Keyboard.dismiss();
    setOpen(false);
    setAdditionOrder([]);
    setModifiedItems(new Set());
    onSelectionChange?.(
      Array.from(itemCounts.entries()).map(([id, count]) => ({ id, count }))
    );
    setSearchQuery('');
  }, [itemCounts, onSelectionChange]);

  const addItem = useCallback(id => {
    setItemCounts(prev => { const next = new Map(prev); next.set(id, 1); return next; });
    setAdditionOrder(prev => [...prev, id]);
  }, []);

  const incrementItem = useCallback(id => {
    setItemCounts(prev => { const next = new Map(prev); next.set(id, (next.get(id) ?? 0) + 1); return next; });
    setModifiedItems(prev => new Set([...prev, id]));
  }, []);

  // The workflow is already on the work order — confirm before adding it again.
  const requestIncrement = useCallback(id => {
    setPendingIncrementKey(id);
    setWorkflowIsOnWorkOrderModalVisible(true);
  }, []);

  const closeWorkflowIsOnWorkOrderModal = useCallback(() => {
    setWorkflowIsOnWorkOrderModalVisible(false);
    setPendingIncrementKey(null);
  }, []);

  const confirmIncrement = useCallback(id => {
    if (id) incrementItem(id);
    setWorkflowIsOnWorkOrderModalVisible(false);
    setPendingIncrementKey(null);
  }, [incrementItem]);

  const decrementItem = useCallback(id => {
    setItemCounts(prev => {
      const next = new Map(prev);
      const cur = next.get(id) ?? 0;
      cur <= 1 ? next.delete(id) : next.set(id, cur - 1);
      return next;
    });
    setModifiedItems(prev => new Set([...prev, id]));
  }, []);

  const deleteItem = useCallback(id => {
    const removedCount = itemCountsRef.current.get(id) ?? 0;
    setItemCounts(prev => {
      const next = new Map(prev);
      next.delete(id);
      return next;
    });
    setModifiedItems(prev => new Set([...prev, id]));
    if (removedCount > 0) onItemDeleted?.(id, removedCount);
  }, [onItemDeleted]);

  const handleRemoveLatest = useCallback(() => {
    setItemCounts(new Map(originalCountsRef.current));
    setAdditionOrder([]);
    setModifiedItems(new Set());
    setSearchQuery('');
    isSearchFocusedRef.current = false;
    Keyboard.dismiss();
    setOpen(prev => !prev);
  }, []);

  const toggleFolder = useCallback(id => {
    setCollapsedFolders(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);


  const renderListItem = useCallback(({ item }) => {
    const isFolder = item?.type === 'folder' || item?.type === 'subfolder';
    const wfKey = `wf_${item.id}`;
    const count = isFolder ? 0 : (itemCounts.get(wfKey) ?? 0);
    const indent = (item.depth ?? 0) * scale(10);

    if (isFolder) {
      return (
        <FolderRow
          item={item}
          indent={indent}
          isCollapsed={collapsedFolders.has(item.id)}
          toggleFolder={toggleFolder}
        />
      );
    }

    return (
      <FileRow
        item={item}
        indent={indent}
        count={count}
        wfKey={wfKey}
        addItem={addItem}
        incrementItem={requestIncrement}
        decrementItem={decrementItem}
        deleteItem={deleteItem}
      />
    );
  }, [itemCounts, collapsedFolders, addItem, requestIncrement, decrementItem, deleteItem, toggleFolder]);

  const measureWrapper = useCallback(() => {
    wrapperRef.current?.measure((_x, _y, _w, _h, _px, pageY) => {
      setWrapperPageY(pageY);
    });
  }, []);


  const handleSearchBarLayout = useCallback(e => {
    setSearchBarHeight(e.nativeEvent.layout.height);
  }, []);

  const handleFocusSearchBarFocus = () => {
    isSearchFocusedRef.current = true;
    handleOpen();
  }

  return (
    <View ref={wrapperRef} onLayout={measureWrapper} style={[styles.wrapper, open && { height: searchBarHeight + scale(4) + effectiveMaxListH + BOTTOM_BUTTONS_H }]}>

      <View
        style={styles.searchRow}
        onLayout={handleSearchBarLayout}
      >
        <View style={styles.searchContainer}>
          <Search
            value={searchQuery}
            width={'100%'}
            onChangeText={handleSearchChange}
            onFocus={handleFocusSearchBarFocus}
            onBlur={() => { isSearchFocusedRef.current = false; }}
            placeholder="Enter Search"
            backgroundColor={Colors.white}
            inputStyle={{
              fontFamily: FontsFamily.SOFIAPROMEDIUM,
              fontSize: 15,
              height: 41,
              // paddingEnd: scale(82),
            }}
            borderWidth={1}
            borderColor={Colors.shadowColor}
            borderBottomWidth={4}
            borderBottomColor={Colors.shadowColor}
            isIconVisible={true}
          />
         
            <View style={styles.searchRightActions} pointerEvents="box-none">
              {(open || additionOrder.length > 0) && (
                <Pressable
                  onPress={handleRemoveLatest}
                  style={[styles.searchActionBtn]}
                  hitSlop={4}
                  testID={workflows_test_ids.workflow_folder_close}
                >
                  <CloseMainIcon width={24} height={24} />
                </Pressable>
              )}

            {open && (itemCounts.size > 0 || additionOrder.length > 0 || modifiedItems.size > 0) && (
              <View style={styles.searchDivider} />
            )}
            {open && (itemCounts.size > 0 || additionOrder.length > 0 || modifiedItems.size > 0) && (
              <Pressable
                onPress={handleSave}
                style={styles.searchActionBtn}
                hitSlop={4}
                testID={workflows_test_ids.workflow_add}
                
              >
                <AddIconSvg width={iconSize(24)} height={24} style={{marginRight:6}}/>
              </Pressable>
            )}
            </View>
          
        </View>
      </View>
      {/* Inline dropdown — always below the input, never affected by keyboard position */}
      {open && (
        <View
          style={[styles.dropdown, { top: searchBarHeight + scale(4) }]}
        >
          <View style={{ height: effectiveMaxListH }}>
            {isLoading ? (
              <View style={styles.emptyContainer}>
                   <ActivityIndicator
                     size="small"
                     color={Colors.blue7}
                     style={styles.loader}
                   />   
              </View>
            ) : (
              <FlashList
                data={filteredItems}
                renderItem={renderListItem}
                keyExtractor={item => String(item.id)}
                estimatedItemSize={scale(44)}
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={true}
                extraData={itemCounts}
                ListEmptyComponent={
                  <View style={styles.emptyContainer}>
                    <Text style={styles.emptyText}>No folders or files found.</Text>
                  </View>
                }
              />
            )}
          </View>
        </View>
      )}
      <WorkflowIsOnWorkOrderModal
        isVisible={workflowIsOnWorkOrderModalVisible}
        onClose={closeWorkflowIsOnWorkOrderModal}
        optinalSelected={pendingIncrementKey}
        handleOptionSelect={confirmIncrement}
      />
    </View>
  );
});

export default FolderMultiSelectDropdown;

const styles = StyleSheet.create({
  wrapper: {
    marginHorizontal: scale(4),
    marginVertical: scale(6),
    zIndex: 999,
  },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    // gap: scale(6),
    // marginHorizontal: scale(2),
  },
  searchContainer: {
    flex: 1,
    position: 'relative',
  },
  searchRightActions: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 4,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchDivider: {
    width: 2,
    height: 40,
    backgroundColor: Colors.shadowColor,
    marginHorizontal: 5,
  },
  searchActionBtn: {
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    padding: scale(3),
  },
  searchActionBtnDisabled: {
    opacity: 0.35,
  },
  dropdown: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 999,
    backgroundColor: Colors.white,
    borderWidth: 1,
    borderColor: 'rgba(200, 200, 210, 0.5)',
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 20,
    overflow: 'hidden',
  },

  emptyContainer: {
    flex:1,
    minHeight: scale(150),
    alignItems: 'center',
    justifyContent:'center',
  },
  emptyText: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: 14,
    color: Colors.gray3,
  },

  // ── Folder row ──
  folderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.gray5,
    marginHorizontal: scale(6),
    marginVertical: scale(2),
    borderRadius: 6,
    paddingVertical: scale(4),
    paddingRight: scale(8),
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  rowIcon: {
    marginRight: scale(8),
  },
  chevronIcon: {
    marginLeft: scale(4),
  },
  folderName: {
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: 14,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  folderDesc: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: scale(10),
    color: Colors.gray2,
    marginTop: scale(1),
  },

  // ── File row ──
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: scale(12),
    paddingVertical: scale(4),
    backgroundColor: Colors.white,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  fileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: scale(8),
  },
  fileNameRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: scale(6),
    flexWrap: 'wrap',
  },
  fileName: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.gray1,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  stepLabel: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 10,
    marginTop: 2,
    backgroundColor: Colors.gray5,
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius:4,
    marginLeft:4
  },

  // ── Counter ──
  counterWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  addButton: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: Colors.blue7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  trashBtn: {
    borderWidth: 1.5,
    borderColor: Colors.blue7,
    borderRadius: 8,
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  qtyBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: Colors.blue7,
    borderRadius: 8,
    backgroundColor: Colors.white,
    minWidth: 80,
  },
  qtyBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 5,
    paddingHorizontal: 2,
  },
  qtyText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize:14,
    color: Colors.black,
    textAlign: 'center',
    minWidth: 15,
  },
  loader: {
  position: 'absolute',
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
  justifyContent: 'center',
  alignItems: 'center',
},
});
