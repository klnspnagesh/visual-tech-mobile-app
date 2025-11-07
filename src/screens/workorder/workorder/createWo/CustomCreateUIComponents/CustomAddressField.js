// CustomAddressField.js

import React from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import Colors from '../../../../../utils/Colors';
import EquipmentUiStyles from '../../../../equipment/EquipmentUiStyles';
import { alignProps, FontsValues } from '../../../../../utils/Values';
import { Varaitions } from '../../../../../utils/constants';
import CreateWoUiStyles from '../CreateWoUiStyles';


const CustomAddressField = ({
  fieldKey,
  labelKey,
  placeholder,
  value,
  onChangeText,
  fontSize,
  orientation,
  validationErrors,
  activeDropdownId,
  handleMatchedMasterField,
  isFieldRequired,
  handleDisabledField,
  visible = true,
}) => {
  if (!visible) return null;

  const fieldDisabled = handleDisabledField(fieldKey);
  const fieldError = validationErrors[labelKey];

  return (
    <View>
      <View>
        <Text style={EquipmentUiStyles.headingcustText(fontSize, orientation)}>
          {handleMatchedMasterField(fieldKey)?.[labelKey] || placeholder}
          {isFieldRequired(fieldKey) && (
            <Text style={EquipmentUiStyles.requiredStyles(fontSize)}> *</Text>
          )}
        </Text>
      </View>

      <View
        style={[
          styles.custnameInputView(fieldError, orientation),
          styles.fieldDisable(fieldDisabled),
        ]}
        pointerEvents={fieldDisabled ? 'none' : 'auto'}>
        <View style={EquipmentUiStyles.textinputIcon}>
          <TextInput
            style={[
              CreateWoUiStyles.custEquipNbrInput(
                fontSize,
              )]}
            placeholder={`Please enter ${placeholder.toLowerCase()}`}
            placeholderTextColor={Colors.black}
            editable={!Boolean(activeDropdownId)}
            value={value || ''}
            onChangeText={text => {
              validationErrors[labelKey] = false;
              onChangeText(text);
            }}
          />
        </View>
      </View>
    </View>
  );
};

export default CustomAddressField;


const styles = StyleSheet.create({
  fieldDisable: (value) => ({
     backgroundColor: value ? Colors.gray5 : '',
    }),
      custnameInputView: (highlightedFields, orientation) => ({
        marginTop: 4,
        paddingHorizontal: FontsValues.SMALLSEMI,
        paddingLeft: 5,
        height: 37,
        width: '100%',
        borderWidth: 1,
        borderColor: highlightedFields ? Colors.requiredRed : Colors.TXTINPT,
        alignSelf: alignProps.SELFCENTER,
        borderRadius: 7,
      }),
})
