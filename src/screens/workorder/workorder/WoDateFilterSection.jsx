import React, {useCallback, useImperativeHandle, useMemo, useState} from 'react';
import {Alert, FlatList, StyleSheet, View} from 'react-native';
import Workorderstyles from './WorkorderStyles';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import WoCalendarModal from '../modals/calendarmodal/WoCalendarModal';
import WoFilterModal from '../modals/wofiltermodal/WoFilterModal';
import EquipmentWoCard from '../../equipment/workflows/EquipmentWoCard';
import WoAssignmentCard from './WoAssignmentCard';
import WoListSearchHeader from './WoListSearchHeader';
import WoMainList from './WoMainList';
import {getFilteredWoByDatesAsync, getSearchedWoByDatesAsync, workorderListAsync} from '../../../services/AuthService';
import {getLocalAssignmentDetails, getTechDataApi, ProcessTechDataApi, processWoAttachmentApi} from '../../../services/WorkOrderService';
import insertOrReplaceBulkObjects from '../../../sqlDatabase/DownloadWoData';
import {fetchDetails} from '../../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {MathTruncStringHandler} from '../../../components/MathTruncHandler';
import {useWorkOrderListStore} from '../Store/WorkOrderListStore';
import InternetConnectionCheck from '../../../components/molecules/InternetConnectionCheck';
import { useLoginDetailsStore } from '../../../store/globalStore';

const getDownloadKey = (item) => `${item?.interface_number}-${item?.assignment_id ?? 'na'}`;


