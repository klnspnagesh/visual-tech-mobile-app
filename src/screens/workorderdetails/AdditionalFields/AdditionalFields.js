/* eslint-disable react-native/no-inline-styles */
import React from 'react';
import {View, Image, Text, TouchableOpacity} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Strings from '../../../utils/Strings';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  IconSizes,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {
  Collapse,
  CollapseHeader,
  CollapseBody,
} from 'accordion-collapse-react-native';
import Field from './Field';
// import {WINDOWWIDTH} from '../../../utils/constants';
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
            <View
              style={{
                flex: 1,
                flexDirection: FlexProps.DIRECTIONROW,
                justifyContent: 'space-between',
              }}>
              <View
                style={{
                  flexDirection: FlexProps.DIRECTIONROW,
                  //justifyContent: 'space-between',
                }}>
                <Image
                  source={require('../../../assets/Images/Info.png')}
                  style={WoDetailsStyles.newVectorIcon}
                />
                <View style={{marginTop: 2, flexDirection: 'row'}}>
                  <Text
                    style={{
                      fontFamily: FontsFamily.SOFIAPROBOLD,
                      fontSize: FontsValues.MEDIUM,
                      color: Colors.shadow,
                      paddingLeft: 6,
                      // paddingLeft: paddingValues.PADDING_5,
                      marginTop: 1,
                    }}>
                    Additional Fields
                  </Text>
                  <Icon
                    name={
                      !additionalFields
                        ? Strings.CHEVRONDOWNOUTLINE
                        : Strings.CHEVRONFORWARDOUTLINE
                    }
                    size={IconSizes.VERYSMALL}
                    color={Colors.shadow}
                    style={{marginTop: 8, marginRight: 7}}
                  />
                </View>
              </View>

              {/* <Icon
                name={
                  !additionalFields
                    ? Strings.CHEVRONDOWNOUTLINE
                    : Strings.CHEVRONFORWARDOUTLINE
                }
                size={IconSizes.LARGE}
                color={Colors.shadow}
                style={{marginTop: 2, marginRight: 7}}
              /> */}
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

/** this code is required */

// const styles = StyleSheet.create({
  // header: {
    // display: 'flex',
    // flexDirection: 'row',
    // alignItems: 'center',
    // height: 40,
    // borderRadius: 0,
    // marginTop: 5,
  // },
  // autoLayout: {
  //   display: 'flex',
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   flex: 0,
  //   order: 0,
  //   alignSelf: 'stretch',
  //   flexGrow: 0,
  // },
  // info: {
  //   width: 22,
  //   height: 22,
  //   border: '2px solid #3A3D41',
  //   marginLeft: 6,
  //   marginRight: 5,
  // },
  // ellipse: {
  //   position: 'absolute',
  //   left: '91.67%',
  //   right: '-75%',
  //   top: '8.33%',
  //   bottom: '8.33%',
  //   border: '2px solid #3A3D41',
  //   transform: [{scaleX: -1}, {scaleY: 1}],
  // },
  // vector133: {
  //   position: 'absolute',
  //   left: '50%',
  //   right: '50%',
  //   top: '50%',
  //   bottom: '25%',
  //   border: '2px solid #3A3D41',
  // },
  // vector134: {
  //   position: 'absolute',
  //   left: '50%',
  //   right: '50%',
  //   top: '29.17%',
  //   bottom: '66.67%',
  //   border: '2px solid #3A3D41',
  //   transform: [{rotate: '180deg'}],
  // },
  // communication: {
  //   width: 307,
  //   height: 28,
  //   fontFamily: 'Sofia Pro',
  //   fontStyle: 'normal',
  //   fontWeight: '700',
  //   fontSize: 18,
  //   paddingHorizontal: 5,
    // lineHeight: 28,
    // letterSpacing: 0.01,
    // color: '#050709',
    // flex: 0,
    // order: 1,
    // flexGrow: 1,
    // marginBottom: 3,
  // },
//   chevronRoundedMain: {
//     display: 'none',
//     width: 24,
//     height: 24,
//     flex: 0,
//     order: 2,
//     flexGrow: 0,
//   },
//   vectorStroke: {
//     position: 'absolute',
//     left: '82.81%',
//     right: '-25.88%',
//     top: '26.79%',
//     bottom: '7.59%',
//     background: '#3A3D41',
//     transform: [{rotate: '90deg'}],
//   },
//   iconStyle: {marginTop: 2},
// });

export default AdditionalFields;
