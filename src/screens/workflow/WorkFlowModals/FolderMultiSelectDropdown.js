import React, { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  useWindowDimensions,
  TextInput,
  View,
} from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {theme, Surface, buttonPaint, useThemeColors} from '../../../theme';
import { moderateScale, scale } from '../../../utils/Responsive';
import { getWorkFlowFoldersAsync } from '../../../services/WorkflowFolderServices';
import WfWrenchIcon from '../../../assets/Images/WfWrench.svg';
import SubfolderFillIcon from '../../../assets/Images/SubfolderFill.svg';
import Search from '../../workorder/search/Search';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import { workflows_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import useIsConnected from '../../../components/atoms/useIsConnected';
import { getWorkflowFolderData } from '../../../sqlDatabase/LocalDbComponents/DbWorkFlowFolders';
import { getAllowedWorkflowIds } from '../../../sqlDatabase/LocalDbComponents/DbWorkFlows';
import { filterFolderItemsByAllowedIds } from '../workflowTeamFilter';
import WorkflowIsOnWorkOrderModal from './WorkflowIsOnWorkOrderModal';
import AiWorkflowMark, { aiWorkflowName } from '../../../components/AiTroubleshoot/AiWorkflowMark';
import EmptyListView from '../../../components/molecules/EmptyListView';
import Strings from '../../../utils/Strings';
import { scaleIconBox } from '../../../utils/Values';
import { useFontSize } from '../../../components/FontSizeContext';

// Icons should not grow much in landscape — cap at 30% above the design size.
const iconSize = (size) => Math.min(moderateScale(size), size * 1.3);

// Smallest usable list height, in raw px (vertical space must not be width-scaled).
const MIN_LIST_H = 80;

// Cap on copies of one workflow and on distinct workflows selected (fits the 2-digit qty box).
const MAX_WORKFLOW_COUNT = 99;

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

const isFolderItem = item => item?.type === 'folder' || item?.type === 'subfolder';

// Workflows directly inside each folder (subfolder contents are not included).
const getFolderWorkflowCounts = (allItems) => {
  const counts = new Map();
  for (const item of allItems) {
    if (isFolderItem(item) || item.parentId == null) continue;
    counts.set(item.parentId, (counts.get(item.parentId) ?? 0) + 1);
  }
  return counts;
};

// Fix (re-render): memoized sub-component — only re-renders when its own props change,
// so toggling one folder does not repaint every visible row.
const FolderRow = React.memo(({ item, indent, isCollapsed, toggleFolder, workflowCount }) => (
  <Pressable
    testID={workflow_modal_test_ids.workflow_folder_row_toggle(item.id)}
    accessible={true}
    accessibilityLabel={workflow_modal_test_ids.workflow_folder_row_toggle(item.id)}
    onPress={() => item.hasChildren && toggleFolder(item.id)}
    // style={[styles.folderRow, { paddingLeft: scale(6) + indent }]}
        style={[styles.folderRow, { paddingLeft: scale(6) }]}
  >
    {/* A grey group header on the body: its own light surface, dark ink. */}
    <Surface color={Colors.gray5}>
    {item.type === 'subfolder'
      ? <SubfolderFillIcon width={iconSize(16)} height={iconSize(16)} style={styles.rowIcon} />
      : <Icon name="folder-outline" size={iconSize(16)} color={Colors.black} style={styles.rowIcon} />
    }
    {/* Shrinks so the workflow count beside it keeps its place at large text. */}
    <View style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 }}>
      <Text style={styles.folderName}>{item.name}</Text>
      {!!item.description && (
        <Text style={styles.folderDesc}>{item.description}</Text>
      )}
    </View>
    {workflowCount > 0 && (
      <Text
        testID={workflow_modal_test_ids.workflow_folder_row_count(item.id)}
        accessibilityLabel={workflow_modal_test_ids.workflow_folder_row_count(item.id)}
        style={styles.folderCount}
      >
        {`${workflowCount} Workflow${workflowCount !== 1 ? 's' : ''}`}
      </Text>
    )}
    {item.hasChildren && (
      <Icon
        name={isCollapsed ? 'chevron-forward' : 'chevron-down'}
        size={iconSize(16)}
        // color={Colors.blue_6}
        style={styles.chevronIcon}
      />
    )}
    </Surface>
  </Pressable>
));

