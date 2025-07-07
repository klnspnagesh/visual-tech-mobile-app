import React from 'react';
import {View, Image, Text, TouchableOpacity, StyleSheet} from 'react-native';
import Strings from '../../../utils/Strings';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Field from './Field';
import {WoDetailsStyles} from '../WoDetailsStyles';
import {useFontSize} from '../../../components/FontSizeContext';

import AddFieldsIcon from '../../../assets/Images/addFields.svg';

const AdditionalFields = ({
  additionalFields,
  setAdditionalFields,
  funExpand,
  additionalFieldsRes,
  custDetails,
}) => {
  const {fontSize, iconSize} = useFontSize();

  const iconSizeValue = increaseIconSize(22, iconSize);
  return (
    <Collapse
      isExpanded={!additionalFields}
      onToggle={isExpanded => setAdditionalFields(isExpanded)}>
      <CollapseHeader>
        <TouchableOpacity
          onPress={() => funExpand(Strings.ADDITIONAL_FIELDS)}
          style={WoDetailsStyles.collapseHeaderView}>
          <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
            <View style={styles.mainView}>
              <View
                style={{
                  flexDirection: FlexProps.DIRECTIONROW,
                }}>
                <View
                  style={{
                    marginRight: custDetails ? 7 : 11,
                    left: custDetails ? 5 : 6,
                  }}>
                  <AddFieldsIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                    style={{marginTop: 1}}
                  />
                  {/* <Image
                    source={require('../../../assets/Images/Left_Icon.png')}
                    style={WoDetailsStyles.newVectorIcon(iconSize)}
                  /> */}
                </View>

                <View style={styles.addFieldsView}>
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                      fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                      color: Colors.shadow,
                      paddingLeft: custDetails ? 4 : 0,
                    }}>
                    {/* <Text style={styles.addFieldsText(fontSize)}></Text> */}
                    Additional Fields
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </CollapseHeader>
      <CollapseBody>
        {additionalFieldsRes?.map((field, index) => (
          <View key={index}>
            <Field field={field} />
          </View>
        ))}
      </CollapseBody>
    </Collapse>
  );
};

const styles = StyleSheet.create({
  addFieldsText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    color: Colors.shadow,
    // paddingLeft: 8,
    // marginTop: 3,
  }),
  addFieldsView: {flexDirection: FlexProps.DIRECTIONROW},
  iconStyle: {marginTop: 4, marginRight: 7},
  mainView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    // justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
});

export default AdditionalFields;
