import React, {useCallback, useState} from 'react';
import {Pressable, StyleSheet, Text} from 'react-native';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import moment from 'moment';
import {theme} from '../../theme';
import {scale} from '../../utils/Responsive';
import formStyles from './form.styles';
import CalendarOutlineIcon from '../../assets/Images/calendarOutline.svg';
import ClockIcon from '../../assets/Images/clock.svg';

export const FORM_TIME_VALUE_FORMAT = 'HH:mm';

const MODES = {
  date: {
    valueFormat: 'YYYY-MM-DD',
    displayFormat: 'MM/DD/YYYY',
    placeholder: 'mm/dd/yyyy',
    Icon: CalendarOutlineIcon,
  },
  time: {
    valueFormat: FORM_TIME_VALUE_FORMAT,
    displayFormat: 'hh:mm A',
    placeholder: 'Select Time',
    Icon: ClockIcon,
  },
};

/**
 * Figma "Date Manager": icon + centred value in the form-field box, opening
 * the native date or time picker.
 * value / onChange use 'YYYY-MM-DD' (mode="date") or 'HH:mm' (mode="time").
 */
const FormDateTimeInput = ({
  mode = 'date',
  value,
  onChange,
  placeholder,
  minimumDate,
  maximumDate,
  disabled = false,
  hasError = false,
  testID,
}) => {
  const config = MODES[mode];
  const {Icon} = config;
  const [isPickerVisible, setPickerVisible] = useState(false);
  const parsed = value ? moment(value, config.valueFormat, true) : null;
  const isValid = !!parsed?.isValid();

  const handleConfirm = useCallback(
    date => {
      setPickerVisible(false);
      onChange?.(moment(date).format(config.valueFormat));
    },
    [onChange, config.valueFormat],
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
          styles.box,
          hasError && formStyles.fieldBoxError,
          disabled && formStyles.fieldBoxDisabled,
        ]}>
        <Icon width={theme.iconSize.base} height={theme.iconSize.base} />
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.5}
          style={[formStyles.valueText, styles.text, !isValid && formStyles.placeholderText]}>
          {isValid ? parsed.format(config.displayFormat) : placeholder ?? config.placeholder}
        </Text>
      </Pressable>

      {isPickerVisible && (
        <DateTimePickerModal
          isVisible={isPickerVisible}
          mode={mode}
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

export default React.memo(FormDateTimeInput);

const styles = StyleSheet.create({
  box: {
    justifyContent: 'center',
    gap: scale(theme.spacing.xs),
    paddingVertical: scale(6),
  },
  text: {
    flex: 0,
    flexShrink: 1,
    textAlign: 'center',
  },
});
