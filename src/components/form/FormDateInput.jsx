import React, {useCallback, useState} from 'react';
import {Pressable, Text} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import {theme} from '../../theme';
import formStyles from './form.styles';
import CalendarIcon from '../../assets/Images/calendarFilled.svg';

export const FORM_DATE_VALUE_FORMAT = 'YYYY-MM-DD';
const DISPLAY_FORMAT = 'MM/DD/YYYY';

/**
 * Date field in the form-field box. Opens the native date picker.
 * value / onChange use FORM_DATE_VALUE_FORMAT ('YYYY-MM-DD'); shown as MM/DD/YYYY.
 */
const FormDateInput = ({
  value,
  onChange,
  placeholder = 'Select Date',
  minimumDate,
  maximumDate,
  disabled = false,
  hasError = false,
  testID,
}) => {
  const [isPickerVisible, setPickerVisible] = useState(false);
  const parsed = value ? moment(value, FORM_DATE_VALUE_FORMAT, true) : null;
  const isValid = !!parsed?.isValid();

  const handleConfirm = useCallback(
    date => {
      setPickerVisible(false);
      onChange?.(moment(date).format(FORM_DATE_VALUE_FORMAT));
    },
    [onChange],
  );

  return (
    <>
      <Pressable
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        accessibilityRole="button"
        disabled={disabled}
        onPress={() => setPickerVisible(true)}
        style={[
          formStyles.fieldBox,
          hasError && formStyles.fieldBoxError,
          disabled && formStyles.fieldBoxDisabled,
        ]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[formStyles.valueText, !isValid && formStyles.placeholderText]}>
          {isValid ? parsed.format(DISPLAY_FORMAT) : placeholder}
        </Text>
        <CalendarIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
      </Pressable>

      {isPickerVisible && (
        <DateTimePickerModal
          isVisible={isPickerVisible}
          mode="date"
          date={isValid ? parsed.toDate() : new Date()}
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onConfirm={handleConfirm}
          onCancel={() => setPickerVisible(false)}
        />
      )}
    </>
  );
};

export default React.memo(FormDateInput);
