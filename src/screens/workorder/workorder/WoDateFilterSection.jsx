import React, {useCallback, useImperativeHandle, useMemo, useRef, useState} from 'react';
import {Alert, FlatList, Linking, StyleSheet, View} from 'react-native';
import moment from 'moment';
import Strings from '../../../utils/Strings';
import EmptyListView from '../../../components/molecules/EmptyListView';
import WoFilterModal from '../modals/wofiltermodal/WoFilterModal';
import WoAssignmentCard from './WoAssignmentCard';
import WoListSearchHeader from './WoListSearchHeader';
import WoMainList from './WoMainList';
import {WORK_ORDER_TOUR_ID} from './WorkOrderWalkthrough';
import WoTaskItem from '../../task/components/list/WoTaskItem';
import {taskMatchesSearch} from '../../task/components/list/WoTaskCard';
import useTaskStore from '../../../store/UseTaskStore';
import EstimateCard from '../../estimate/list/EstimateCard';
import useEstimateStore from '../../estimate/store/useEstimateStore';
import {getFilteredWoByDatesAsync, getSearchedWoByDatesAsync} from '../../../services/AuthService';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import useIsConnected from '../../../components/atoms/useIsConnected';
import {
  clearRemotePreviews,
  findDownloadedAssignmentKey,
  compareRemoteRowsBySchedule,
  remotePreviewKey,
  remoteRowSchedule,
  seedRemotePreviews,
} from './workOrderUtils/RemoteWorkOrderPreview';
import {renameText} from '../../../Hooks/usePageNames';
import {useRolePermission, useRolePermissionNotDenied, useRolePermissionUnlessDenied} from '../../../utils/rolePermissions';
// import {openRouteForStops} from '../../../components/molecules/MapUtil';
import {loadDivisionLocation, resolveStopCoordinates} from '../../../components/molecules/MapUtil';
import {
  ROUTE_NOTES,
  ROUTE_WO_COUNT,
  fromApiWorkOrder,
  fromStoreWorkOrder,
  openWoRoute,
} from './workOrderUtils/WoRouteToGoogleMaps';
import {geocodeAddressChunk, getDevicePosition, reverseGeocodeCountry} from '../../../services/GeoService';
import WoRouteMessageModal from '../modals/routemapmodal/WoRouteMessageModal';
import {defaultListWindowFilter} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {
  applyListOrder,
  estimateItemKey,
  estimateSortValue,
  scheduleSortValue,
  taskItemKey,
  woItemKey,
} from '../Store/woListItems';
import {useWoListOrderStore} from '../Store/WoListOrderStore';
import {arrangeListRows, hasListFilters, listRowFields} from './workOrderUtils/woListSort';

const fillIn = (text, params) =>
  Object.entries(params).reduce((out, [key, value]) => out.split(`{${key}}`).join(String(value)), text);

// The logged-in division's address as the route's start (its saved coordinates,
// else its address geocoded); null when it has neither.
const getDivisionStart = async () => {
  const division = await loadDivisionLocation();
  return division ? resolveStopCoordinates(division) : null;
};

// One modal body for everything openWoRoute reports.
const routeNotesMessage = notes =>
  notes
    .map(note => {
      switch (note.code) {
        case ROUTE_NOTES.LOAD_FAILED: return Strings.WO_ROUTE_LOAD_FAILED;
        case ROUTE_NOTES.NO_LOCATIONS: return Strings.WO_ROUTE_NO_LOCATIONS;
        case ROUTE_NOTES.OPEN_FAILED: return Strings.WO_ROUTE_OPEN_FAILED;
        case ROUTE_NOTES.ABROAD: return Strings.WO_ROUTE_ABROAD;
        case ROUTE_NOTES.ABROAD_DIVISION: return Strings.WO_ROUTE_ABROAD_DIVISION;
        case ROUTE_NOTES.TOO_MANY_STOPS:
          return fillIn(Strings.WO_ROUTE_TOO_MANY_STOPS, {n: note.shown, total: note.total});
        case ROUTE_NOTES.NO_LOCATION_COUNT:
          return fillIn(Strings.WO_ROUTE_NO_LOCATION_COUNT, {n: note.count});
        default: return '';
      }
    })
    .filter(Boolean)
    .map(text => renameText(text))
    .join('\n\n');

