import React, {useState, useCallback, useMemo, useEffect, useRef} from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  FlatList,
  Keyboard,
  ActivityIndicator,
  Modal,
} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontWeight,
  FontsValues,
  FontsFamily,
  paddingValues,
  increaseFontSize,
  SearchDimensions,
} from '../../../utils/Values';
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
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useLoginDetailsStore, useAuthStore} from '../../../store/globalStore';
import {TOP_TABS_NAVIGATION, TOP_CUST_TABS_NAVIGATION} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import GlobalSearchFilterModal from './GlobalSearchFilterModal';
import ShowMessageModal from '../../workflow/WorkFlowModals/ShowMessageModal';
import ArrowIcon from '../../../assets/Images/arrow.svg';
import FilterIcon from '../../../assets/Images/Filter.svg';
import WorkOrdersIcon from '../../../assets/Images/Workorders.svg';
import ContactsIcon from '../../../assets/Images/Contacts.svg';
import CustomersIcon from '../../../assets/Images/Persons.svg';
import EquipmentIcon from '../../../assets/Images/equipment.svg';
import SearchEmptyIcon from '../../../assets/Images/SearchEmpty.svg';
import DownloadIcon from '../../../assets/Images/download.svg';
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
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import {
  getTechDataApi,
  ProcessTechDataApi,
  processWoAttachmentApi,
} from '../../../services/WorkOrderService';

const SECTIONS = [
  {key: 'workOrders', label: 'Work Orders', Icon: WorkOrdersIcon},
  {key: 'contacts', label: 'Contacts', Icon: ContactsIcon},
  {key: 'customers', label: 'Customers', Icon: CustomersIcon},
  {key: 'equipment', label: 'Equipment', Icon: EquipmentIcon},
];

const DB_TABLE = {
  workOrders: 'work_order',
  customers: 'customer',
  equipment: 'equipment',
  contacts: 'contact',
};

// Column to query/store against in the local sqlite tables.
const DB_ID_FIELD = {
  workOrders: 'interface_number',
  customers: 'interface_number',
  equipment: 'interface_number',
  contacts: 'contact_id',
};

// Field on the API search result that holds the id/interface number value.
// For work orders the API returns the interface number under "work_order_id".
// Equipment search results don't include "equipment_id" at all, only
// "interface_number" — the local equipment table's own equipment_id is a
// separate, server-assigned column that this search payload has no value for.
const API_ID_FIELD = {
  workOrders: 'work_order_id',
  customers: 'interface_number',
  equipment: 'interface_number',
  contacts: 'contact_id',
};

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_DELAY = 1200;

