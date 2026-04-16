import React, { use, useMemo } from 'react';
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

const AdditionalFields = ({
  additionalFields,
  // setAdditionalFields,
  // funExpand,
  additionalFieldsRes,
  custDetails
}) => {
  const {fontSize, iconSize} = useFontSize();
  const collapseStates = useWorkOrderDetailsStore(state => state.collapseStates);
  const toggleCollapse = useWorkOrderDetailsStore(state => state.toggleCollapse);
  const iconSizeValue = increaseIconSize(24, iconSize);
  const filteredAdditionalFields = additionalFieldsRes?.filter((field)=>(
    field?.additional === true && field?.view === true &&
       field?.value?.trim() !== ''
));
  return (
    <Collapse
      isExpanded={!collapseStates[Strings.WODETAILSADDITIONALFIELDS]}
      onToggle={() => toggleCollapse(Strings.WODETAILSADDITIONALFIELDS)}>
      <CollapseHeader>
        {filteredAdditionalFields?.length > 0 && (<Pressable
          onPress={() => toggleCollapse(Strings.WODETAILSADDITIONALFIELDS)}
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