// Same time: work order, then task, then estimate (as the default list).
const WO_RANK = 0;
const TASK_RANK = 1;
const ESTIMATE_RANK = 2;

const getTodayDateString = () => moment().format('YYYY-MM-DD');


const WoDateFilterSection = ({
  navigation,
  openModal,
  fontSize,
  isRefreshing,
  onRefresh,
  listRef,
  getAssaignmentViaOpen
}) => {
  const {workOrdersById, techniciansById} = useWorkOrderListStore.getState();
  // Subscribed (not getState) so today's rows track downloads/status changes.
  const allWoAssignAndWoIdsMaster = useWorkOrderListStore(state => state.allWoAssignAndWoIdsMaster);
  // Whether the default (unfiltered) list has any work orders, for the car icon.
  const hasMainListWorkOrders = useWorkOrderListStore(state => (state.allWoAssignAndWoIds?.length ?? 0) > 0);
  // The order picked in the Filters sheet (Sort by + ascending / descending).
  const listSort = useWoListOrderStore(state => state.listSort);
  // And its filters (statuses, call types ticked).
  const listFilters = useWorkOrderListStore(state => state.listFilters);
  const network = useIsConnected();
  const estimateIds = useEstimateStore(state => state.estimateIds);
  const estimatesById = useEstimateStore(state => state.estimatesById);
  const taskIds = useTaskStore(state => state.taskIds);
  const tasksById = useTaskStore(state => state.tasksById);
  // workOrders.task.view off: no tasks in the date-filter / search results.
  const canViewTasks = useRolePermission('workOrders.task.view');
  const visibleTaskIds = useMemo(() => (canViewTasks ? taskIds : []), [canViewTasks, taskIds]);

  const [search, setSearch] = useState('');
  const [selectedDates, setSelectedDates] = useState([]);
  const [dateFilteredResults, setDateFilteredResults] = useState(null);
  // Today is never fetched from the API - when it is part of the applied date
  // filter, its rows come from the assignments already in zustand.
  const [dateFilterIncludesToday, setDateFilterIncludesToday] = useState(false);
  const [filterModalVisible, setFilterModalVisible] = useState(false);
  const latestSearchRef = useRef('');
  // The API query behind the rows the list shows ({dates} or {search}), so the
  // route can ask for every match, not just the list's page. null: local rows only.
  const remoteQueryRef = useRef(null);
  // Car icon: shown unless the role sets workOrders.list.locationMap to false.
  // Every user of this app is a technician, and this is the Work Orders list.
  const canShowRoute = useRolePermissionNotDenied('workOrders.list.locationMap');
  const routeBusyRef = useRef(false);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeMessage, setRouteMessage] = useState('');

  // Every results change goes through here. Non-empty results were seeded (which replaced the old
  // previews); when the list stops showing API rows, their previews are dropped.
  const showResults = useCallback(results => {
    if (!results?.length) clearRemotePreviews();
    setDateFilteredResults(results);
  }, []);

  // Exposed so Workorder.js's Open/All toggle (getAssaignmentViaOpen) can clear
  // stale date-filter state that lives here, without owning it.
  useImperativeHandle(listRef, () => ({
    resetDateFilter: () => {
      remoteQueryRef.current = null;
      showResults(null);
      setDateFilterIncludesToday(false);
      setSelectedDates([]);
    },
  }), [showResults]);

  const handleDatesApply = useCallback(async (dates) => {
    setSelectedDates(dates);
    remoteQueryRef.current = null;
    if (!dates?.length) {
      showResults(null);
      setDateFilterIncludesToday(false);
      const assignmentFilterMode = useWorkOrderListStore.getState().assignmentFilterMode;
      await getAssaignmentViaOpen(assignmentFilterMode == 'open' ? true: false);
      return;
    }

    const today = getTodayDateString();
    const otherDates = dates.filter(date => date !== today);
    setDateFilterIncludesToday(dates.includes(today));

    // Only today selected - everything needed is already in zustand.
    if (!otherDates.length) {
      showResults([]);
      return;
    }

    try {
      const res = await getFilteredWoByDatesAsync(otherDates);

      // console.log('getFilteredWoByDatesAsync - response:', res);
      // const assignments = useWorkOrderListStore.getState().assignments;

      // // Drop any assignment we already have locally (in zustand) — no need to
      // // show it as downloadable again.
      // const filteredData = (res?.data || [])
      //   .map((wo) => ({
      //     ...wo,
      //     assignments: (wo?.assignments || []).filter(
      //       (assignment) => !assignments[assignment?.assignment_id],
      //     ),
      //   }))
      //   .filter((wo) => wo.assignments.length > 0);

      const results = Array.isArray(res?.data) ? res.data : [];
      // Rows not on the device render through WoCard, so their store entries go in first.
      await seedRemotePreviews(results);
      remoteQueryRef.current = {dates: otherDates};
      showResults(results);

    } catch (error) {
      console.error('getFilteredWoByDatesAsync - error:', error);
      Alert.alert('Error', renameText('Failed to fetch work orders for the selected dates.'));
      showResults([]);
    }
  }, [showResults]);

  const onFilterPress = useCallback(() => {
    setFilterModalVisible(true);
  }, []);

  // The Filters sheet's last Search (sort, statuses, call types): it opens as it was left.
  const [sheetFilters, setSheetFilters] = useState(null);
  // ...except the sort, read from the store: it is kept across app restarts,
  // and saving a reorder puts it back to the usual (Date ascending).
  const sheetInitialFilters = useMemo(
    () => ({...(sheetFilters || {}), sort: listSort.sort, sortOrder: listSort.order}),
    [sheetFilters, listSort],
  );

  // The Filters sheet's Search: the list's order (Sort by + direction) and only
  // the cards with a ticked status / call type (none ticked: all). Both are kept
  // in the store, so every rebuild of the list keeps them (woListSort: arrangeListRows).
  const handleFilterApply = useCallback((filters) => {
    setSheetFilters(filters);
    const {setListFilters} = useWorkOrderListStore.getState();
    useWoListOrderStore.getState().setListSort({sort: filters?.sort, order: filters?.sortOrder});
    setListFilters({statuses: filters?.status, callTypes: filters?.callTypeCodes});
  }, []);

  const searchFilterFunction = useCallback(async (text = '') => {
    const searchText = text.trim().toLowerCase();
    const {workOrdersById: currentWorkOrdersById, transformWorkOrders} = useWorkOrderListStore.getState();
    latestSearchRef.current = searchText;
    remoteQueryRef.current = null;

    if (!searchText) {
      // Back to the default list: only the view-limit window's days, not
      // work orders downloaded from the calendar for other days.
      transformWorkOrders({network, filterFn: defaultListWindowFilter()});
      setSearch(text);
      showResults(null);
      setDateFilterIncludesToday(false);
      return;
    }
    setSearch(text);
    // Search reuses dateFilteredResults for its API hits; today's zustand rows
    // belong to the date filter only.
    setDateFilterIncludesToday(false);

    const searchResults = Object.values(currentWorkOrdersById)?.filter(item => {
      if (!item) return false;

      const address = item?.woAdress || {};

      const valuesToSearch = [
        item?.interfacenumber || item?.interface_number,
        item?.id,
        item?.description,
        item?.name,
        item?.Customer?.name,
        address?.street_1,
        address?.city || item?.city,
        address?.state || item?.state,
        address?.country || item?.country,
        address?.zip || item?.zip_code,
      ];

      const fieldMatch = valuesToSearch.some(value =>
        value?.toString().toLowerCase().includes(searchText)
      );

      const tagMatch = item?.tags?.some(tag =>
        tag?.name?.toLowerCase().includes(searchText)
      );

      return fieldMatch || tagMatch;
    });

    transformWorkOrders({
      network,
      filterFn: ({assignmentId}) =>
        searchResults.some(result => Number(result.assignmentId) === Number(assignmentId)),
    });

    const isNumericSearch = /^\d+$/.test(searchText);
    if (!isNumericSearch || searchText.length < 3) {
      showResults(null);
      return;
    }

    try {
      const res = await getSearchedWoByDatesAsync(searchText);
      if (latestSearchRef.current !== searchText) return;
      const results = Array.isArray(res?.data) ? res.data : [];
      await seedRemotePreviews(results, {isCurrent: () => latestSearchRef.current === searchText});
      if (latestSearchRef.current !== searchText) return;
      remoteQueryRef.current = {search: searchText};
      showResults(results);
    } catch (error) {
      console.error('getSearchedWoByDatesAsync - error:', error);
      Alert.alert('Error', renameText('Failed to search work orders.'));
    }
  }, [network, showResults]);

  const isDateFiltered = dateFilteredResults !== null;
  const canReorder = useRolePermissionUnlessDenied('workOrders.list.reorder');
  const savedOrder = useWoListOrderStore(state => state.order);
  // The calendar's Reset selects today, so Reset + Apply is a date filter of
  // today alone: today's rows, which the tech can still reorder (sort icon
  // stays, and their saved order applies). Any other day, or a search, hides it.
  const isTodayOnly =
    isDateFiltered &&
    !search.trim() &&
    selectedDates.length === 1 &&
    selectedDates[0] === getTodayDateString();

  // The reorder screen works on the whole default list, so any search is cleared first.
  const onReorderPress = useCallback(() => {
    if (search) searchFilterFunction('');
    navigation.navigate(Strings.WO_LIST_REORDER_SCREEN);
  }, [navigation, search, searchFilterFunction]);

  const flattenedDateFilteredResults = useMemo(() => {
    if (!isDateFiltered) return null;
    const flattened = [];

    // Every row carries sortAt (its scheduled date + time on one local clock) and
    // a rank; the whole list is sorted by them at the end, so estimates, tasks,
    // today's work orders and the API's work orders mix by schedule.

    // Estimates dated on a selected day (local estimate_date, the day the card shows).
    // Only for a date filter, not for search results.
    if (selectedDates.length > 0 && !search.trim()) {
      const days = new Set(selectedDates);
      estimateIds.forEach(estimateId => {
        const date = estimatesById[estimateId]?.estimate_date;
        const day = date ? moment(date).format('YYYY-MM-DD') : null;
        if (day && days.has(day)) {
          flattened.push({estimateId, key: `estimate-${estimateId}`, listKey: estimateItemKey(estimateId), sortAt: estimateSortValue(date), rank: ESTIMATE_RANK});
        }
      });
      // Tasks scheduled on a selected day.
      visibleTaskIds.forEach(taskId => {
        const task = tasksById[taskId];
        const day = String(task?.scheduled ?? '').slice(0, 10);
        if (days.has(day)) {
          flattened.push({taskId, key: `task-${taskId}`, listKey: taskItemKey(taskId), sortAt: scheduleSortValue(task?.scheduled, task?.scheduled_time), rank: TASK_RANK});
        }
      });
    }

    // A search (here: a work order number sent to the API) also lists the
    // tasks that match it locally.
    if (search.trim()) {
      visibleTaskIds.forEach(taskId => {
        const task = tasksById[taskId];
        if (taskMatchesSearch(task, search)) {
          flattened.push({taskId, key: `task-${taskId}`, sortAt: scheduleSortValue(task?.scheduled, task?.scheduled_time), rank: TASK_RANK});
        }
      });
    }

    // Today's assignments from zustand (today is never fetched from the API).
    if (dateFilterIncludesToday) {
      const today = getTodayDateString();
      (allWoAssignAndWoIdsMaster || [])
        .filter(item => String(item?.scheduled ?? '').slice(0, 10) === today)
        .sort((a, b) =>
          `${a.scheduled}T${a.scheduled_time}`.localeCompare(`${b.scheduled}T${b.scheduled_time}`),
        )
        .forEach(item => {
          flattened.push({
            assignmentId: item.assignmentId,
            key: `today-${item.assignmentId}`,
            listKey: woItemKey(item.assignmentId),
            sortAt: scheduleSortValue(item.scheduled, item.scheduled_time),
            rank: WO_RANK,
          });
        });
    }

    // One card per assignment, ordered by schedule (date + converted stime).
    const apiRows = [];
    for (const wo of Array.isArray(dateFilteredResults) ? dateFilteredResults : []) {
      const assignments = wo?.assignments?.length ? wo.assignments : [null];
      assignments.forEach((assignment, idx) => apiRows.push({wo, assignment, idx}));
    }
    // compareRemoteRowsBySchedule first: it settles equal times by the raw stime,
    // and the final sort keeps that order (Array.sort is stable).
    apiRows.sort(compareRemoteRowsBySchedule).forEach(({wo, assignment, idx}) => {
      const schedule = remoteRowSchedule({wo, assignment});
      // Downloaded rows use their real assignment; the rest use the preview seedRemotePreviews stored.
      const downloadedKey = findDownloadedAssignmentKey(workOrdersById, wo?.interface_number, assignment?.assignment_id, techniciansById);
      flattened.push({
        assignmentId: downloadedKey ?? remotePreviewKey(wo, assignment),
        // Changes once the row is downloaded, so the card remounts on its real data.
        key: `wo-${wo?.interface_number}-${assignment?.assignment_id ?? idx}-${downloadedKey ? 'local' : 'remote'}`,
        sortAt: scheduleSortValue(schedule.scheduled, schedule.scheduled_time),
        rank: WO_RANK,
      });
    });

    // One timeline, earliest first; no date at the bottom.
    const sorted = flattened.sort((a, b) => {
      if (a.sortAt !== b.sortAt) return a.sortAt < b.sortAt ? -1 : 1;
      return a.rank - b.rank;
    });
    // Today alone: the tech's saved order on top, as in the default list.
    const ordered =
      !isTodayOnly || !canReorder
        ? sorted
        : applyListOrder(sorted.map(row => ({key: row.listKey, row})), savedOrder).map(({row}) => row);
    // Then the Filters sheet's filters (statuses, call types ticked) and sort
    // (Sort by + direction) for every card; a sort starts from the scheduled
    // timeline, the usual one (Date ascending) shows `ordered`.
    return arrangeListRows({
      scheduledRows: sorted,
      usualRows: ordered,
      listSort,
      listFilters,
      getFields: row => listRowFields(row, {workOrdersById, tasksById, estimatesById}),
    });
  }, [isDateFiltered, dateFilteredResults, workOrdersById, techniciansById, dateFilterIncludesToday, allWoAssignAndWoIdsMaster, selectedDates, search, estimateIds, estimatesById, visibleTaskIds, tasksById, isTodayOnly, canReorder, savedOrder, listSort, listFilters]);

  // Car icon: route in Google Maps from the current location through the listed
  // work orders, in list order. Coordinates come from the customer; the work
  // order's address is used when they are missing.
  // const onVehiclePress = useCallback(() => {
  //   const state = useWorkOrderListStore.getState();
  //   const assignmentIds = isDateFiltered
  //     ? (flattenedDateFilteredResults || []).filter(item => item.assignmentId != null).map(item => item.assignmentId)
  //     : state.allWoAssignAndWoIds.map(item => item.assignmentId);
  //
  //   const stops = assignmentIds.map(assignmentId => {
  //     const address = state.workOrdersById[assignmentId]?.woAdress || {};
  //     const customer = state.customersById[state.assignments[assignmentId]?.customerId];
  //     return {
  //       latitude: customer?.latitude,
  //       longitude: customer?.longitude,
  //       address: [address.street_1, address.city, address.state, address.zip, address.country].filter(Boolean).join(', '),
  //     };
  //   });
  //   openRouteForStops(stops);
  // }, [isDateFiltered, flattenedDateFilteredResults]);

  // The car icon hides when the list shows no work orders: no stops to route.
  // Tasks and estimates aren't route stops, so only assignment rows count.
  const hasRouteStops = isDateFiltered
    ? (flattenedDateFilteredResults || []).some(item => item?.assignmentId != null)
    : hasMainListWorkOrders;

  // Every work order the current filters match: the downloaded rows the list
  // shows, plus, when the list came from an API query, that query again with
  // ROUTE_WO_COUNT rows instead of the list's page size.
  const loadRouteWorkOrders = useCallback(async () => {
    const state = useWorkOrderListStore.getState();
    const localIds = isDateFiltered
      ? (flattenedDateFilteredResults || [])
          .map(item => item.assignmentId)
          .filter(id => id != null && !state.workOrdersById[id]?.isRemotePreview)
      : state.allWoAssignAndWoIds.map(item => item.assignmentId);
    const rows = localIds.map(id => fromStoreWorkOrder(state.workOrdersById[id], id)).filter(Boolean);

    const query = isDateFiltered ? remoteQueryRef.current : null;
    if (query) {
      const res = query.dates
        ? await getFilteredWoByDatesAsync(query.dates, 1, ROUTE_WO_COUNT)
        : await getSearchedWoByDatesAsync(query.search, 1, ROUTE_WO_COUNT);
      if (!Array.isArray(res?.data)) throw new Error('Work orders for the route did not load');
      res.data.forEach(wo => rows.push(fromApiWorkOrder(wo)));
    }
    // A work order with several assignments is one place on the route.
    const byId = new Map();
    rows.forEach(row => {
      if (!byId.has(row.id)) byId.set(row.id, row);
    });
    return [...byId.values()];
  }, [isDateFiltered, flattenedDateFilteredResults]);

  // Google Maps (the app) shows the route; nothing is drawn here. Fix lead
  // time: a change here reaches technicians ~2 days after store approval.
  const onVehiclePress = useCallback(async () => {
    if (routeBusyRef.current) return;
    routeBusyRef.current = true;
    setRouteLoading(true);
    try {
      const {notes} = await openWoRoute({
        loadWorkOrders: loadRouteWorkOrders,
        getPosition: getDevicePosition,
        geocodeChunk: geocodeAddressChunk,
        reverseCountry: reverseGeocodeCountry,
        getDivisionStart,
        openUrl: url => Linking.openURL(url),
      });
      const message = routeNotesMessage(notes);
      if (message) setRouteMessage(message);
    } finally {
      routeBusyRef.current = false;
      setRouteLoading(false);
    }
  }, [loadRouteWorkOrders]);

  return (
    <View style={styles.container}>
      <WoListSearchHeader
        search={search}
        onSearchChange={searchFilterFunction}
        onVehiclePress={onVehiclePress}
        showRouteButton={canShowRoute && hasRouteStops}
        routeLoading={routeLoading}
        onFilterPress={onFilterPress}
        // The filter icon shows when statuses / call types are filtering the list.
        filterActive={hasListFilters(listFilters)}
      />
      { isDateFiltered ? (
        <FlatList
          data={flattenedDateFilteredResults}
          keyExtractor={(item) => item?.key}
          initialNumToRender={5}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.contanerContainer}
          renderItem={({ item }) =>
            item.estimateId != null ? (
              <EstimateCard estimateId={item.estimateId} navigation={navigation} openModal={openModal} />
            ) : item.taskId != null ? (
              <WoTaskItem taskId={item.taskId} />
            ) : (
              <WoAssignmentCard
                assignmentId={item.assignmentId}
                navigation={navigation}
                openModal={openModal}
                walkthroughTourId={WORK_ORDER_TOUR_ID}
              />
            )
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <EmptyListView message={Strings.THEREARENOWOTODISPLAY}  />
            </View>
          }
        />
      ) : (
        <WoMainList
          navigation={navigation}
          openModal={openModal}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
          search={search}
        />
      )}

      {filterModalVisible && (
        <WoFilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleFilterApply}
          // The list's date filter, picked in the sheet's calendar.
          calendarDates={selectedDates}
          onApplyDates={handleDatesApply}
          isOnline={network}
          initialFilters={sheetInitialFilters}
          // The list's search, also in the sheet (above the calendar).
          searchText={search}
          onSearchText={searchFilterFunction}
          // Reorder List (drag the cards into an order), from the Filters sheet:
          // when the role may reorder, and for the default list or today alone.
          onReorderPress={canReorder && (!isDateFiltered || isTodayOnly) ? onReorderPress : undefined}
        />
      )}

      <WoRouteMessageModal message={routeMessage} onClose={() => setRouteMessage('')} />
    </View>
  );
};

export default WoDateFilterSection;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  contanerContainer: {flexGrow: 1},
});
