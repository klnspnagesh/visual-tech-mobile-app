/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {View, Image, Text, TouchableOpacity,StyleSheet} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../../utils/Strings';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
  JustifyContentProps,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Field from './Field';
import {WoDetailsStyles} from '../WoDetailsStyles';

const AdditionalFields = ({
  additionalFields,
  setAdditionalFields,
  funExpand,
  additionalFieldsRes,
}) => {
  const sortedFields = [...additionalFieldsRes].sort(
    (a, b) => a?.order - b?.order || a?.field_id - b?.field_id,
  );

  return (
    <Collapse
      isExpanded={!additionalFields}
      onToggle={isExpanded => setAdditionalFields(isExpanded)}>
      <CollapseHeader>
        <TouchableOpacity
          onPress={() => funExpand('Additional Fields')}
          style={WoDetailsStyles.collapseHeaderView}>
          <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
            <View style={styles.mainView}>
              <View
                style={{
                  flexDirection: FlexProps.DIRECTIONROW,
                }}>
                <Image
                  source={require('../../../assets/Images/Info.png')}
                  style={WoDetailsStyles.newVectorIcon}
                />
                <View style={styles.addFieldsView}>
                  <Text style={styles.addFieldsText}>Additional Fields</Text>
                  <Icon
                    name={
                      !additionalFields
                        ? Strings.ARROWUP
                        : Strings.CHEVRONDOWNOUTLINE
                    }
                    size={IconSizes.VERYSMALL}
                    color={Colors.shadow}
                    style={styles.iconStyle}
                  />
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </CollapseHeader>
      <CollapseBody>
        {sortedFields?.map((field, index) => (
          <View key={index}>
            <Field field={field} />
          </View>
        ))}
      </CollapseBody>
    </Collapse>
  );
};

const styles = StyleSheet.create({
  addFieldsText: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.MEDIUM,
    color: Colors.shadow,
    paddingLeft: 6,
  },
  addFieldsView: {marginTop: 2, flexDirection: FlexProps.DIRECTIONROW},
  iconStyle: {marginTop: 4, marginRight: 7},
  mainView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
});

export default AdditionalFields;
