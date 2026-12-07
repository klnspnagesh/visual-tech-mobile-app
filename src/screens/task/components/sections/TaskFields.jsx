import React, {useRef, useState} from 'react';
import {View, Pressable} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import moment from 'moment';

import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import CustomTextInputField from '../../../../components/CustomTextInputField';
import CustomSearchDropdown from '../../../../components/CustomSearchDropdown';
import {create_task_test_ids} from '../../../../utils/AutomationTestId';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import PersonsIcon from '../../../../assets/Images/Persons.svg';
import Icon from 'react-native-vector-icons/Ionicons';

const CalendarLogo = () => (
  <CalendarIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
);
const PersonLogo = () => (
  <PersonsIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
);
const TimeLogo = () => (
  <Icon name={'time-outline'} size={theme.iconSize.sm} color={Colors.black} />
);

const TASK_TYPE_LABEL = 'Task Type';
// Gap kept under the open list, and the least it shrinks to (about 3 rows).
const LIST_BOTTOM_GAP = 16;
const LIST_MIN_HEIGHT = 150;

const TaskFields = ({
  screenRef,
  activeDropdownId,
  setActiveDropdownId,
  onDropDownActive,
  onSelectTechnician,
  technicianObj,
  taskTypeOptions,
  taskTypeObj,
  onTaskTypeSelect,
  taskName,
  onTaskNameChange,
  validationErrors,
  taskStatusOptions,
  statusObj,
  onStatusSelect,
  scheduleType,
  customerOptions,
  customerObj,
  onCustomerSelect,
  addressOptions,
  addressObj,
  onAddressSelect,
  isAddressSelected,
  cityText,
  stateText,
  zipText,
  countryText,
  woOptions,
  woObj,
  onWoSelect,
  ettc,
  onEttcChange,
  taskDate,
  onDatePress,
  taskTime,
  onTimePress,
  description,
  onDescriptionChange,
}) => {
  const {bottom: bottomInset} = useSafeAreaInsets();
  const taskTypeRef = useRef(null);
  const taskTypeClosedHeight = useRef(0);
  const [taskTypeListStyle, setTaskTypeListStyle] = useState(undefined);

  // CustomSearchDropdown sizes its list from the whole screen height, and the
  // page can't scroll while it's open, so the last task types ran off-screen.
  // Fit the list to the space actually left below the field. The screen's
  // bottom is measured the same way as the field: on Android the window
  // height and measureInWindow don't share an origin, which left the list a
  // status bar too tall and cut off the last task type.
  const handleDropDownActive = id => {
    onDropDownActive(id);
    if (id !== TASK_TYPE_LABEL) return;
    screenRef?.current?.measureInWindow((sx, screenY, sw, screenHeight) => {
      taskTypeRef.current?.measureInWindow((x, y) => {
        const spaceBelow =
          screenY + screenHeight - bottomInset - (y + taskTypeClosedHeight.current) - LIST_BOTTOM_GAP;
        setTaskTypeListStyle({maxHeight: Math.max(spaceBelow, LIST_MIN_HEIGHT)});
      });
    });
  };

  return (
    <>
      <Pressable
        testID={create_task_test_ids.technician}
        accessible={true}
        accessibilityLabel={create_task_test_ids.technician}
        onPress={onSelectTechnician}
        disabled={Boolean(activeDropdownId)}>
        <View pointerEvents="none">
          <CustomTextInputField
            testID={create_task_test_ids.technician_input}
            required={true}
            label={'Technician'}
            placeholder={'Select Technician'}
            value={technicianObj?.name}
            editable={false}
            multiline={false}
            rightIconRequire={true}
            LogoComponent={PersonLogo}
            errorBorder={validationErrors.technician_Err}
          />
        </View>
      </Pressable>

      <View
        ref={taskTypeRef}
        // Field height while closed; once open the list adds to it.
        onLayout={e => {
          if (activeDropdownId !== TASK_TYPE_LABEL) {
            taskTypeClosedHeight.current = e.nativeEvent.layout.height;
          }
        }}
        style={{zIndex: activeDropdownId === 'taskType' ? 999 : 3}}>
        <CustomSearchDropdown
          isLabelRequired={true}
          data={taskTypeOptions}
          dropDownLabel={TASK_TYPE_LABEL}
          dropdownIdLabel={'id'}
          dropdownNameLabel={'name'}
          isRequired={true}
          isHighlight={validationErrors.taskType_Err}
          value={taskTypeObj?.name}
          placeholder={'Select Task Type'}
          activeDropdownId={activeDropdownId}
          setActiveDropdownId={setActiveDropdownId}
          onDropDownActive={handleDropDownActive}
          onItemSelect={onTaskTypeSelect}
          dropdownMargin={8}
          dropdownContainerStyle={taskTypeListStyle}
        />
      </View>

      <CustomTextInputField
        testID={create_task_test_ids.task_name}
        label={'Task Name'}
        required={true}
        placeholder={'Input Value'}
        value={taskName}
        onChangeText={onTaskNameChange}
        errorBorder={validationErrors.taskName_Err}
        editable={!activeDropdownId}
        multiline={false}
      />

      <View style={{zIndex: activeDropdownId === 'status' ? 999 : 2}}>
        <CustomSearchDropdown
          isLabelRequired={true}
          data={taskStatusOptions}
          dropDownLabel={'Status'}
          dropdownIdLabel={'id'}
          dropdownNameLabel={'name'}
          isRequired={true}
          isHighlight={validationErrors.status_Err}
          value={statusObj?.name}
          placeholder={'Select Status'}
          activeDropdownId={activeDropdownId}
          setActiveDropdownId={setActiveDropdownId}
          onDropDownActive={onDropDownActive}
          onItemSelect={onStatusSelect}
          dropdownMargin={8}
        />
      </View>

      {scheduleType === 'customer' && (
        <>
          <View style={{zIndex: activeDropdownId === 'customer' ? 999 : 1}}>
            <CustomSearchDropdown
              isLabelRequired={true}
              data={customerOptions}
              dropDownLabel={'Customer'}
              dropdownIdLabel={'id'}
              dropdownNameLabel={'name'}
              isRequired={true}
              isHighlight={validationErrors.customer_Err}
              value={customerObj?.name}
              placeholder={'Select Customer'}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              onDropDownActive={onDropDownActive}
              onItemSelect={onCustomerSelect}
              dropdownMargin={8}
            />
          </View>

          <View style={{zIndex: activeDropdownId === 'address' ? 999 : 1}}>
            <CustomSearchDropdown
              isLabelRequired={true}
              data={addressOptions}
              dropDownLabel={'Address'}
              dropdownIdLabel={'id'}
              dropdownNameLabel={'name'}
              isRequired={true}
              isHighlight={validationErrors.address_Err}
              value={addressObj?.name}
              placeholder={'Select Address'}
              activeDropdownId={activeDropdownId}
              setActiveDropdownId={setActiveDropdownId}
              onDropDownActive={onDropDownActive}
              onItemSelect={onAddressSelect}
              dropdownMargin={8}
            />
          </View>

          {isAddressSelected && (
            <>
              <CustomTextInputField
                label={'City'}
                placeholder={'City'}
                value={cityText}
                editable={false}
                multiline={false}
              />

              <CustomTextInputField
                label={'State'}
                placeholder={'State'}
                value={stateText}
                editable={false}
                multiline={false}
              />

              <CustomTextInputField
                label={'Zip'}
                placeholder={'Zip'}
                value={zipText}
                editable={false}
                multiline={false}
              />

              <CustomTextInputField
                label={'Country'}
                placeholder={'Country'}
                value={countryText}
                editable={false}
                multiline={false}
              />
            </>
          )}
        </>
      )}

      {scheduleType === 'wo' && (
        <View style={{zIndex: activeDropdownId === 'workorder' ? 999 : 1}}>
          <CustomSearchDropdown
            isLabelRequired={true}
            data={woOptions}
            dropDownLabel={'Work Order'}
            dropdownIdLabel={'id'}
            dropdownNameLabel={'name'}
            isRequired={true}
            isHighlight={validationErrors.wo_Err}
            value={woObj?.name}
            placeholder={'Select Work Order'}
            activeDropdownId={activeDropdownId}
            setActiveDropdownId={setActiveDropdownId}
            onDropDownActive={onDropDownActive}
            onItemSelect={onWoSelect}
            dropdownMargin={8}
          />
        </View>
      )}

      <CustomTextInputField
        testID={create_task_test_ids.ettc}
        label={'ETTC'}
        required={true}
        placeholder={'Input Value'}
        value={ettc}
        onChangeText={onEttcChange}
        errorBorder={validationErrors.ettc_Err}
        editable={!activeDropdownId}
        multiline={false}
        keyboardType={'number-pad'}
      />

      {scheduleType && scheduleType !== 'customer' && scheduleType !== 'wo' && (
        <View style={{zIndex: activeDropdownId === 'address' ? 999 : 1}}>
          <CustomSearchDropdown
            isLabelRequired={true}
            data={addressOptions}
            dropDownLabel={'Address'}
            dropdownIdLabel={'id'}
            dropdownNameLabel={'name'}
            isRequired={true}
            isHighlight={validationErrors.address_Err}
            value={addressObj?.name}
            placeholder={'Select Address'}
            activeDropdownId={activeDropdownId}
            setActiveDropdownId={setActiveDropdownId}
            onDropDownActive={onDropDownActive}
            onItemSelect={onAddressSelect}
            dropdownMargin={8}
          />
        </View>
      )}

      {scheduleType && scheduleType !== 'customer' && scheduleType !== 'wo' && isAddressSelected && (
        <>
          <CustomTextInputField
            label={'City'}
            placeholder={'City'}
            value={cityText}
            editable={false}
            multiline={false}
          />

          <CustomTextInputField
            label={'State'}
            placeholder={'State'}
            value={stateText}
            editable={false}
            multiline={false}
          />

          <CustomTextInputField
            label={'Zip'}
            placeholder={'Zip'}
            value={zipText}
            editable={false}
            multiline={false}
          />

          <CustomTextInputField
            label={'Country'}
            placeholder={'Country'}
            value={countryText}
            editable={false}
            multiline={false}
          />
        </>
      )}

      <Pressable
        testID={create_task_test_ids.date}
        accessible={true}
        accessibilityLabel={create_task_test_ids.date}
        onPress={onDatePress}
        disabled={Boolean(activeDropdownId)}>
        <View pointerEvents="none">
          <CustomTextInputField
            testID={create_task_test_ids.date_input}
            label={'Date'}
            required={true}
            placeholder={'Please Select Date.'}
            value={taskDate ? moment(taskDate).format('MM/DD/YYYY') : ''}
            editable={false}
            multiline={false}
            rightIconRequire={true}
            LogoComponent={CalendarLogo}
            errorBorder={validationErrors.date_Err}
          />
        </View>
      </Pressable>

      <Pressable
        testID={create_task_test_ids.time}
        accessible={true}
        accessibilityLabel={create_task_test_ids.time}
        onPress={onTimePress}
        disabled={Boolean(activeDropdownId)}>
        <View pointerEvents="none">
          <CustomTextInputField
            testID={create_task_test_ids.time_input}
            label={'Time'}
            required={true}
            placeholder={'Select Time'}
            value={taskTime ? moment(taskTime).format('hh:mm A') : ''}
            editable={false}
            multiline={false}
            rightIconRequire={true}
            LogoComponent={TimeLogo}
            errorBorder={validationErrors.time_Err}
          />
        </View>
      </Pressable>

      <CustomTextInputField
        testID={create_task_test_ids.description}
        label={'Description'}
        required={true}
        placeholder={'Input Value'}
        value={description}
        onChangeText={onDescriptionChange}
        errorBorder={validationErrors.description_Err}
        editable={!activeDropdownId}
        multiline={true}
      />
    </>
  );
};

export default TaskFields;
