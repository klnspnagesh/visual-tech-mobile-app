import React, {useEffect, useRef, useState} from 'react';
import {View, Text, Pressable, Alert, StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {KeyboardAwareScrollView} from 'react-native-keyboard-controller';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';

import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {useFontSize} from '../../components/FontSizeContext';
import TaskScreenHeader from './components/sections/TaskScreenHeader';
import TaskFields from './components/sections/TaskFields';
import WorkOrderErrorModal from '../workorder/workorder/modals/WorkOrderErrorModal';
import {getTaskScheduleTypesAync, getTaskLandMarksAddressAync, createTaskAsync} from '../../services/TaskService';
import {getAllExistedCustomers} from '../../sqlDatabase/LocalDbComponents/DbAllCustomers';
import {fetchWoListBasedOnTech} from '../../sqlDatabase/LocalDbComponents/DbWorkOrderoffline';
import {SubNavigation} from '../../navigation/SubNavigation';
import {useLoginDetailsStore} from '../../store/globalStore';
import Strings from '../../utils/Strings';
import {storeCreatedTask} from './utils/taskLocalData';
import {create_task_test_ids} from '../../utils/AutomationTestId';
import {loadAllDropdownData} from '../equipment/components/EquipDropDownAPI';
import {
  STATUS_REFERENCE_TYPES,
  filterStatusesByReferenceType,
} from '../../utils/statusReferenceTypes';

const ALLOWED_SCHEDULE_TYPES = ['customer', 'float', 'wo'];

// Same source as the work order form: the local `status` table, work-order statuses
// (reference_type includes 100), shown and saved by name.
const toTaskStatusOption = row => ({
  id: row.status_id,
  name: row.status?.trim() ?? '',
});

const CreateTaskScreen = ({route, navigation}) => {
  const {fontSize} = useFontSize();
  const [activeDropdownId, setActiveDropdownId] = useState(null);
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [taskInfoExpanded, setTaskInfoExpanded] = useState(true);

  const [technicianObj, setTechnicianObj] = useState(() => ({
    technician_code: useLoginDetailsStore.getState()?.[Strings.TECH_ID],
    name: useLoginDetailsStore.getState()?.[Strings.TECH_NAME],
  }));
  const [taskTypeObj, setTaskTypeObj] = useState({});
  const [taskTypeOptions, setTaskTypeOptions] = useState([]);
  const screenRef = useRef(null);
  const [statusObj, setStatusObj] = useState({});
  const [taskStatusOptions, setTaskStatusOptions] = useState([]);
  const [taskName, setTaskName] = useState('');
  const [addressOptions, setAddressOptions] = useState([]);
  const [addressObj, setAddressObj] = useState({});
  const [cityText, setCityText] = useState('');
  const [stateText, setStateText] = useState('');
  const [zipText, setZipText] = useState('');
  const [countryText, setCountryText] = useState('');
  const [description, setDescription] = useState('');
  const [customerOptions, setCustomerOptions] = useState([]);
  const [customerObj, setCustomerObj] = useState({});
  const [woOptions, setWoOptions] = useState([]);
  const [woObj, setWoObj] = useState({});
  const [ettc, setEttc] = useState('');
  const [taskDate, setTaskDate] = useState(new Date());
  const [taskTime, setTaskTime] = useState(new Date());
  const [validationErrors, setValidationErrors] = useState({});
  const [errorModal, setErrorModal] = useState(false);
  const [modalErrors, setModalErrors] = useState([]);

  const [datePickerVisible, setDatePickerVisible] = useState(false);
  const [timePickerVisible, setTimePickerVisible] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleBgColorForDropDown = isTrue => {
    setBgColorHandle(isTrue);
  };

  const handleTechFromStorage = async selectedTechs => {
    if (selectedTechs?.[0]) {
      setTechnicianObj(selectedTechs[0]);
      setValidationErrors(prev => ({...prev, technician_Err: false}));
    }
  };

  const handleAddressSelect = item => {
    setAddressObj(item);
    setCityText(item?.city ?? item?.City ?? item?.city_name ?? item?.CityName ?? '');
    setStateText(item?.state ?? item?.State ?? item?.state_name ?? item?.StateName ?? '');
    setZipText(item?.zip_code ?? item?.ZipCode ?? item?.zip ?? item?.Zip ?? '');
    setCountryText(item?.country ?? item?.Country ?? item?.country_name ?? item?.CountryName ?? '');
    setValidationErrors(prev => ({...prev, address_Err: false}));
  };

  // A different task type asks for a different link (customer, work order or
  // address only), so what was picked for the old type is cleared.
  const handleTaskTypeSelect = item => {
    if (item?.scheduleType !== taskTypeObj?.scheduleType) {
      setCustomerObj({});
      setWoObj({});
      setAddressObj({});
      setCityText('');
      setStateText('');
      setZipText('');
      setCountryText('');
      setValidationErrors(prev => ({...prev, customer_Err: false, wo_Err: false, address_Err: false}));
    }
    setTaskTypeObj(item);
    setValidationErrors(prev => ({...prev, taskType_Err: false}));
  };

  const handleSelectTechnician = () => {
    SubNavigation({
      to: 'AllTechnicians',
      navigation: navigation,
      params: {
        getTechFromStorage: handleTechFromStorage,
        singleSelect: true,
        workOrderData: {
          technician_code: technicianObj?.technician_code
            ? [technicianObj.technician_code]
            : 0,
          work_order_id: 0,
        },
      },
    });
  };

  useEffect(() => {
    const fetchTaskTypes = async () => {
      try {
        const res = await getTaskScheduleTypesAync();
        const list = Array.isArray(res) ? res : res?.data ?? [];
        const filtered = list.filter(item =>
          ALLOWED_SCHEDULE_TYPES.includes(item?.schedule_type?.toLowerCase()),
        );
        const normalized = filtered.map(item => ({
          id: item?.schedule_type_id ?? item?.schedule_type_code,
          name: `${item?.schedule_type_code} - ${item?.schedule_type_description}`,
          code: item?.schedule_type_code,
          scheduleType: item?.schedule_type?.toLowerCase(),
        }));
        setTaskTypeOptions(normalized);
      } catch (error) {
        setTaskTypeOptions([]);
      }
    };

    fetchTaskTypes();
  }, []);

  useEffect(() => {
    let isActive = true;
    loadAllDropdownData()
      .then(data => {
        if (!isActive) return;
        setTaskStatusOptions(
          filterStatusesByReferenceType(data?.allStatus, STATUS_REFERENCE_TYPES.WORK_ORDER)
            .map(toTaskStatusOption)
            .filter(option => option.name),
        );
      })
      .catch(error => {
        console.error('Error loading task statuses:', error);
        if (isActive) setTaskStatusOptions([]);
      });
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    const fetchAddresses = async () => {
      try {
        const res = await getTaskLandMarksAddressAync();
        const list = Array.isArray(res)
          ? res
          : res?.data ?? res?.Data ?? res?.result ?? res?.Result ?? [];
        const normalized = list.map(item => ({
          ...item,
          id:
            item?.id ??
            item?.Id ??
            item?.rowid ??
            item?.RowId ??
            item?.landmark_id ??
            item?.LandMarkId ??
            item?.address_id ??
            item?.AddressId,
          name:
            item?.name ??
            item?.Name ??
            item?.landmark_name ??
            item?.LandMarkName ??
            item?.address ??
            item?.Address,
        }));
        setAddressOptions(normalized);
      } catch (error) {
        setAddressOptions([]);
      }
    };

    fetchAddresses();
  }, []);

  useEffect(() => {
    const fetchCustomers = async () => {
      try {
        const res = await getAllExistedCustomers();
        const normalized = (res || []).map(item => ({
          id: item?.customer_id,
          name: item?.name,
        }));
        setCustomerOptions(normalized);
      } catch (error) {
        setCustomerOptions([]);
      }
    };

    const fetchWorkOrders = async () => {
      try {
        const res = await fetchWoListBasedOnTech();
        const normalized = (res || []).map(item => ({
          id: item?.work_order_id,
          // As text: SQLite can hand back a numeric id, and the dropdown calls
          // string methods on its value (CustomSearchDropdown: textInput.trim()).
          name: String(item?.interface_number || item?.work_order_id || ''),
        }));
        setWoOptions(normalized);
      } catch (error) {
        setWoOptions([]);
      }
    };

    fetchCustomers();
    fetchWorkOrders();
  }, []);

  const scheduleType = taskTypeObj?.scheduleType;
  const isAddressSelected = Boolean(addressObj?.name);

  const handleBack = () => {
    setActiveDropdownId(null);
    navigation.goBack();
  };

  const handleDateConfirm = date => {
    setTaskDate(date);
    setValidationErrors(prev => ({...prev, date_Err: false}));
    setDatePickerVisible(false);
  };

  const handleTimeConfirm = time => {
    setTaskTime(time);
    setValidationErrors(prev => ({...prev, time_Err: false}));
    setTimePickerVisible(false);
  };

  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
  };

  const handleSave = async () => {
    const errors = {
      technician_Err: !technicianObj?.name,
      taskType_Err: !taskTypeObj?.name,
      taskName_Err: !taskName?.trim(),
      status_Err: !statusObj?.name,
      customer_Err: scheduleType === 'customer' && !customerObj?.name,
      wo_Err: scheduleType === 'wo' && !woObj?.name,
      address_Err: Boolean(scheduleType) && scheduleType !== 'wo' && !addressObj?.name,
      ettc_Err: !ettc?.trim(),
      date_Err: !taskDate,
      time_Err: !taskTime,
      description_Err: !description?.trim(),
    };
    setValidationErrors(errors);

    const errorLabels = {
      technician_Err: 'Technician',
      taskType_Err: 'Task Type',
      taskName_Err: 'Task Name',
      status_Err: 'Status',
      customer_Err: 'Customer',
      wo_Err: 'Work Order',
      address_Err: 'Address',
      ettc_Err: 'ETTC',
      date_Err: 'Date',
      time_Err: 'Time',
      description_Err: 'Description',
    };
    const missingFields = Object.keys(errors)
      .filter(key => errors[key])
      .map(key => errorLabels[key]);

    if (missingFields.length > 0) {
      setModalErrors(missingFields);
      setErrorModal(true);
      return;
    }

    const empId = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
    // OLD: the customer when one was picked, else the work order, whatever the
    // task type, so a type change could send a work order task linked to a customer.
    // const referenceObj = customerObj?.id ? customerObj : woObj?.id ? woObj : null;
    const isWoTask = scheduleType === 'wo';
    const referenceObj =
      scheduleType === 'customer' ? customerObj : isWoTask ? woObj : null;

    const taskPayload = {
      task_id: 0,
      name: taskName?.trim() || '',
      status: statusObj?.name || '',
      note: description || '',
      created_by: empId || '',
      modified_by: empId || '',
      scheduled: taskDate ? moment(taskDate).format('MM/DD/YYYY') : '',
      received: false,
      arrived: false,
      departed: false,
      scheduled_time: taskTime ? moment(taskTime).format('HH:mm:ss') : '',
      transaction_id: '',
      technician_code: technicianObj?.technician_code || '',
      interface_number: isWoTask ? woObj?.name || '' : '',
      reference_id: referenceObj?.id != null ? String(referenceObj.id) : '',
      reference_type: scheduleType || '',
      traveling_at: '',
      started_at: '',
      done_at: '',
      time_slot: '',
      schedule_type_code: taskTypeObj?.code || '',
      ettc: ettc || '',
      address: addressObj?.name || '',
      city: cityText || '',
      state: stateText || '',
      zip: zipText || '',
      country: countryText || '',
      latitude: addressObj?.NumLat ?? 0,
      longitude: addressObj?.NumLng ?? 0,
    };

    try {
      setSaving(true);
      const response = await createTaskAsync(taskPayload);
      // Offline, createTaskAsync queues the call (synced once back online, like
      // a work order) and has already put the task in the local table and list,
      // where its card shows the uuid until it syncs. No alert, as Create Work Order.
      if (response?.offline) {
        setSaving(false);
        navigation.goBack();
        return;
      }
      // Into the local task table and the work order list right away.
      await storeCreatedTask(taskPayload, response);
      setSaving(false);
      // OLD: an alert showing the raw CreateTask response before going back.
      // Alert.alert('Task Saved', JSON.stringify(response, null, 2), [
      //   {text: 'OK', onPress: () => navigation.goBack()},
      // ]);
      navigation.goBack();
    } catch (error) {
      setSaving(false);
      Alert.alert('Task Save Failed', error?.message || 'Something went wrong.');
    }
  };

  return (
    <View
      ref={screenRef}
      collapsable={false}
      style={{flex: 1, backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff'}}>
      <TaskScreenHeader
        fontSize={fontSize}
        onBack={handleBack}
        onSave={handleSave}
        saveDisabled={Boolean(activeDropdownId) || saving}
        saving={saving}
        onTitlePress={() => setTaskInfoExpanded(prev => !prev)}
        backTestID={create_task_test_ids.back_button}
        saveTestID={create_task_test_ids.save_button}
      />

      <KeyboardAwareScrollView
        keyboardShouldPersistTaps={'handled'}
        enableOnAndroid={true}
        extraHeight={150}
        // CustomSearchDropdown's list has nestedScrollEnabled={false}, so on
        // Android the page would take every drag while a list is open
        // (same as CreateWarrantyScreen / CreateWorkOrderUi).
        scrollEnabled={!activeDropdownId}
        nestedScrollEnabled={!activeDropdownId}
        contentContainerStyle={styles.contentContainer}>
        <Pressable
          style={styles.sectionHeader}
          onPress={() => setTaskInfoExpanded(prev => !prev)}
          disabled={Boolean(activeDropdownId)}>
          <Icon name={'document-text'} size={theme.iconSize.sm} color={Colors.black} />
          <Text style={styles.sectionHeaderText}>Task Info</Text>
        </Pressable>

        {taskInfoExpanded && (
          <TaskFields
            screenRef={screenRef}
            activeDropdownId={activeDropdownId}
            setActiveDropdownId={setActiveDropdownId}
            onDropDownActive={handleBgColorForDropDown}
            onSelectTechnician={handleSelectTechnician}
            technicianObj={technicianObj}
            taskTypeOptions={taskTypeOptions}
            taskTypeObj={taskTypeObj}
            onTaskTypeSelect={handleTaskTypeSelect}
            taskName={taskName}
            onTaskNameChange={text => {
              setTaskName(text);
              setValidationErrors(prev => ({...prev, taskName_Err: false}));
            }}
            validationErrors={validationErrors}
            taskStatusOptions={taskStatusOptions}
            statusObj={statusObj}
            onStatusSelect={item => {
              setStatusObj(item);
              setValidationErrors(prev => ({...prev, status_Err: false}));
            }}
            scheduleType={scheduleType}
            customerOptions={customerOptions}
            customerObj={customerObj}
            onCustomerSelect={item => {
              setCustomerObj(item);
              setValidationErrors(prev => ({...prev, customer_Err: false}));
            }}
            addressOptions={addressOptions}
            addressObj={addressObj}
            onAddressSelect={handleAddressSelect}
            isAddressSelected={isAddressSelected}
            cityText={cityText}
            stateText={stateText}
            zipText={zipText}
            countryText={countryText}
            woOptions={woOptions}
            woObj={woObj}
            onWoSelect={item => {
              setWoObj(item);
              setValidationErrors(prev => ({...prev, wo_Err: false}));
            }}
            ettc={ettc}
            onEttcChange={text => {
              setEttc(text);
              setValidationErrors(prev => ({...prev, ettc_Err: false}));
            }}
            taskDate={taskDate}
            onDatePress={() => setDatePickerVisible(true)}
            taskTime={taskTime}
            onTimePress={() => setTimePickerVisible(true)}
            description={description}
            onDescriptionChange={text => {
              setDescription(text);
              setValidationErrors(prev => ({...prev, description_Err: false}));
            }}
          />
        )}
      </KeyboardAwareScrollView>

      {datePickerVisible && (
        <DateTimePickerModal
          isVisible={datePickerVisible}
          mode={'date'}
          date={taskDate || new Date()}
          onConfirm={handleDateConfirm}
          onCancel={() => setDatePickerVisible(false)}
        />
      )}
      {timePickerVisible && (
        <DateTimePickerModal
          isVisible={timePickerVisible}
          mode={'time'}
          date={taskTime || new Date()}
          onConfirm={handleTimeConfirm}
          onCancel={() => setTimePickerVisible(false)}
        />
      )}

      <WorkOrderErrorModal
        errorModal={errorModal}
        HandleCloseErrorModal={HandleCloseErrorModal}
        modalErrors={modalErrors}
        onErrorPress={HandleCloseErrorModal}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  contentContainer: {
     paddingHorizontal: 10,
    // paddingBottom: 40,
    gap: 8
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  sectionChevron: {
    marginLeft: 'auto',
  },
  sectionHeaderText: {
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },
});

export default CreateTaskScreen;