const HighlightText = React.memo(({text, highlight, style, highlightStyle}) => {
  if (!highlight || !text) return <Text style={style}>{text}</Text>;
  const escaped = highlight.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return (
    <Text style={style}>
      {parts.map((part, i) =>
        part.toLowerCase() === highlight.toLowerCase() ? (
          <Text key={i} style={highlightStyle ?? styles.highlight}>
            {part}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  );
});

const GlobalSearchHeader = React.memo(({navigation, onFilterPress, isFilterActive, onLayout}) => {
  const {fontSize} = useFontSize();
  return (
    <View style={styles.headerWrapper} onLayout={onLayout}>
      <View style={styles.headerRow}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backButton}>
          <ArrowIcon width={26} height={26} />
        </Pressable>
        <Text style={styles.headerTitle(fontSize)}>Global Search</Text>
        <Pressable onPress={onFilterPress} style={styles.filterButton} hitSlop={8}>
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
});

const GlobalSearch = ({navigation}) => {
  const {fontSize} = useFontSize();
  const [search, setSearch] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [searchHistory, setSearchHistory] = useState([]);
  const [showFilter, setShowFilter] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [dropdownTop, setDropdownTop] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [localIdSets, setLocalIdSets] = useState({});
  const [downloadingKeys, setDownloadingKeys] = useState(() => new Set());
  const [downloadSuccessModal, setDownloadSuccessModal] = useState(false);
  const [downloadedItem, setDownloadedItem] = useState(null);
  const [highlightQuery, setHighlightQuery] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [woDataFetch, setWoDataFetch] = useState(false);
  const isConnected = useIsConnected();
  const searchDebounceRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const Tech_Id = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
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

  const handleToggleFilter = useCallback(value => {
    if (value === 'all') {
      setActiveFilters(SECTIONS.map(s => s.key));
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
      try {
        const payload = {
          search: text,
          pageNumber: '1',
          pageSize: String(PAGE_SIZE),
        };
        const res = await GlobalSearchAsync(payload);
        console.log(res,'yfgrdytftfkyufgkyufu')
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
      Keyboard.dismiss();
    },
    [checkLocalPresence],
  );

  const handleSearch = useCallback(
    text => {
      setSearch(text);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

      if (text.length >= 3) {
        searchDebounceRef.current = setTimeout(() => {
          performSearch(text);
        }, SEARCH_DEBOUNCE_DELAY);
      } else {
        setSearchResults(null);
        setHighlightQuery('');
        setLocalIdSets({});
        setPageNumber(1);
        setHasMore(true);
      }
    },
    [performSearch],
  );

  const loadMoreResults = useCallback(async () => {
    const term = search.trim();
    if (loadingMoreRef.current || !hasMore || !searchResults || term.length < 3) return;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    try {
      const nextPage = pageNumber + 1;
      const payload = {
        search: term,
        pageNumber: String(nextPage),
        pageSize: String(PAGE_SIZE),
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
  }, [search, hasMore, searchResults, pageNumber, checkLocalPresence]);

  const handleNavigate = useCallback(
    async item => {
      if (item._type !== 'workOrders') return;
      const workOrderId = String(item.work_order_id);
      const workorderPreferences = useAuthStore.getState().preferences.work_order;
      const {assignmentId, customerName, custNo} = await new Promise(resolve => {
        db.transaction(tx => {
          tx.executeSql(
            `SELECT a.assignment_id, c.name AS customer_name, wo.customer_id
             FROM work_order wo
             LEFT JOIN assignment a ON a.work_order_id = wo.work_order_id
             LEFT JOIN customer c ON c.customer_id = wo.customer_id
             WHERE wo.interface_number = ? LIMIT 1`,
            [workOrderId],
            (_tx, res) => {
              if (res.rows.length) {
                const row = res.rows.item(0);
                resolve({
                  assignmentId: row.assignment_id ?? null,
                  customerName: row.customer_name ?? '',
                  custNo: row.customer_id ?? null,
                });
              } else {
                resolve({assignmentId: null, customerName: '', custNo: null});
              }
            },
            () => resolve({assignmentId: null, customerName: '', custNo: null}),
          );
        });
      });
      navigation.navigate(TOP_TABS_NAVIGATION, {
        sono: item.work_order_id,
        interfacenumber: item.interface_number,
        woName: item.name || '',
        customerName,
        custNo,
        woObject: item,
        screen: Strings.DETAILS,
        assignmentId,
        workorderPreferences,
      });
    },
    [navigation],
  );

  const onlineWorkOrderPress = useCallback(
    async item => {
      if (!isConnected) return;
      let assignments = [];
      try {
        assignments =
          typeof item.assignments === 'string'
            ? JSON.parse(item.assignments)
            : item.assignments ?? [];
      } catch (error) {
        assignments = [];
      }
      if (!assignments.length) return;

      // The search result may bundle assignments belonging to technicians other
      // than the logged-in one (or none matching at all) — download every
      // assignment's tech data so nothing is missing locally, and only use the
      // matching (or first) assignment to decide what to navigate with.
      const primaryAssignment =
        assignments.find(a => String(a.technician_code) === String(Tech_Id)) ??
        assignments[0];

      setWoDataFetch(true);
      try {
        let workOrderObjects = null;
        for (const assignment of assignments) {
          await ProcessTechDataApi({
            TechCode: assignment.technician_code,
            TechDate: 'Today',
            SponsorId: loggedInSponsor,
            WorkOrderNo: item.work_order_id,
            rowid: assignment.assignment_id,
            Operation: '2',
          });

          const listAsyncdata = await getTechDataApi(
            item.work_order_id,
            assignment.technician_code,
            assignment.sdate,
          );

          const woObjects = listAsyncdata?.data?.find(
            ({tableName}) => tableName === 'work_order',
          )?.objects;

          if (assignment?.assignment_id === primaryAssignment?.assignment_id) {
            workOrderObjects = woObjects;
          }
        }

        await processWoAttachmentApi(item.work_order_id).catch(error =>
          console.error('[GlobalSearch] processWoAttachmentApi error:', error),
        );

        if (workOrderObjects?.[0]) {
          const workorderPreferences = useAuthStore.getState().preferences.work_order;
          const navWoData = await fetchDetails(
            workOrderObjects[0]?.work_order_id,
            item.customer_id,
            workOrderObjects[0]?.interface_number,
            '',
            primaryAssignment.assignment_id,
            null,
          );

          await addAssignmentWithDetails(navWoData);
          navigation.navigate(TOP_TABS_NAVIGATION, {
            sono: workOrderObjects[0]?.work_order_id,
            interfacenumber: workOrderObjects[0]?.interface_number,
            custNo: item.customer_id,
            customerName: item.name || '',
            customerDesc: item.description || '',
            screen: Strings.WODETAIL,
            assignmentId: MathTruncStringHandler(primaryAssignment.assignment_id),
            workorderPreferences,
          });
        }
      } catch (error) {
        console.error('[GlobalSearch] onlineWorkOrderPress failed:', error);
      } finally {
        setWoDataFetch(false);
      }
    },
    [isConnected, Tech_Id, loggedInSponsor, addAssignmentWithDetails, navigation],
  );

  const handleCustomerNavigate = useCallback(
    async item => {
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
    [navigation],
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

  const downloadEquipmentToLocalDb = useCallback(
    async item => {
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
            from_screen: 'GlobalSearch',
          },
        });
      }
    },
    [navigation],
  );

  const downloadContactToLocalDb = useCallback(async item => {
    await postContactGlobalSearch(item.interface_number);
    const getResp = await getContactDataOnSearch(item.interface_number);
    if (getResp?.data) {
      // transaction_id and interface_number aren't columns on the local
      // contact table — inserting them makes SQLite reject the statement.
      const {transaction_id, interface_number, ...contactRow} = getResp.data;
      const insert_body = {
        objects: [contactRow],
        tableName: 'contact',
      };
      await insertOrReplaceBulkObjects(insert_body);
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
      setDownloadingKeys(prev => new Set(prev).add(item._key));
      try {
        if (item._type === 'customers') {
          await downloadCustomerToLocalDb(item);
        } else if (item._type === 'equipment') {
          await downloadEquipmentToLocalDb(item);
        } else {
          await downloadContactToLocalDb(item);
        }
        const apiField = API_ID_FIELD[item._type];
        setLocalIdSets(prev => {
          const set = new Set(prev[item._type] ?? []);
          set.add(String(item[apiField]));
          return {...prev, [item._type]: set};
        });
        if (item._type === 'customers') {
          setDownloadedItem(item);
          setDownloadSuccessModal(true);
        }
        return true;
      } catch (error) {
        console.error(`[GlobalSearch] ${item._type} download failed:`, error);
        return false;
      } finally {
        setDownloadingKeys(prev => {
          const next = new Set(prev);
          next.delete(item._key);
          return next;
        });
      }
    },
    [downloadCustomerToLocalDb, downloadEquipmentToLocalDb, downloadContactToLocalDb],
  );

  const handleDownloadSuccessConfirm = useCallback(() => {
    setDownloadSuccessModal(false);
    handleCustomerNavigate(downloadedItem);
  }, [handleCustomerNavigate, downloadedItem]);

  const handleCloseDownloadModal = useCallback(() => setDownloadSuccessModal(false), []);

  const handleSubmitSearch = useCallback(async () => {
    const term = search.trim();
    if (!term) return;
    const updated = [...searchHistory, {str: term}];
    setSearchHistory(updated);
    await saveSearchHistoryAsync(updated);
  }, [search, searchHistory]);

  const handleRecentSearchTap = useCallback(
    term => {
      setSearch(term);
      if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);
      performSearch(term);
    },
    [performSearch],
  );

  const hasResults = loading || searchResults;
  const hasHistory = searchHistory.length > 0;

  const flatData = useMemo(() => {
    if (!searchResults) return [];
    const results = [];
    for (const {key, label} of SECTIONS) {
      const records = searchResults[key];
      if (!records?.length) continue;
      if (activeFilters.length > 0 && !activeFilters.includes(key)) continue;
      results.push({
        _type: 'section_header',
        _key: `header-${key}`,
        _sectionKey: key,
        label,
        count: records.length,
      });
      records.forEach((item, i) => {
        results.push({...item, _type: key, _key: `${key}${i}`});
      });
    }
    return results;
  }, [searchResults, activeFilters]);

  const recentData = useMemo(
    () => [...searchHistory].reverse(),
    [searchHistory],
  );

  const renderRecentChip = useCallback(
    ({item}) => (
      <Pressable
        style={styles.recentChip}
        onPress={() => handleRecentSearchTap(item.str)}>
        <Text style={styles.recentChipText}>{item.str}</Text>
      </Pressable>
    ),
    [handleRecentSearchTap],
  );

  const renderItem = useCallback(
    ({item}) => {
      if (item._type === 'section_header') {
        return (
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionLabel}>{item.label}</Text>
            <Text style={styles.sectionCount}>{item.count} results</Text>
          </View>
        );
      }

      const section = SECTIONS.find(s => s.key === item._type);
      const ItemIcon = section?.Icon;
      let title = '';
      const lines = [];
      if (item._type === 'workOrders') {
        title = item.name;
        if (item.description) lines.push(item.description);
        if (item.status) lines.push(`Status: ${item.status}`);
        if (item.address) lines.push(item.address);
        if(item.work_order_id) lines.push(item.work_order_id)
      } else if (item._type === 'contacts') {
    console.log(item,'rhfubgdrffujrd')
        title = `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
        if (item?.telephone || item?.telephone_2) lines.push(item?.telephone || item?.telephone_2);
        if (item?.email) lines.push(item?.email);
      } else if (item._type === 'customers') {
        title = item.name;
        if (item.address) {
          const addressParts = [item.address, item.city, item.state, item.country, item.zip_code].filter(Boolean);
          lines.push(addressParts.join(', '));
        }
        if (item.telehone) lines.push(item.telehone);
        if (item.email) lines.push(item.email);
      } else if (item._type === 'equipment') {
        console.log(item,'ygeyfgedyfbegbfu')
        title = item?.equipment_type;
        if (item?.manufacturer_code) lines.push(`Manufacturer: ${item?.manufacturer_code}`);
        if (item?.model_number) lines.push(`Model: ${item?.model_number}`);
        if (item?.serial_number) lines.push(`SN: ${item?.serial_number}`);
      }

      const apiField = API_ID_FIELD[item._type];
      const isInDb = localIdSets[item._type]?.has(String(item[apiField])) ?? true;
      const isDownloading = downloadingKeys.has(item._key);

      return (
        <Pressable
          style={styles.resultRow}
          disabled={isDownloading}
          onPress={async () => {
            if (item._type === 'workOrders') {
              if (isInDb) {
                handleNavigate(item);
              } else {
                await onlineWorkOrderPress(item);
              }
              return;
            }
            if (item._type === 'equipment') {
              if (!isInDb) {
                await handleDownload(item);
              }
              return;
            }
            if (item._type === 'contacts') {
              await handleDownload(item);
              return;
            }
            if (item._type !== 'customers') return;
            if (isInDb) {
              handleCustomerNavigate(item);
              return;
            }
            await handleDownload(item);
          }}>
          <View style={styles.resultContent}>
            <View style={styles.resultTitleRow}>
              {ItemIcon && <ItemIcon width={20} height={20} />}
              <HighlightText
                style={styles.resultTitle}
                text={title}
                highlight={highlightQuery}
              />
            </View>
            {lines.map((line, i) => (
              <HighlightText
                key={i}
                style={styles.resultDetail}
                text={line}
                highlight={highlightQuery}
              />
            ))}
          </View>
          {item._type !== 'contacts' && !isInDb && (
            isDownloading ? (
              <View style={styles.downloadBtn}>
                <ActivityIndicator size="small" color={Colors.black3} />
              </View>
            ) : (
              <Pressable
                style={styles.downloadBtn}
                onPress={() => handleDownload(item)}
                hitSlop={8}>
                <DownloadIcon width={22} height={22} color={Colors.blue7} />
              </Pressable>
            )
          )}
        </Pressable>
      );
    },
    [
      highlightQuery,
      localIdSets,
      downloadingKeys,
      handleDownload,
      handleNavigate,
      onlineWorkOrderPress,
      handleCustomerNavigate,
    ],
  );

  const ListEmpty = useCallback(
    () => (
      <View style={TagSearchStyles.searchIsEmptyView}>
        <CustomText txtStyle={styles.emptyMsg} text={Strings.TAGSEARCHEMPTYMSG} />
      </View>
    ),
    [],
  );

  return (
    <View style={styles.container} pointerEvents={downloadingKeys?.size > 0 ? 'none' : 'auto'}>
      <GlobalSearchHeader
        navigation={navigation}
        onFilterPress={handleFilterPress}
        isFilterActive={activeFilters.length > 0}
        onLayout={handleHeaderLayout}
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

      {hasHistory && (
        <View style={styles.recentSection}>
          <Text style={styles.recentTitle}>Recent Search</Text>
          <FlatList
            data={recentData}
            keyExtractor={(_item, index) => `recent-${index}`}
            renderItem={renderRecentChip}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.recentChipRow}
          />
        </View>
      )}

      {loading ? (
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
      )}

      <GlobalSearchFilterModal
        visible={showFilter}
        onClose={handleCloseFilter}
        activeFilters={activeFilters}
        onToggleFilter={handleToggleFilter}
        fontSize={fontSize}
        dropdownTop={dropdownTop}
      />

      <ShowMessageModal
        messageModalVisible={downloadSuccessModal}
        showMessage="Customer downloaded successfully. Do you want to navigate to the customer?"
        multipleActions
        primaryResponseButton="Yes"
        secondaryResponseButton="No"
        handleMessageModal={handleDownloadSuccessConfirm}
        closeModal={handleCloseDownloadModal}
      />

      {woDataFetch && (
        <Modal
          visible={woDataFetch}
          transparent
          backdropColor="rgba(0,0,0,0.2)"
          style={styles.fetchModalRoot}>
          <View style={styles.fetchModalOverlay}>
            <View style={styles.fetchModalBox}>
              <ActivityIndicator size="large" color={Colors.blue7} />
              <Text style={styles.fetchModalText}>Please wait... fetching Data</Text>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};

export default GlobalSearch;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerWrapper: {
    backgroundColor: Colors.white,
  },
  headerRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: paddingValues.PADDING_10,
    paddingVertical: 10,
  },
  backButton: {
    width: 44,
  },
  headerTitle: fontSize => ({
    flex: 1,
    textAlign: 'center',
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  filterButton: {
    width: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  divider: {
    height: 2,
    width: '100%',
    backgroundColor: Colors.blue7,
  },
  searchCenter: {
    paddingTop: 12,
  },
  emptyIllustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchTop: {
    paddingTop: 12,
  },
  searchInput: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    height: 42,
    lineHeight: 20,
    paddingVertical: 0,
  },
  recentSection: {
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  recentTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    paddingHorizontal: paddingValues.PADDING_10,
    marginBottom: 8,
  },
  recentChipRow: {
    paddingHorizontal: paddingValues.PADDING_10,
    gap: 8,
  },
  loadMoreIndicator: {
    marginVertical: 16,
  },
  recentChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  recentChipText: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.blue7,
  },
  scrollView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  resultsContainer: {
    paddingBottom: 20,
    paddingTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 2,
    backgroundColor: Colors.white,
    marginTop: 0,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    fontSize: FontsValues.SEMIMEDIUM,
    textDecorationLine:'underline'
  },
  sectionCount: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray3,
    fontSize: FontsValues.SEMISMALL,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 14,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.gray5,
    shadowColor: Colors.black3,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  resultContent: {
    flex: 1,
  },
  downloadBtn: {
    paddingLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  resultTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
  },
  resultDetail: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray3,
    fontSize: FontsValues.SMALL,
    marginTop: 2,
  },
  emptyMsg: {
    textAlign: 'center',
    color: Colors.searchColor,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  highlight: {
    backgroundColor: '#FFE066',
    color: Colors.black3,
  },
  fetchModalRoot: {
    flex: 1,
  },
  fetchModalOverlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  fetchModalBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
    width: 260,
    paddingVertical: 24,
    borderRadius: 8,
  },
  fetchModalText: {
    marginTop: 12,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black3,
  },
});
