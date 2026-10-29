import React, { memo } from "react";
import { Text } from "react-native";
import CustomTextInputField from "../../../../components/CustomTextInputField";
import CreateWoUiStyles from "./CreateWoUiStyles";
import { work_order_test_ids } from "../../../../utils/AutomationTestId";


const ContactInputField = ({
  fieldName,
  placeholder,
  value,
  validationError,
  errorText,
  defaultLabel,
  fontSize,
  fieldRefs,
  getFieldLabel,
  getFieldReq,
  handleDisabledField,
  isFieldVisible,
  onChangeText,
  onFocus,
  counter,
  maxLength,
}) => {

  if (!isFieldVisible(fieldName)) return null;

  const labelName = getFieldLabel(fieldName, defaultLabel);

  const handleLayout = (event) => {
    if (!fieldRefs?.current[labelName]) {
      fieldRefs.current[labelName] = event.nativeEvent.layout;
    }
  };

  return (
    <CustomTextInputField
      testID={work_order_test_ids.contact_modal_field_input(fieldName)}
      onLayout={handleLayout}
      placeholder={placeholder}
      value={value}
      label={
        validationError ? (
          <Text style={CreateWoUiStyles.headingTextred(fontSize)}>
            {errorText}
          </Text>
        ) : (
          labelName
        )
      }
      required={
        getFieldReq(fieldName, false) ? (
          <Text style={{ color: "red" }}> *</Text>
        ) : null
      }
      errorBorder={validationError}
      onChangeText={onChangeText}
      disabled={handleDisabledField(fieldName)}
      preferancesVisibilty={isFieldVisible(fieldName)}
      isDisabled={handleDisabledField(fieldName)}
      onFocus={onFocus}
      maxLength={maxLength}
      showCounter={counter}
    />
  );
};

export default memo(ContactInputField);