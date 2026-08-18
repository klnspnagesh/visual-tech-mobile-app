import React, { memo, use, useMemo } from 'react';
import {View,Text, StyleSheet, Pressable} from 'react-native';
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
import useWorkOrderDetailsStore from '../WorkorderContainer/WoDetailStore/useWorkOrderDetailsStore';
import useCustInfoStore from '../../customer/info/CustInfoStore';
import { work_order_test_ids } from '../../../utils/AutomationTestId';

const AdditionalFields = memo(({
  additionalFields,
  setAdditionalFields,
  additionalFieldsRes,
  custDetails
}) => {
  const {fontSize, iconSize} = useFontSize();
  const woCollapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const woToggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const custCollapseStates = useCustInfoStore(state => state.collapseStates);
  const custSetCollapseState = useCustInfoStore(state => state.setCollapseState);

  const collapseStates = custDetails ? custCollapseStates : woCollapseStates;
  const iconSizeValue = increaseIconSize(24, iconSize);
  const filteredAdditionalFields = additionalFieldsRes?.filter((field)=>(
    field?.additional === true && field?.view === true &&
       field?.value?.trim() !== ''
));

  const isExpanded = custDetails ? !collapseStates.additionalFields : !collapseStates[Strings.WODETAILSADDITIONALFIELDS];
  const handleToggle = custDetails ? () => custSetCollapseState('additionalFields', !collapseStates.additionalFields) : () => woToggleCollapse(Strings.WODETAILSADDITIONALFIELDS);

  return (
    <Collapse
      isExpanded={isExpanded}
      onToggle={handleToggle}>
      <CollapseHeader>
        {filteredAdditionalFields?.length > 0 && (<Pressable
          testID={work_order_test_ids.work_order_details_additional_fields_toggle}
          accessible={true}
          accessibilityLabel={work_order_test_ids.work_order_details_additional_fields_toggle}
          onPress={() => {
            if (custDetails) {
              custSetCollapseState('additionalFields', !collapseStates.additionalFields);
            } else {
              woToggleCollapse(Strings.WODETAILSADDITIONALFIELDS);
            }
          }}
          style={WoDetailsStyles.collapseHeaderView}>
          <View style={WoDetailsStyles.collapseHeaderIconTxtView}>
            <View style={WoDetailsStyles.iconTxtView}>
              <View style={WoDetailsStyles.mainSub}>
                <AddFieldsIcon
                  height={iconSizeValue}
                  width={iconSizeValue}
                />
              </View>

              <View>
                <Text style={WoDetailsStyles.headerTextStyle(fontSize)}>
                  Additional Fields
                </Text>
              </View>
            </View>
          </View>
        </Pressable>)}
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
});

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


//  <View style={styles.mainView}>
//               <View
//                 style={{
//                   flexDirection: FlexProps.DIRECTIONROW,
//                   alignItems:"center",
//                   marginRight: custDetails ? 7 : 11,
//                   left: custDetails ? 5 : 6,
//                 }}>
               
//                   <AddFieldsIcon
//                     width={iconSizeValue}
//                     height={iconSizeValue}
//                   />
             
//                   <Text
//                     style={{
//                       fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
//                       fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
//                       color: Colors.shadow,
//                       paddingLeft: custDetails ? 4 : 4,       
//                     }}>
//                     Additional Fields
//                   </Text>
//                 {/* </View> */}
//               </View>
//             </View>