// Fix (re-render): memoized sub-component — only re-renders when count or handlers change.
const FileRow = React.memo(({ item, indent, count, wfKey, addItem, incrementItem, setCount}) => {
  const stepCount = item.step_count ?? 0;
  // An AI-generated workflow: shown as on the Workflows tab, without "AI:"
  // and with the AI mark.
  const aiName = aiWorkflowName(item.name);
  // The "+" buttons are painted like web's buttons (theme/themeColors
  // buttonPaint): the tenant's button colour with its contrast text, tertiary
  // while pressed. The quantity box is outlined in the button colour.
  const themeColors = useThemeColors();
  // Re-renders on the icon size setting so the round "+" box grows with its
  // glyph instead of clipping it (overflow: hidden).
  useFontSize();
  const addBox = scaleIconBox(scale(26));
  const addBoxSize = { width: addBox, height: addBox, borderRadius: addBox / 2 };
  return (
    // A row is a card: the tenant's body colour, as web (styles.fileRow was white).
    <View style={[styles.fileRow, { paddingLeft: scale(12) + indent, backgroundColor: themeColors.body }]}>
      <View style={styles.fileLeft}>
        <WfWrenchIcon width={theme.iconSize.base} height={theme.iconSize.base} style={styles.rowIcon} />
        <View style={styles.fileNameRow}>
          <Text style={styles.fileName}>{aiName ?? item.name}</Text>
          {aiName != null ? <AiWorkflowMark testID={workflow_modal_test_ids.workflow_folder_file_ai_mark(wfKey)} /> : null}
          {stepCount > 0 && (
            <Text style={styles.stepLabel}>{`${stepCount} step${stepCount !== 1 ? 's' : ''}`}</Text>
          )}
        </View>
      </View>
      <View style={styles.counterWrapper}>
        {count === 0 ? (
          <Pressable onPress={() => addItem(wfKey)} hitSlop={8}
            style={({ pressed }) => [
              styles.addButton,
              addBoxSize,
              { backgroundColor: buttonPaint(themeColors, pressed).fill },
            ]}
            testID={workflow_modal_test_ids.workflow_folder_file_add(wfKey)}
            accessible={true}
            accessibilityLabel={workflow_modal_test_ids.workflow_folder_file_add(wfKey)}>
            {({ pressed }) => (
              <Surface color={buttonPaint(themeColors, pressed).fill}>
                <Icon name="add" size={iconSize(16)} color={buttonPaint(themeColors, pressed).text}
                // color={Colors.white}
                />
              </Surface>
            )}
          </Pressable>
        ) : (
          <View style={styles.counterRow}>
            <View style={[styles.qtyBox, { borderColor: themeColors.header }]}>
              <TextInput
                testID={workflow_modal_test_ids.workflow_folder_file_qty_input(wfKey)}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_folder_file_qty_input(wfKey)}
                style={styles.qtyText}
                value={String(count)}
                keyboardType="numeric"
                selectTextOnFocus
                maxLength={2}
                onChangeText={(text) => setCount(wfKey, text)}
              />

              <Pressable
               testID={workflow_modal_test_ids.workflow_folder_file_increment(wfKey)}
               accessible={true}
               accessibilityLabel={workflow_modal_test_ids.workflow_folder_file_increment(wfKey)}
                onPress={() => incrementItem(wfKey)}
                // Filled with the button colour, so its "+" reads whatever
                // that colour is (a plain "+" on white vanishes on a light one).
                style={({ pressed }) => [
                  styles.qtyBtn,
                  { backgroundColor: buttonPaint(themeColors, pressed).fill },
                  count >= MAX_WORKFLOW_COUNT && { opacity: 0.35 },
                ]}
                hitSlop={{ top: 8, bottom: 8, left: 4, right: 4 }}
              >
                {({ pressed }) => (
                  <Surface color={buttonPaint(themeColors, pressed).fill}>
                    <Icon name="add" size={iconSize(20)} color={buttonPaint(themeColors, pressed).text} />
                  </Surface>
                )}
                {/* <Icon name="add" size={iconSize(20)} color={Colors.blue7} /> */}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </View>
  );
});

const FolderMultiSelectDropdown = React.forwardRef(({ onSelectionChange, onOpenChange, }, ref) => {
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const themeColors = useThemeColors();
  const wrapperRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [searchBarHeight, setSearchBarHeight] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [keyboardTopY, setKeyboardTopY] = useState(0); // 0 = keyboard hidden
  const [wrapperPageY, setWrapperPageY] = useState(0);
  const [listContentH, setListContentH] = useState(0);
  const [itemCounts, setItemCounts] = useState(new Map());
  const [allItems, setAllItems] = useState([]);
  const [collapsedFolders, setCollapsedFolders] = useState(new Set());
  const [isLoading, setIsLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const isConnected = useIsConnected();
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

  // Track the keyboard's top edge, not its height. On Android the reported height
  // excludes the navigation bar (ReactRootView: imeInset - systemBars().bottom), so
  // deriving the edge from windowHeight is off by that strip whenever windowHeight
  // includes it — the list then runs under the keyboard. screenY is the edge itself,
  // computed by RN for adjustNothing, in the same coordinates as measure()'s pageY
  // (the app is edge-to-edge: MainActivity calls setDecorFitsSystemWindows(false)).
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e => {
      const { screenY, height } = e.endCoordinates ?? {};
      setKeyboardTopY(screenY > 0 ? screenY : 0);
      setKeyboardHeight(height ?? 0);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardTopY(0);
      setKeyboardHeight(0);
    });
    return () => { show.remove(); hide.remove(); };
  }, []);

  // Online and offline lists alike are narrowed to the user's team workflows when the role asks for it.
  const setTeamFilteredItems = useCallback(async items => {
    const list = Array.isArray(items) ? items : [];
    let allowedIds = null;
    try {
      allowedIds = await getAllowedWorkflowIds();
    } catch (error) {
      console.error('Team workflow filter failed:', error);
    }
    setAllItems(filterFolderItemsByAllowedIds(list, allowedIds));
  }, []);

  const fetchFolders = useCallback(async () => {
    setIsLoading(true);
    setListContentH(0); // drop the previous list's measurement while reloading
    if(isConnected) {
      getWorkFlowFoldersAsync()
        .then(data => setTeamFilteredItems(data))
        .catch(() => setAllItems([]))
        .finally(() => setIsLoading(false));
    }else{
      const offlineData = await getWorkflowFolderData();
      await setTeamFilteredItems(offlineData);
      setIsLoading(false)
    }
  }, [isConnected, setTeamFilteredItems]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    try {
      if (isConnected) {
        const data = await getWorkFlowFoldersAsync();
        await setTeamFilteredItems(data);
      } else {
        const offlineData = await getWorkflowFolderData();
        await setTeamFilteredItems(offlineData);
      }
    } catch {
      setAllItems([]);
    } finally {
      setRefreshing(false);
    }
  }, [isConnected, setTeamFilteredItems]);

  // Space between the top of the dropdown and the keyboard (or screen bottom when hidden).
  // The floor is raw px, not scale() — scale() is width-based, so in landscape it would
  // balloon past the little vertical room a landscape keyboard leaves and run off screen.
  const effectiveMaxListH = useMemo(() => {
    const dropdownTopY = wrapperPageY + searchBarHeight + scale(4);
    // Prefer the reported top edge; windowHeight - height is only a fallback because
    // whether windowHeight includes the nav bar strip is not guaranteed on Android.
    // Clamped: rotating with the keyboard already up can leave a portrait screenY behind
    // (Android only re-emits on visibility change), which must not exceed the new screen.
    const keyboardEdge = Math.min(
      keyboardTopY > 0 ? keyboardTopY : windowHeight - keyboardHeight,
      windowHeight,
    );
    const toKeyboard = keyboardEdge - dropdownTopY - scale(8);
    const toScreenBottom = windowHeight - dropdownTopY - scale(8);
    // Never taller than the screen below the input, even when the keyboard eats it all.
    const minH = Math.min(MIN_LIST_H, Math.max(toScreenBottom, 0));
    return Math.max(toKeyboard, minH);
  }, [keyboardTopY, keyboardHeight, wrapperPageY, searchBarHeight, windowHeight]);

  // Shrink to the rows actually rendered so short lists don't leave an empty
  // white block between the last row and the keyboard.
  const listHeight = useMemo(
    () => (listContentH > 0 ? Math.min(effectiveMaxListH, listContentH) : effectiveMaxListH),
    [effectiveMaxListH, listContentH],
  );

  const folderWorkflowCounts = useMemo(() => getFolderWorkflowCounts(allItems), [allItems]);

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

  const handleSave = useCallback(() => {
    originalCountsRef.current = new Map(itemCounts);
    isSearchFocusedRef.current = false;
    Keyboard.dismiss();
    setOpen(false);
    setAdditionOrder([]);
    setModifiedItems(new Set());
    // The name goes along for workflows the device does not have in its own
    // list yet (an AI-generated one, say), so the page can still add them.
    const namesById = new Map(allItems.map(item => [item.id, item.name]));
    onSelectionChange?.(
      Array.from(itemCounts.entries()).map(([id, count]) => ({ id, count, name: namesById.get(id) }))
    );
    setSearchQuery('');
  }, [itemCounts, onSelectionChange, allItems]);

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
    saveSelection: handleSave,
  }), [isLoading, allItems.length, fetchFolders, itemCounts, additionOrder, modifiedItems, handleSave]);

  const addItem = useCallback(id => {
    if (itemCountsRef.current.size >= MAX_WORKFLOW_COUNT) {
      Alert.alert('MAXLENGTH EXCEEDED', `You can select a maximum of ${MAX_WORKFLOW_COUNT} workflows.`);
      return;
    }
    setItemCounts(prev => { const next = new Map(prev); next.set(id, 1); return next; });
    setAdditionOrder(prev => [...prev, id]);
  }, []);

  const incrementItem = useCallback(id => {
    setItemCounts(prev => { const next = new Map(prev); 
      if(next?.get(id) >= MAX_WORKFLOW_COUNT) return next;
      next.set(id, (next.get(id) ?? 0) + 1); return next; });
    setModifiedItems(prev => new Set([...prev, id]));
  }, []);

  const setItemCount = useCallback((id, text) => {
    const num = parseInt(text, 10);
    if (!isNaN(num) && num > 0 && num <= MAX_WORKFLOW_COUNT) {
      setItemCounts(prev => { const next = new Map(prev); next.set(id, num); return next; });
      setModifiedItems(prev => new Set([...prev, id]));
    }else if (text === '' || text === '0') {
      setItemCounts(prev => { const next = new Map(prev); next.delete(id); return next; }); 
      setModifiedItems(prev => new Set([...prev, id]));
    }
  }, []);

  // The workflow is already on the work order — confirm before adding it again.
    const requestIncrement = useCallback(id => {
    const currentCount = itemCountsRef.current.get(id) ?? 0;
    if (currentCount >= MAX_WORKFLOW_COUNT) {
      Alert.alert('MAXLENGTH EXCEEDED', `You can select a maximum of ${MAX_WORKFLOW_COUNT} workflows only.`);
      return;
    }
    const originalCount = originalCountsRef.current.get(id) ?? 0;
    const threshold = Math.max(originalCount, 1);
    if (currentCount === threshold) {
      setPendingIncrementKey(id);
      setWorkflowIsOnWorkOrderModalVisible(true);
    } else {
      incrementItem(id);
    }
  }, [incrementItem]);

  const closeWorkflowIsOnWorkOrderModal = useCallback(() => {
    setWorkflowIsOnWorkOrderModalVisible(false);
    setPendingIncrementKey(null);
  }, []);

  const confirmIncrement = useCallback(id => {
    if (id) incrementItem(id);
    setWorkflowIsOnWorkOrderModalVisible(false);
    setPendingIncrementKey(null);
  }, [incrementItem]);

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
    const isFolder = isFolderItem(item);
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
          workflowCount={folderWorkflowCounts.get(item.id) ?? 0}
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
        setCount={setItemCount}
      />
    );
  }, [itemCounts, collapsedFolders, folderWorkflowCounts, addItem, requestIncrement, setItemCount, toggleFolder]);

  const measureWrapper = useCallback(() => {
    wrapperRef.current?.measure((_x, _y, _w, _h, _px, pageY) => {
      setWrapperPageY(pageY);
    });
  }, []);

  // On rotation the wrapper's pageY moves and every row re-wraps, so the values
  // driving the height are both stale. Drop the row measurement (full height for a
  // frame beats a clipped list) and re-measure once the new layout is committed.
  useEffect(() => {
    setListContentH(0);
    const id = requestAnimationFrame(measureWrapper);
    return () => cancelAnimationFrame(id);
  }, [windowWidth, windowHeight, measureWrapper]);

  const handleSearchBarLayout = useCallback(e => {
    setSearchBarHeight(e.nativeEvent.layout.height);
  }, []);

  const handleFocusSearchBarFocus = () => {
    isSearchFocusedRef.current = true;
    handleOpen();
  }

  return (
    <View ref={wrapperRef} onLayout={measureWrapper} style={[styles.wrapper, open && { height: searchBarHeight + scale(4) + listHeight }]}>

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
              fontFamily: theme.fontFamily.medium,
              fontSize: theme.fontSize.md,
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
                  <CloseMainIcon width={theme.iconSize.base} height={theme.iconSize.base} />
                </Pressable>
              )}

            </View>
          
        </View>
      </View>
      {/* Inline dropdown — always below the input, never affected by keyboard position */}
      {open && (
        <View
          // The list is a card on the tenant's body colour, as web (styles.dropdown was white).
          style={[styles.dropdown, { top: searchBarHeight + scale(4), backgroundColor: themeColors.body }]}
        >
          <View style={{ height: listHeight }}>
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
                onContentSizeChange={(_w, h) => setListContentH(h)}
                refreshControl={
                  <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[Colors.blue7]} />
                }
                ListEmptyComponent={
                  <EmptyListView message={Strings.NO_FOLDERS_OR_FILES_FOUND} />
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
    right: scale(8),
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
    // Raw px: scale() is width-based, so in landscape it would overflow the
    // dropdown and push the spinner / message out of view.
    minHeight: 150,
    alignItems: 'center',
    justifyContent:'center',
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
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  folderDesc: {
    fontFamily: theme.fontFamily.regular,
    fontSize: scale(10),
    color: Colors.gray2,
    marginTop: scale(1),
  },
  folderCount: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xxs,
    color: Colors.gray2,
    marginLeft: scale(8),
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
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.md,
    color: Colors.gray1,
    letterSpacing: 0.2,
    flexShrink: 1,
  },
  stepLabel: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xxs,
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
    width: scale(26),
    height: scale(26),
    borderRadius: scale(13),
    // backgroundColor: Colors.blue7, - FileRow paints the theme's button colour.
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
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
    // borderColor: Colors.blue7, - FileRow outlines it in the theme's button colour.
    borderRadius: 8,
    backgroundColor: Colors.white,
    overflow: 'hidden'
  },
  qtyBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    // Fills the box's height now that it is a filled segment.
    alignSelf: 'stretch',
    paddingHorizontal: 4,
    // paddingRight: 5,
    // borderLeftColor: Colors.blue7
  },
  qtyText: {
    fontFamily: theme.fontFamily.bold,
    fontSize:theme.fontSize.md,
    color: Colors.black,
    textAlign: 'center',
    minWidth: 15,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: scale(32)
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