const WoDateFilterSection = ({
  navigation,
  openModal,
  fontSize,
  isRefreshing,
  onRefresh,
  listRef,
}) => {
  const {workOrdersById} = useWorkOrderListStore.getState();
  const network = InternetConnectionCheck();

  const [search, setSearch] = useState('');
  const [datePickerStatus, setDatePickerStatus] = useState(false);
  const [selectedDates, setSelectedDates] = useState([]);
  const [dateFilteredResults, setDateFilteredResults] = useState(null);
  const [downloadingKeys, setDownloadingKeys] = useState(new Set());
  const [filterModalVisible, setFilterModalVisible] = useState(false);

  // Exposed so Workorder.js's Open/All toggle (getAssaignmentViaOpen) can clear
  // stale date-filter state that lives here, without owning it.
  useImperativeHandle(listRef, () => ({
    resetDateFilter: () => {
      setDateFilteredResults(null);
      setSelectedDates([]);
    },
  }), []);

  const onCalendarPress = useCallback(() => {
    setDatePickerStatus(true);
  }, []);

  const handleDatePickerModal = useCallback(() => {
    setDatePickerStatus(prev => !prev);
  }, []);

  const handleDatesApply = useCallback(async (dates) => {
    setSelectedDates(dates);
    if (!dates?.length) {
      setDateFilteredResults(null);
      setDatePickerStatus(false);
      return;
    }

    try {
      const res = await getFilteredWoByDatesAsync(dates);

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

      setDateFilteredResults(res?.data || []);

    } catch (error) {
      console.log('getFilteredWoByDatesAsync - error:', error);
      Alert.alert('Error', 'Failed to fetch work orders for the selected dates.');
      setDateFilteredResults([]);
    } finally {
      setDatePickerStatus(false);
    }
  }, []);

  const onFilterPress = useCallback(() => {
    setFilterModalVisible(true);
  }, []);

  const handleFilterApply = useCallback((filters) => {
    // TODO: wire up work order filtering with the selected filters
  }, []);

  const searchFilterFunction = useCallback(async (text = '') => {
    const searchText = text.trim().toLowerCase();
    const {workOrdersById: currentWorkOrdersById, transformWorkOrders} = useWorkOrderListStore.getState();

    if (!searchText) {
      transformWorkOrders({network, filterFn: () => true});
      setSearch(text);
      setDateFilteredResults(null);
      return;
    }
    setSearch(text);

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

    if (searchText.length < 3) {
      setDateFilteredResults(null);
      return;
    }

    try {
      const res = await getSearchedWoByDatesAsync(text.trim());
      setDateFilteredResults(res?.data || []);
    } catch (error) {
      console.log('getSearchedWoByDatesAsync - error:', error);
      Alert.alert('Error', 'Failed to search work orders.');
    }
  }, [network]);

  const handleDownloadWorkOrder = useCallback(async (item) => {
    const woNo = item?.interface_number;

    const downloadKey = getDownloadKey(item);
    if (!network) {
      Alert.alert('Error', 'Please connect to the internet to download this work order.');
      return;
    }
    if (!item?.assignment_id) {
      Alert.alert('', 'No assignment found for this work order.');
      return;
    }

    setDownloadingKeys(prev => new Set(prev).add(downloadKey));
    try {
      const localAssignment = await getLocalAssignmentDetails(item.assignment_id);

      let workOrderId = localAssignment?.work_order_id;
      let customerId = localAssignment?.customer_id ?? item?.customer_id;
      let interfaceNumber = localAssignment?.interface_number ?? woNo;
      if (!localAssignment) {
        const Sponsor = useLoginDetailsStore.getState()?.[Strings.SPONSOR]
        const assignments = item?.assignments?.length ? item.assignments : [item];

        for (const assignment of assignments) {
          await ProcessTechDataApi({
            TechCode: assignment?.technician_code,
            TechDate: 'Today',
            SponsorId: Sponsor,
            WorkOrderNo: item?.interface_number,
            rowid: assignment?.assignment_id,
            Operation: '2',
          });
        }
        const workFlowRes = await workorderListAsync(woNo ?? '');
        if (!workFlowRes?.data?.length) {
          Alert.alert('', 'Something went wrong.');
          return;
        }

        await insertOrReplaceBulkObjects(workFlowRes?.data);

        await processWoAttachmentApi(item?.interface_number).catch(error => console.error('processWoAttachmentApi error', error));

        const workOrderObjects = workFlowRes.data.find(({tableName}) => tableName === 'work_order')?.objects;
        if (!workOrderObjects?.[0]) {
          Alert.alert('', 'No assignment found for this work order.');
          return;
        }

        workOrderId = workOrderObjects[0]?.work_order_id;
        customerId = workOrderObjects[0]?.customer_id;
        interfaceNumber = workOrderObjects[0]?.interface_number;
      }

      const navWoData = await fetchDetails(
        workOrderId,
        customerId,
        interfaceNumber,
        item?.status,
        item.assignment_id,
        null,
      );
      const assignmentKey = MathTruncStringHandler(
        navWoData?.assignmentId ?? item.assignment_id,
      );
      useWorkOrderListStore.getState().setHasAdHocDownloads(true);
      const alreadyInStore = !!useWorkOrderListStore.getState().assignments[assignmentKey];
      if (!alreadyInStore) {
        await useWorkOrderListStore.getState().addAssignmentWithDetails(navWoData);
      }
    } catch (error) {
      console.error('[WoDateFilterSection] handleDownloadWorkOrder error:', error);
      Alert.alert('Error', 'Failed to download this work order.');
    } finally {
      setDownloadingKeys(prev => {
        const next = new Set(prev);
        next.delete(downloadKey);
        return next;
      });
    }
  }, [network]);

  const isDateFiltered = dateFilteredResults !== null;

  const findWorkOrderAssignmentMatch = (interfaceNumber, assignmentId) =>
    Object.entries(workOrdersById).find(([storeAssignmentId, wo]) => {
      const stored = wo?.interfacenumber ?? wo?.interface_number;
      if (String(stored) !== String(interfaceNumber)) return false;
      if (assignmentId == null) return true;
      return (
        String(storeAssignmentId) === String(assignmentId) ||
        String(wo?.assignmentId) === String(assignmentId)
      );
    });

  const buildAssignmentWorkOrder = (wo, assignment) => ({
    ...wo,
    status: assignment?.assign_status ?? wo?.status,
    scheduled: assignment?.sdate ?? wo?.work_order_date,
    scheduled_time: assignment?.stime,
    assignment_id: assignment?.assignment_id,
    technician_code: assignment?.technician_code,
  });

  const flattenedDateFilteredResults = useMemo(() => {
    if (!isDateFiltered) return null;
    const flattened = [];
    for (const wo of dateFilteredResults) {
      const assignments = wo?.assignments?.length ? wo.assignments : [null];
      assignments.forEach((assignment, idx) => {
        const key = `wo-${wo?.interface_number}-${assignment?.assignment_id ?? idx}`;
        const match = findWorkOrderAssignmentMatch(wo?.interface_number, assignment?.assignment_id);
        if (match) {
          flattened.push({ matched: true, assignmentId: match[0], key });
          return;
        }
        flattened.push({
          matched: false,
          workOrder: buildAssignmentWorkOrder(wo, assignment),
          key,
        });
      });
    }
    return flattened;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDateFiltered, dateFilteredResults, workOrdersById]);

  return (
    <View style={styles.container}>
      { isDateFiltered ? (
        <FlatList
          data={flattenedDateFilteredResults}
          keyExtractor={(item) => item?.key}
          initialNumToRender={5}
          refreshing={isRefreshing}
          onRefresh={onRefresh}
          keyboardShouldPersistTaps="always"
          contentContainerStyle={styles.contanerContainer}
          ListHeaderComponent={
            <WoListSearchHeader
              search={search}
              onSearchChange={searchFilterFunction}
              onCalendarPress={onCalendarPress}
              onFilterPress={onFilterPress}
            />
          }
          renderItem={({ item }) => {
            if (!item.matched) {
              const wo = item.workOrder;
              return (
                <EquipmentWoCard
                  item={wo}
                  fontSize={fontSize}
                  isFetching={downloadingKeys.has(getDownloadKey(wo))}
                  isDownloading={downloadingKeys.has(getDownloadKey(wo))}
                  onPress={handleDownloadWorkOrder}
                  onDownloadPress={handleDownloadWorkOrder}
                />
              );
            }
            return (
              <WoAssignmentCard
                assignmentId={item.assignmentId}
                navigation={navigation}
                openModal={openModal}
              />
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <CustomText
                txtStyle={Workorderstyles.noWoTxt(fontSize)}
                text={Strings.THEREARENOWOTODISPLAY}
              />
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
          onSearchChange={searchFilterFunction}
          onCalendarPress={onCalendarPress}
          onFilterPress={onFilterPress}
        />
      )}

      {datePickerStatus && (
        <WoCalendarModal
          visible={datePickerStatus}
          initialDates={selectedDates}
          onApply={handleDatesApply}
          onClose={() => handleDatePickerModal()}
        />
      )}

      {filterModalVisible && (
        <WoFilterModal
          visible={filterModalVisible}
          onClose={() => setFilterModalVisible(false)}
          onApply={handleFilterApply}
        />
      )}
    </View>
  );
};

export default WoDateFilterSection;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: 'white' },
  emptyContainer: {flex: 1, justifyContent: 'center', alignItems: 'center'},
  contanerContainer: {flexGrow: 1},
});
