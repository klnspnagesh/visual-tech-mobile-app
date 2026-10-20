import React, {useState, useCallback, useMemo, useEffect, useRef} from 'react';
import moment from 'moment';
import {theme} from '../../../theme';
import {
  View,
  Text,
  Pressable,
  FlatList,
  Keyboard,
  ActivityIndicator,
  Alert,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {SearchDimensions} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import Search from './Search';
import Loader from '../../../utils/Loader';
import {
  GlobalSearchAsync,
  saveSearchHistoryAsync,
  postEquipmentGlobalSearch,
  getEquipmentDataOnSearch,
  postContactGlobalSearch,
  getContactDataOnSearch,
} from '../../../services/GlobalSearchServices';
import {TagSearchStyles} from './TagSearchStyles';
import Strings from '../../../utils/Strings';
import EmptyListView from '../../../components/molecules/EmptyListView';
import {useLoginDetailsStore, useAuthStore} from '../../../store/globalStore';
import {useGlobalSearchStore} from '../../../store/GlobalSearchStore';
import {TOP_TABS_NAVIGATION, TOP_CUST_TABS_NAVIGATION} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import GlobalSearchFilterModal from './GlobalSearchFilterModal';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import SearchEmptyIcon from '../../../assets/Images/SearchEmpty.svg';
import CheckRing from '../../../assets/Images/CheckRing.svg';
import CloseRoundIcon from '../../../assets/Images/CloseRound.svg';
import db from '../../../sqlDatabase/SqliteMainDb';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {MathTruncHandler, MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {getCustOriginalEquip} from '../../../services/AuthService';
import {
  customerCommonDataDownload,
  customerInsertInLocalServer,
  getCustomerContactsOnlineAsync,
  getTagsNotesRecentViewsByReferenceId,
} from '../../../services/CustomerService';
import {insertOneCustomerOnSelect} from '../../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import {fetchDetails} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {getRolePermission} from '../../../utils/rolePermissions';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {
  getTechDataFromSync,
  ProcessTechDataApi,
  processWoAttachmentApi,
  getHighestAssignment,
  fetchLocalWorkOrderAndAssignment,
  ProcessTechEnrichedDataApi,
} from '../../../services/WorkOrderService';
import {
  SECTIONS,
  DB_TABLE,
  DB_ID_FIELD,
  API_ID_FIELD,
  PAGE_SIZE,
  SEARCH_DEBOUNCE_DELAY,
  DOWNLOAD_SUCCESS_LABEL,
  API_TYPE_FIELD,
} from './GlobalSearchConstants';
import {GlobalSearchStyles as styles} from './GlobalSearchStyles';
import GlobalSearchHeader from './GlobalSearchHeader';
import GlobalSearchResultItem from './GlobalSearchResultItem';
import GlobalSearchContactModal from './GlobalSearchContactModal';
import GlobalSearchAssignmentPickerModal from './GlobalSearchAssignmentPickerModal';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import ArrowUpIcon from '../../../assets/Images/ArrowUp.svg';
import ArrowDownIcon from '../../../assets/Images/ArrowDown.svg';

const normalizeWorkOrderItem = (item, recordIndex) => {
  return {
    ...item,
    assignments: parseWorkOrderAssignments(item),
    _type: 'work_orders',
    _key: `work_orders${recordIndex}`,
  };
};

// Same shape as the Recently Viewed _key, so a record downloading from the
// result list is also shown as locked in Recently Viewed (and vice versa).
const getDownloadKey = item => `${item._type}:${item[API_ID_FIELD[item._type]]}`;

const parseWorkOrderAssignments = item => {
  try {
    const assignments =
      typeof item.assignments === 'string' ? JSON.parse(item.assignments) : item.assignments;
    return Array.isArray(assignments) ? assignments : [];
  } catch (error) {
    return [];
  }
};

const toDatePart = value => String(value ?? '').split('T')[0];

// Finds the assignment the user picked among the freshly downloaded assignment
// rows: by id first, then by technician + scheduled date in case the search
// payload didn't carry an id.
const findChosenAssignment = (assignmentObjects, chosen) => {
  if (!Array.isArray(assignmentObjects) || !chosen) return null;
  if (chosen.assignment_id != null) {
    const chosenId = MathTruncStringHandler(chosen.assignment_id);
    const byId = assignmentObjects.find(
      a => a?.assignment_id != null && MathTruncStringHandler(a.assignment_id) === chosenId,
    );
    if (byId) return byId;
  }
  const chosenDate = toDatePart(chosen.sdate);
  return (
    assignmentObjects.find(
      a => a?.technician_code === chosen.technician_code && toDatePart(a?.scheduled) === chosenDate,
    ) ?? null
  );
};


const GlobalSearch = ({navigation, route}) => {
  const canViewCustomerDetails = getRolePermission('customers.details.view');
  const canViewEquipmentDetails = getRolePermission('equipment.details.view');
  const {fontSize} = useFontSize();
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const searchHistory = useGlobalSearchStore(state => state.searchHistory);
  const addSearchHistoryEntry = useGlobalSearchStore(state => state.addSearchHistory);
  const recentlyOpened = useGlobalSearchStore(state => state.recentlyOpened);
  const addRecentlyOpenedEntry = useGlobalSearchStore(state => state.addRecentlyOpened);
  const [isRecentSearchOpen, setIsRecentSearchOpen] = useState(true);
  const [showFilter, setShowFilter] = useState(false);
  // Defaults to every section selected, so the unfiltered view and the
  // "All" checkbox being fully checked are the same state — deselecting
  // down to an empty array then genuinely means "show nothing".
  const [activeFilters, setActiveFilters] = useState(() => SECTIONS.map(s => s.key));
  const selectedSearchTypes = useMemo(
    () => activeFilters.map(key => API_TYPE_FIELD[key]).join(','),
    [activeFilters],
  );
  const [dropdownTop, setDropdownTop] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [localIdSets, setLocalIdSets] = useState({});
  const [collapsedSections, setCollapsedSections] = useState(() => new Set());
  // Keyed by getDownloadKey (type + record id), not list position, so a row
  // stays locked even if a new search reorders the list mid-download.
  const [downloadingKeys, setDownloadingKeys] = useState(() => new Set());
  const [infoModal, setInfoModal] = useState({visible: false, message: ''});
  // Queue of {type: 'customers'|'workOrders'|'equipment', title: string, navigate: () => void},
  // one per finished download. The head is shown in the success modal; downloads
  // run concurrently, so several can finish while one prompt is open.
  const [downloadResultQueue, setDownloadResultQueue] = useState([]);
  // {item, assignments} while asking which assignment of a work order to open.
  const [assignmentPicker, setAssignmentPicker] = useState(null);
  const [contactModalVisible, setContactModalVisible] = useState(false);
  const [contactModalData, setContactModalData] = useState(null);
  const [highlightQuery, setHighlightQuery] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const isConnected = useIsConnected();
  const searchDebounceRef = useRef(null);
  const loadingMoreRef = useRef(false);
  // Synchronous mirror of downloadingKeys, so a double tap can't start the same
  // download twice before the state update lands.
  const downloadingRef = useRef(new Set());
  const hasScrolledRef = useRef(false);
  const loggedInSponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR];
  const addAssignmentWithDetails = useWorkOrderListStore.getState().addAssignmentWithDetails;

  const checkLocalPresence = useCallback(async (results, {merge = false} = {}) => {
    const entries = await Promise.all(
      SECTIONS.map(({key}) => {
        const records = results[key] ?? [];
        if (!records.length) return Promise.resolve([key, new Set()]);
        const idField = DB_ID_FIELD[key];
        const apiField = API_ID_FIELD[key];
        const ids = records.map(r => String(r[apiField]));
        const placeholders = ids.map(() => '?').join(',');
        return new Promise(resolve => {
          db.transaction(tx => {
            tx.executeSql(
              `SELECT ${idField} FROM ${DB_TABLE[key]} WHERE ${idField} IN (${placeholders})`,
              ids,
              (_tx, res) => {
                const set = new Set();
                for (let i = 0; i < res.rows.length; i++) {
                  set.add(String(res.rows.item(i)[idField]));
                }
                resolve([key, set]);
              },
              () => resolve([key, new Set()]),
            );
          });
        });
      }),
    );
    if (merge) {
      setLocalIdSets(prev => {
        const next = {...prev};
        for (const [key, set] of entries) {
          next[key] = new Set([...(prev[key] ?? []), ...set]);
        }
        return next;
      });
    } else {
      setLocalIdSets(Object.fromEntries(entries));
    }
  }, []);

  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', e =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardHeight(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  const handleFilterPress = useCallback(() => {
    setShowFilter(prev => !prev);
  }, []);

  const handleCloseFilter = useCallback(() => setShowFilter(false), []);

  const handleHeaderLayout = useCallback(
    e => setDropdownTop(e.nativeEvent.layout.height),
    [],
  );

  const toggleSection = useCallback(sectionKey => {
    setCollapsedSections(prev => {
      const next = new Set(prev);
      if (next.has(sectionKey)) {
        next.delete(sectionKey);
      } else {
        next.add(sectionKey);
      }
      return next;
    });
  }, []);

  const toggleAllSections = useCallback(() => {
    setCollapsedSections(prev =>
      prev.size < SECTIONS.length ? new Set(SECTIONS.map(s => s.key)) : new Set(),
    );
  }, []);

  const handleToggleFilter = useCallback(value => {
    if (value === 'all') {
      setActiveFilters(prev =>
        prev.length === SECTIONS.length ? [] : SECTIONS.map(s => s.key),
      );
      return;
    }
    setActiveFilters(prev =>
      prev.includes(value) ? prev.filter(v => v !== value) : [...prev, value],
    );
  }, []);

  const performSearch = useCallback(
    async text => {
      setLoading(true);
      setPageNumber(1);
      setHasMore(true);
      setIsRecentSearchOpen(false);
      setCollapsedSections(new Set());
      hasScrolledRef.current = false;
      try {
        const payload = {
          SearchTerm: text,
          Type: selectedSearchTypes,
          SponsorId: String(loggedInSponsor),
          PageNo: '1',
          PageCount: String(PAGE_SIZE),
          TagTerm: '',
          FromDate: '',
          ToDate: '',
          Dates: []
        };
        const res = await GlobalSearchAsync(payload);
        const data = res ?? null;
        setSearchResults(data);
        setHighlightQuery(text);
        if (data) {
          await checkLocalPresence(data);
          setHasMore(
            SECTIONS.some(({key}) => (data[key]?.length ?? 0) === PAGE_SIZE),
          );
        } else {
          setHasMore(false);
        }
      } catch (error) {}
      setLoading(false);
      // Keyboard.dismiss();
    },
    [checkLocalPresence, loggedInSponsor, selectedSearchTypes],
  );

  const addToSearchHistory = useCallback(
    term => {
      addSearchHistoryEntry(term);
      saveSearchHistoryAsync(useGlobalSearchStore.getState().searchHistory);
    },
    [addSearchHistoryEntry],
  );

  const handleSearch = useCallback(
    text => {
      setSearch(text);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

      if (text.length >= 2) {
        searchDebounceRef.current = setTimeout(() => {
          performSearch(text);
          // Debounce-settled searches count as a "search" for recent-search
          // history — pagination via onEndReached deliberately does not.
          addToSearchHistory(text);
        }, SEARCH_DEBOUNCE_DELAY);
      } else {
        setSearchResults(null);
        setHighlightQuery('');
        setLocalIdSets({});
        setPageNumber(1);
        setHasMore(true);
        setIsRecentSearchOpen(true);
      }
    },
    [performSearch, addToSearchHistory],
  );

  const loadMoreResults = useCallback(async () => {
    const term = search.trim();
    
    if (!hasScrolledRef.current) return;
    hasScrolledRef.current = false;
    if (loadingMoreRef.current || !hasMore || !searchResults || term.length < 3) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = pageNumber + 1;
      const payload = {
        SearchTerm: term,
        SponsorId: String(loggedInSponsor),
        PageNo: String(nextPage),
        PageCount: String(PAGE_SIZE),
        IsFromMobile: "1"
      };
      const res = await GlobalSearchAsync(payload);
      const newData = res ?? {};
      setSearchResults(prev => {
        const merged = {...prev};
        for (const {key} of SECTIONS) {
          const apiField = API_ID_FIELD[key];
          const existingIds = new Set(
            (prev?.[key] ?? []).map(r => String(r[apiField])),
          );
          const incoming = (newData[key] ?? []).filter(
            r => !existingIds.has(String(r[apiField])),
          );
          merged[key] = [...(prev?.[key] ?? []), ...incoming];
        }
        return merged;
      });
      setPageNumber(nextPage);
      setHasMore(
        SECTIONS.some(({key}) => (newData[key]?.length ?? 0) === PAGE_SIZE),
      );
      await checkLocalPresence(newData, {merge: true});
    } catch (error) {
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [search, hasMore, searchResults, pageNumber, checkLocalPresence, loggedInSponsor, selectedSearchTypes]);

  const handleNavigate = useCallback(
    async item => {
      if (item._type !== 'work_orders') return;
      const workorderPreferences = useAuthStore.getState().preferences.work_order;
      const {assignment, woRow, assignmentRow} = await fetchLocalWorkOrderAndAssignment(
        item.interface_number,
        item.assignments,
      );

      const navWoData = await fetchDetails(
        woRow?.work_order_id ?? item.work_order_id,
        woRow?.customer_id ?? item.customer_id,
        woRow?.interface_number ?? item.interface_number,
        '',
        assignmentRow?.assignment_id ?? assignment?.assignment_id,
        null,
      );

      await addAssignmentWithDetails(navWoData);

      const navParams = {
        sono: woRow?.work_order_id ?? item.work_order_id,
        interfacenumber: woRow?.interface_number ?? item.interface_number,
        custNo: navWoData?.Customer?.id || woRow?.customer_id || item.customer_id,
        customerName: navWoData?.Customer?.name || '',
        // customerDesc: navWoData?.description || item.description || '',
        woName: navWoData?.name || '',
        woObject: navWoData,
        screen: Strings.DETAILS,
        assignmentId: MathTruncStringHandler(
          assignmentRow?.assignment_id ?? assignment?.assignment_id,
        ),
        workorderPreferences,
        from_screen: 'GlobalSearch',
        isRemoveAssignment:false
      };
      // return
      navigation.navigate(TOP_TABS_NAVIGATION, navParams);
    },
    [navigation, addAssignmentWithDetails],
  );

  // Returns false if this record is already downloading.
  const startDownload = useCallback(key => {
    if (downloadingRef.current.has(key)) return false;
    downloadingRef.current.add(key);
    setDownloadingKeys(prev => new Set(prev).add(key));
    return true;
  }, []);

  const finishDownload = useCallback(key => {
    downloadingRef.current.delete(key);
    setDownloadingKeys(prev => {
      const next = new Set(prev);
      next.delete(key);
      return next;
    });
  }, []);

  const enqueueDownloadResult = useCallback(result => {
    setDownloadResultQueue(prev => [...prev, result]);
  }, []);

  // Downloads the work order using the chosen assignment's technician + date,
  // then offers to open it on that assignment.
  const onlineWorkOrderPress = useCallback(
    async (item, selectedAssignment) => {
      if (!isConnected || !selectedAssignment) return;

      const downloadKey = getDownloadKey(item);
      if (!startDownload(downloadKey)) return;
      try {
        const enrichedData = await ProcessTechEnrichedDataApi(item, { includeData: true });
        if(!enrichedData?.success){
          console.warn('not processed yet...')
        }

        const listAsyncdata = await getTechDataFromSync(
          enrichedData,
          item.interface_number,
          selectedAssignment.technician_code,
          selectedAssignment.sdate,
        );
        const workOrderObjects = listAsyncdata?.data?.find(
          ({tableName}) => tableName === 'work_order',
        )?.objects;

        if (!workOrderObjects.length) {
          Alert.alert('', 'Something went wrong.');
          return;
        }

        const assignmentObjects = listAsyncdata?.data?.find(
          ({tableName}) => tableName === 'assignment',
        )?.objects;

        await processWoAttachmentApi(item.interface_number).catch(error =>
          console.error('[GlobalSearch] processWoAttachmentApi error:', error),
        );

        // Fall back to the highest assignment if the chosen one isn't in the
        // response, so the download still completes.
        const primaryAssignment =
          findChosenAssignment(assignmentObjects, selectedAssignment) ??
          getHighestAssignment(assignmentObjects);

        if (workOrderObjects?.[0] && primaryAssignment) {
          const workorderPreferences = useAuthStore.getState().preferences.work_order;
          const navWoData = await fetchDetails(
            workOrderObjects[0]?.work_order_id,
            workOrderObjects[0]?.customer_id,
            workOrderObjects[0]?.interface_number,
            '',
            primaryAssignment.assignment_id,
            null,
          );

          const assignmentKey = MathTruncStringHandler(navWoData?.assignmentId ?? primaryAssignment.assignment_id);
          const alreadyInStore = !!useWorkOrderListStore.getState().assignments[assignmentKey];
          if (!alreadyInStore) {
            await addAssignmentWithDetails(navWoData);
          }
          const navParams = {
            sono: workOrderObjects[0]?.work_order_id,
            interfacenumber: workOrderObjects[0]?.interface_number,
            custNo: navWoData?.Customer?.id || item.customer_id,
            customerName: navWoData?.Customer?.name || '',
            // customerDesc: navWoData?.description || item.description || '',
            woName: navWoData?.name || '',
            woObject: navWoData,
            screen: Strings.WODETAIL,
            assignmentId: MathTruncStringHandler(primaryAssignment.assignment_id),
            workorderPreferences,
            from_screen: 'GlobalSearch',
            isRemoveAssignment:false
          };
          const woName = navWoData?.name || item.name;
          const woNumber = workOrderObjects[0]?.interface_number || item.interface_number;
          const techName =
            selectedAssignment.technician_name || selectedAssignment.technician_code;
          const assignmentDate = selectedAssignment.sdate
            ? moment(selectedAssignment.sdate).format('MM/DD/YY')
            : '';
          const assignmentLabel = [techName, assignmentDate].filter(Boolean).join(', ');
          enqueueDownloadResult({
            type: 'workOrders',
            title: [
              woName && `"${woName}"`,
              woNumber && `(#${woNumber})`,
              assignmentLabel && `— ${assignmentLabel}`,
            ]
              .filter(Boolean)
              .join(' '),
            navigate: () => navigation.navigate(TOP_TABS_NAVIGATION, navParams),
          });
        }
      } catch (error) {
        console.error('[GlobalSearch] onlineWorkOrderPress failed:', error);
      } finally {
        finishDownload(downloadKey);
      }
    },
    [
      isConnected,
      loggedInSponsor,
      addAssignmentWithDetails,
      navigation,
      startDownload,
      finishDownload,
      enqueueDownloadResult,
    ],
  );

  // Entry point for tapping a work order: asks which assignment to open when
  // there's more than one, otherwise downloads with the only assignment.
  const handleWorkOrderPress = useCallback(
    item => {
      if (!isConnected) return;
      if (downloadingRef.current.has(getDownloadKey(item))) return;
      const assignments = parseWorkOrderAssignments(item);
      if (!assignments.length) {
        setInfoModal({visible: true, message: 'No assignment found for this work order.'});
        return;
      }
      if (assignments.length === 1) {
        onlineWorkOrderPress(item, assignments[0]);
        return;
      }
      setAssignmentPicker({item, assignments});
    },
    [isConnected, onlineWorkOrderPress],
  );

  const handleAssignmentSelect = useCallback(
    assignment => {
      const item = assignmentPicker?.item;
      setAssignmentPicker(null);
      if (item) onlineWorkOrderPress(item, assignment);
    },
    [assignmentPicker, onlineWorkOrderPress],
  );

  const handleCloseAssignmentPicker = useCallback(() => {
    setAssignmentPicker(null);
  }, []);

  const handleCustomerNavigate = useCallback(
    async item => {
      if (!canViewCustomerDetails) return;
      const interfaceNumber = String(item.interface_number);
      const customerId = await new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT customer_id FROM customer WHERE interface_number = ? LIMIT 1',
            [interfaceNumber],
            (_tx, res) => {
              if (res.rows.length) {
                resolve(res.rows.item(0).customer_id);
              } else {
                resolve(null);
              }
            },
            () => resolve(null),
          );
        });
      });
      if (!customerId) return;
      navigation.navigate(TOP_CUST_TABS_NAVIGATION, {
        screen: 'INFO_CUSTOMER',
        custItem: customerId,
        custName: item.name ?? '',
        interfacenumber: interfaceNumber,
        from_screen: 'GlobalSearch',
      });
    },
    [navigation, canViewCustomerDetails],
  );

  const downloadCustomerToLocalDb = useCallback(
    async item => {
      const {_type, _key, ...customerPayload} = item;
      let updatedCustomer = customerPayload;
      if (isConnected) {
        const custResponse = await customerInsertInLocalServer(customerPayload);
        updatedCustomer = {
          ...customerPayload,
          customer_id: custResponse?.customer_id,
          interface_number: custResponse?.interface_number,
          contact_id: custResponse?.contact_id,
          sponsor_id: loggedInSponsor,
        };
      }

      const existsLocally = await new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT customer_id FROM customer WHERE customer_id = ?',
            [updatedCustomer.customer_id],
            (_tx, res) => resolve(res.rows.length > 0),
            () => resolve(false),
          );
        });
      });

      await insertOneCustomerOnSelect(updatedCustomer);

      if (!existsLocally) {
        await customerCommonDataDownload(updatedCustomer);
        const contactResponse = await getCustomerContactsOnlineAsync(
          Number(updatedCustomer.customer_id),
        );
        await insertOrReplaceBulkObjects({
          objects: contactResponse?.data,
          tableName: 'contact',
        });

        const custEquipments = await getCustOriginalEquip([
          {Customer: {id: Number(updatedCustomer.customer_id)}},
        ]);
        await insertOrReplaceBulkObjects(custEquipments);

        const tagNoteMemoryData = await getTagsNotesRecentViewsByReferenceId(
          MathTruncHandler(updatedCustomer.customer_id),
        );
        if (tagNoteMemoryData?.tags?.length > 0) {
          await insertOrReplaceBulkObjects({
            objects: tagNoteMemoryData.tags,
            tableName: Strings.TAG,
          });
        }
        if (tagNoteMemoryData?.notes?.length > 0) {
          await insertOrReplaceBulkObjects({
            objects: tagNoteMemoryData.notes,
            tableName: Strings.NOTE,
          });
        }
        if (tagNoteMemoryData?.recent_views?.length > 0) {
          await insertOrReplaceBulkObjects({
            objects: tagNoteMemoryData.recent_views,
            tableName: 'recent_view',
          });
        }
      }
    },
    [isConnected, loggedInSponsor],
  );

  const downloadEquipmentToLocalDb = useCallback(async item => {
    await postEquipmentGlobalSearch(item.interface_number);
    const getResp = await getEquipmentDataOnSearch(item.interface_number);
    if (getResp?.data && getResp?.success) {
      // interface_sub_number isn't a column on the local equipment table —
      // inserting it makes SQLite reject the whole statement.
      const {interface_sub_number, ...equipmentRow} = getResp.data;
      const insert_body = {
        objects: [equipmentRow],
        tableName: 'equipment',
      };
      await insertOrReplaceBulkObjects(insert_body);
      return equipmentRow;
    }
    return null;
  }, []);

  const navigateToEquipment = useCallback(
    equipmentRow => {
      if (!canViewEquipmentDetails) return;
      const empId = useLoginDetailsStore.getState()?.[Strings.EMPID];
      SubNavigation({
        to: Strings.TOP_EQUIP_TABS_NAVIGATION,
        navigation,
        params: {
          equipmentName: equipmentRow.equipment_type,
          equipmentId: equipmentRow.equipment_id,
          id: empId,
          equipObj: equipmentRow,
          editable: false,
          interfacenumber: equipmentRow.interface_number,
          screen: Strings.EQUIPMENT_INFO,
          from_screen: 'GlobalSearch',
        },
      });
    },
    [navigation, canViewEquipmentDetails],
  );

  const handleEquipmentNavigate = useCallback(
    async item => {
      const interfaceNumber = String(item.interface_number);
      const equipmentRow = await new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            'SELECT * FROM equipment WHERE interface_number = ? LIMIT 1',
            [interfaceNumber],
            (_tx, res) => resolve(res.rows.length ? res.rows.item(0) : null),
            () => resolve(null),
          );
        });
      });
      if (equipmentRow) navigateToEquipment(equipmentRow);
    },
    [navigateToEquipment],
  );

  const downloadContactToLocalDb = useCallback(async item => {
    await postContactGlobalSearch(item.interface_number);
    const getResp = await getContactDataOnSearch(item.interface_number);
    if (getResp?.data && getResp?.success) {
      const {transaction_id, interface_number, ...contactRow} = getResp.data;
      await insertOrReplaceBulkObjects({objects: [contactRow], tableName: 'contact'});
      setContactModalData(getResp.data);
      setContactModalVisible(true);
    }
  }, []);

  const handleDownload = useCallback(
    async item => {
      if (
        item._type !== 'customers' &&
        item._type !== 'equipment' &&
        item._type !== 'contacts'
      )
        return false;
      const downloadKey = getDownloadKey(item);
      if (!startDownload(downloadKey)) return false;
      try {
        if (item._type === 'customers') {
          await downloadCustomerToLocalDb(item);
          enqueueDownloadResult({
            type: 'customers',
            title: item.name ? `"${item.name}"` : '',
            navigate: () => handleCustomerNavigate(item),
          });
        } else if (item._type === 'equipment') {
          const equipmentRow = await downloadEquipmentToLocalDb(item);
          if (equipmentRow) {
            const equipmentType = equipmentRow.equipment_type || item.equipment_type;
            const serialNumber = equipmentRow.serial_number || item.serial_number;
            enqueueDownloadResult({
              type: 'equipment',
              title: equipmentType
                ? `"${equipmentType}${serialNumber ? ` (SN: ${serialNumber})` : ''}"`
                : '',
              navigate: () => navigateToEquipment(equipmentRow),
            });
          }
        } else {
          await downloadContactToLocalDb(item);
        }
        const apiField = API_ID_FIELD[item._type];
        setLocalIdSets(prev => {
          const set = new Set(prev[item._type] ?? []);
          set.add(String(item[apiField]));
          return {...prev, [item._type]: set};
        });
        return true;
      } catch (error) {
        console.error(`[GlobalSearch] ${item._type} download failed:`, error);
        return false;
      } finally {
        finishDownload(downloadKey);
      }
    },
    [
      downloadCustomerToLocalDb,
      downloadEquipmentToLocalDb,
      downloadContactToLocalDb,
      handleCustomerNavigate,
      navigateToEquipment,
      startDownload,
      finishDownload,
      enqueueDownloadResult,
    ],
  );

  const currentDownloadResult = downloadResultQueue[0] ?? null;

  // Navigating leaves this screen, so the rest of the queued prompts are dropped.
  const handleDownloadSuccessConfirm = useCallback(() => {
    const result = currentDownloadResult;
    setDownloadResultQueue([]);
    result?.navigate?.();
  }, [currentDownloadResult]);

  // "No" only dismisses this prompt; the next finished download (if any) shows next.
  const handleCloseDownloadModal = useCallback(() => {
    setDownloadResultQueue(prev => prev.slice(1));
  }, []);

  const handleCloseInfoModal = useCallback(() => {
    setInfoModal({visible: false, message: ''});
  }, []);

  const handleSubmitSearch = useCallback(() => {
    const term = search.trim();
    if (!term) return;
    // Cancel the pending debounce timer so it doesn't fire performSearch and
    // addToSearchHistory again a moment later, duplicating this entry.
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
    performSearch(term);
    addToSearchHistory(term);
  }, [search, performSearch, addToSearchHistory]);

  const handleRecentSearchTap = useCallback(
    term => {
      setSearch(term);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      performSearch(term);
    },
    [performSearch],
  );

  // Opened with a term already chosen (the AI assistant's record links): run
  // it as if it had been tapped from recent searches.
  const initialSearch = route?.params?.initialSearch;
  useEffect(() => {
    if (initialSearch) handleRecentSearchTap(String(initialSearch));
    // Once per term the screen is opened with.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialSearch]);

  const handleToggleRecentSearch = useCallback(() => {
    setIsRecentSearchOpen(prev => !prev);
  }, []);

  const hasResults = loading || searchResults;
  const hasHistory = searchHistory.length > 0;
  const hasRecentlyOpened = recentlyOpened.length > 0;
  const isRecentSectionVisible = isRecentSearchOpen && (hasHistory || hasRecentlyOpened);

  const downloadSuccessMessage = useMemo(() => {
    const label = DOWNLOAD_SUCCESS_LABEL[currentDownloadResult?.type] ?? 'item';
    const capitalized = label.charAt(0).toUpperCase() + label.slice(1);
    const subject = currentDownloadResult?.title
      ? `${capitalized} ${currentDownloadResult.title}`
      : capitalized;
    // Tells the user that "No" moves on to the next finished download.
    const counter =
      downloadResultQueue.length > 1 ? ` (1 of ${downloadResultQueue.length})` : '';
    return `${subject} downloaded successfully. Do you want to navigate to the ${label}?${counter}`;
  }, [currentDownloadResult, downloadResultQueue.length]);

  const flatData = useMemo(() => {
    if (!searchResults) return [];
    const results = [];
    for (const {key, label} of SECTIONS) {
      const records = searchResults[key];
      if (!records?.length) continue;
      if (!activeFilters.includes(key)) continue;

      const rows =
        key === 'work_orders'
          ? records.map((item, i) => normalizeWorkOrderItem(item, i))
          : records.map((item, i) => ({...item, _type: key, _key: `${key}${i}`}));

      const isCollapsed = collapsedSections.has(key);
      results.push({
        _type: 'section_header',
        _key: `header-${key}`,
        _sectionKey: key,
        label,
        count: rows.length,
        isCollapsed,
      });
      if (!isCollapsed) {
        results.push(...rows);
      }
    }
    return results;
  }, [searchResults, activeFilters, collapsedSections]);

  const recentData = useMemo(
    () => [...searchHistory].reverse(),
    [searchHistory],
  );

  const renderRecentChip = useCallback(
    ({item, index}) => (
      <Pressable
        testID={global_search_test_ids.global_search_recent_chip(index)}
        accessible={true}
        accessibilityLabel={global_search_test_ids.global_search_recent_chip(index)}
        style={styles.recentChip}
        onPress={() => handleRecentSearchTap(item.str)}>
        <Text style={styles.recentChipText}>{item.str}</Text>
      </Pressable>
    ),
    [handleRecentSearchTap],
  );

  const handleDownloadPress = useCallback(
    item => {
      if (item._type === 'work_orders') {
        handleWorkOrderPress(item);
        return;
      }
      handleDownload(item);
    },
    [handleWorkOrderPress, handleDownload],
  );

  const getIsInDb = useCallback(
    item => {
      const apiField = API_ID_FIELD[item._type];
      return localIdSets[item._type]?.has(String(item[apiField])) ?? true;
    },
    [localIdSets],
  );

  const recordRecentlyOpened = useCallback(
    item => {
      const apiField = API_ID_FIELD[item._type];
      addRecentlyOpenedEntry({...item, _key: `${item._type}:${item[apiField]}`});
    },
    [addRecentlyOpenedEntry],
  );

  const handleItemPress = useCallback(
    async item => {
      if (item._type === 'work_orders') {
        // Previously navigated straight from local data via handleNavigate
        // when isInDb was true. Now we always hit the API so the work
        // order data (and its loader) stays consistent.
        recordRecentlyOpened(item);
        handleWorkOrderPress(item);
        return;
      }
      if (item._type === 'equipment') {
        recordRecentlyOpened(item);
        if (getIsInDb(item)) {
          await handleEquipmentNavigate(item);
          return;
        }
        await handleDownload(item);
        return;
      }
      if (item._type === 'contacts') {
        recordRecentlyOpened(item);
        await handleDownload(item);
        return;
      }
      if (item._type !== 'customers') return;
      recordRecentlyOpened(item);
      if (getIsInDb(item)) {
        handleCustomerNavigate(item);
        return;
      }
      await handleDownload(item);
    },
    [
      getIsInDb,
      recordRecentlyOpened,
      handleWorkOrderPress,
      handleDownload,
      handleCustomerNavigate,
      handleEquipmentNavigate,
    ],
  );

  const renderItem = useCallback(
    ({item}) => {
      if (item._type === 'section_header') {
        return (
          <GlobalSearchResultItem
            item={item}
            onToggleSection={() => toggleSection(item._sectionKey)}
          />
        );
      }

      const isInDb = getIsInDb(item);
      const isDownloading = downloadingKeys.has(getDownloadKey(item));

      return (
        <GlobalSearchResultItem
          item={item}
          highlightQuery={highlightQuery}
          isInDb={isInDb}
          isDownloading={isDownloading}
          onPress={() => handleItemPress(item)}
          onDownloadPress={() => handleDownloadPress(item)}
        />
      );
    },
    [highlightQuery, getIsInDb, downloadingKeys, handleItemPress, handleDownloadPress, toggleSection],
  );

  const renderRecentOpenedCard = useCallback(
    ({item}) => (
      <GlobalSearchResultItem
        item={item}
        highlightQuery=""
        isInDb={getIsInDb(item)}
        isDownloading={downloadingKeys.has(getDownloadKey(item))}
        onPress={() => handleItemPress(item)}
        onDownloadPress={() => handleDownloadPress(item)}
      />
    ),
    [getIsInDb, downloadingKeys, handleItemPress, handleDownloadPress],
  );

  const renderRecentSearchHeader = useCallback(
    () => (
      <>
        {hasHistory && (
          <FlatList
            data={recentData}
            keyExtractor={(_item, index) => `recent-${index}`}
            renderItem={renderRecentChip}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentChipRow}
          />
        )}
        {hasRecentlyOpened && (
          <Text style={[styles.recentOpenedTitle, styles.recentOpenedSection]}>
            Recently Viewed
          </Text>
        )}
      </>
    ),
    [hasHistory, recentData, renderRecentChip, hasRecentlyOpened],
  );

  const ListEmpty = useCallback(
    () => <EmptyListView message={Strings.NO_RESULTS_FOUND} />,
    [],
  );

  return (
    <View style={styles.container}>
      <GlobalSearchHeader
        navigation={navigation}
        onFilterPress={handleFilterPress}
        isFilterActive={activeFilters.length < SECTIONS.length}
        onLayout={handleHeaderLayout}
        onTitlePress={toggleAllSections}
      />

      <View style={hasResults || hasHistory ? styles.searchTop : styles.searchCenter}>
        <Search
          onChangeText={handleSearch}
          onSubmitEditing={handleSubmitSearch}
          placeholder="Enter Search"
          value={search}
          width={SearchDimensions.WIDTH}
          height={42}
          backgroundColor={Colors.white}
          borderWidth={1}
          borderColor={Colors.gray4}
          inputStyle={styles.searchInput}
          borderBottomWidth={4}
          borderBottomColor={Colors.shadowColor}
          isIconVisible
          isSearch="GLOBAL_SEARCH"
        />
      </View>

      {(hasHistory || hasRecentlyOpened) && (
        <View style={[styles.recentSection, isRecentSearchOpen && styles.recentSectionExpanded]}>
          <Pressable
            testID={global_search_test_ids.global_search_recent_toggle}
            accessible={true}
            accessibilityLabel={global_search_test_ids.global_search_recent_toggle}
            style={[styles.recentHeaderRow, isRecentSearchOpen && styles.recentHeaderRowOpen]}
            onPress={handleToggleRecentSearch}
            hitSlop={8}>
            <Text style={styles.recentTitle}>Recent Search</Text>
            {isRecentSearchOpen ? (
              <ArrowUpIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
            ) : (
              <ArrowDownIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
            )}
          </Pressable>
          {isRecentSearchOpen && (
            <FlatList
              data={recentlyOpened}
              keyExtractor={item => item._key}
              renderItem={renderRecentOpenedCard}
              ListHeaderComponent={renderRecentSearchHeader}
              style={styles.recentScrollContent}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              nestedScrollEnabled
            />
          )}
        </View>
      )}

      {!isRecentSectionVisible &&
        (loading ? (
          <Loader />
        ) : searchResults ? (
          <FlatList
            data={flatData}
            keyExtractor={item => item._key}
            renderItem={renderItem}
            ListEmptyComponent={ListEmpty}
            style={styles.scrollView}
            contentContainerStyle={styles.resultsContainer}
            onEndReached={loadMoreResults}
            onEndReachedThreshold={0.5}
            onMomentumScrollBegin={() => {
              hasScrolledRef.current = true;
            }}
            ListFooterComponent={
              loadingMore ? (
                <ActivityIndicator style={styles.loadMoreIndicator} size="small" color={Colors.blue7} />
              ) : null
            }
          />
        ) : (
          <View style={[styles.emptyIllustration, {paddingBottom: keyboardHeight}]}>
            <SearchEmptyIcon width={260} height={260} />
          </View>
        ))}

      {showFilter && (
        <GlobalSearchFilterModal
          visible={showFilter}
          onClose={handleCloseFilter}
          activeFilters={activeFilters}
          onToggleFilter={handleToggleFilter}
          fontSize={fontSize}
          dropdownTop={dropdownTop}
        />
      )}

      {!!currentDownloadResult && (
        <ShowMessageModal
          messageModalVisible={!!currentDownloadResult}
          showMessage={downloadSuccessMessage}
          multipleActions
          primaryResponseButton="Yes"
          secondaryResponseButton="No"
          primaryButtonIcon={CheckRing}
          secondaryButtonIcon={CloseRoundIcon}
          handleMessageModal={handleDownloadSuccessConfirm}
          closeModal={handleCloseDownloadModal}
        />
      )}

      {infoModal.visible && (
        <ShowMessageModal
          messageModalVisible={infoModal.visible}
          showMessage={infoModal.message}
          primaryResponseButton="OK"
          primaryButtonIcon={CheckRing}
          handleMessageModal={handleCloseInfoModal}
          closeModal={handleCloseInfoModal}
        />
      )}

      {!!assignmentPicker && (
        <GlobalSearchAssignmentPickerModal
          visible={!!assignmentPicker}
          workOrder={assignmentPicker.item}
          assignments={assignmentPicker.assignments}
          onSelect={handleAssignmentSelect}
          onClose={handleCloseAssignmentPicker}
        />
      )}

      {contactModalVisible && (
        <GlobalSearchContactModal
          visible={contactModalVisible}
          onClose={() => setContactModalVisible(false)}
          contactData={contactModalData}
        />
      )}
    </View>
  );
};

export default GlobalSearch;

