import React from 'react';
import {View,Text, TouchableOpacity, StyleSheet} from 'react-native';
import Strings from '../../../utils/Strings';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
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
  const filteredAdditionaFields = additionalFieldsRes?.filter((field)=>(
    field?.additional === true && field?.view === true &&
       field?.value?.trim() !== ''
));
  return (
    <Collapse
      isExpanded={!additionalFields}
      onToggle={isExpanded => setAdditionalFields(isExpanded)}>
      <CollapseHeader>
        {filteredAdditionaFields?.length > 0 && (<TouchableOpacity
          onPress={() => funExpand(Strings.ADDITIONAL_FIELDS)}
          style={WoDetailsStyles.collapseHeaderView}>
          <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
            <View style={styles.mainView}>
              <View
                style={{
                  flexDirection: FlexProps.DIRECTIONROW,
                  alignItems:"center",
                  marginRight: custDetails ? 7 : 11,
                  left: custDetails ? 5 : 6,
                }}>
               
                  <AddFieldsIcon
                    width={iconSizeValue}
                    height={iconSizeValue}
                  />
             
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
                      fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
                      color: Colors.shadow,
                      paddingLeft: custDetails ? 4 : 4,       
                    }}>
                    Additional Fields
                  </Text>
                {/* </View> */}
              </View>
            </View>
          </View>
        </TouchableOpacity>)}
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
  }),
  addFieldsView: {flexDirection: FlexProps.DIRECTIONROW},
  iconStyle: {marginTop: 4, marginRight: 7},
  mainView: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    height:25,
    alignItems:'center'
  },
});

export default AdditionalFields;
