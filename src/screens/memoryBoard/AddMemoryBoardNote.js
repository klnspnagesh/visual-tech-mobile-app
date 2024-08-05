import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
  Alert,
} from 'react-native';
import {Varaitions, ViewType, referenceType} from '../../utils/constants';
import Icon from 'react-native-vector-icons/Ionicons';

import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
  FontsValues,
  IconNames,
  IconSizes,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../../components/atoms/CustomText';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../../components/atoms/CustomIcon';
import {addMemoryBoardNoteAsync} from '../../services/MemoryBoardNoteService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {localdbAllMemoryBoardData} from '../../sqlDatabase/LocalDbComponents/DbMemoryBoard';
import {findByRecordeRcentViewExists} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
const CloseImg = require('../../assets/Images/CloseOverlay.png');

const AddMemoryBoardNote = ({
  ModalVisible,
  handleModal,
  navigation,
  mBoardProps,
  workflow,
  equipment,
  customer,
  EQUIPMENTINFO,
  EQUIPMENTID,
  setIsInMemoryBoardState,
  savePushInMemoryBoard,
}) => {
  console.log(mBoardProps, 'line522');
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);

  const handleChange = text => {
    setDescription(text);
    setDescriptionError(false);
  };

  const saveMemoryBoardNote = async () => {
    console.log(EQUIPMENTID, 'line78878');

    try {
      // const network = await InternetConnectionCheck();
      if (description.trim() !== '') {
        let InpObj = {};

        if (EQUIPMENTINFO) {
          InpObj = {
            view_type: 10,
            reference_type: 30,
            reference_id: EQUIPMENTID,
            resolve: 1,
            note: description,
            work_order_id: mBoardProps.sono,
          };
        } else if (workflow) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: 40,
            reference_id: mBoardProps.workflowId,
            resolve: 1,
            note: description,
            work_order_id: mBoardProps.sono,
          };
        } else if (customer) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: 10,
            reference_id: mBoardProps.sono,
            resolve: 1,
            note: description,
            work_order_id: mBoardProps.workordno,
          };
        } else {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: 20,
            reference_id: mBoardProps.sono,
            resolve: 1,
            note: description,
            work_order_id: mBoardProps.sono,
          };
          // Code to execute if all conditions are false
        }

        // if (EQUIPMENTINFO) {
        //   InpObj = {
        //     view_type: 10,
        //     reference_type: 30,
        //     reference_id: EQUIPMENTID,
        //     resolve: 1,
        //     note: description,
        //     work_order_id: mBoardProps.sono,
        //   };
        // } else {
        //   InpObj = {
        //     view_type: ViewType?.MEMORY_BOARD,
        //     reference_type: customer
        //       ? referenceType?.CUSTOMER
        //       : equipment
        //       ? referenceType?.EQUIPMENT
        //       : workflow
        //       ? referenceType?.WORK_FLOW
        //       : referenceType?.WORK_ORDER,
        //     reference_id: mBoardProps.sono,
        //     resolve: 1,
        //     note: description,
        //     work_order_id: mBoardProps.sono,
        //   };
        // }

        let flag = await findByRecordeRcentViewExists(
          InpObj?.view_type,
          InpObj?.reference_id,
          InpObj?.reference_type,
          InpObj?.work_order_id,
        );

        if (!flag) {
          // if (network) {
          console.log(InpObj, 'line1444');
          const result = await addMemoryBoardNoteAsync(InpObj);

          console.log(result, 'line13666');
          if (result?.data?.success) {
            !workflow && setIsInMemoryBoardState();
            workflow && savePushInMemoryBoard(InpObj?.reference_id);
            // Alert.alert('Success', 'Memory board note added successfully.');

            // if (network) {
            await localdbAllMemoryBoardData(result);
            // } else {
            // await localdbAllMemoryBoardData(result);
            // Handle offline scenario if needed
            // }
            setDescription('');
            ModalVisible(false);
          } else {
            Alert.alert(
              'Error',
              'Failed to add memory board note. Backend server return false.',
            );
          }
          // } else {
          //   Alert.alert(no);
          // }
        } else {
          Alert.alert('Warning', 'This memory board note already exists.');
        }
      } else {
        // Empty description
        setDescriptionError(true);
        Alert.alert('Error', 'Please enter a description.');
      }
    } catch (error) {
      // Error occurred
      // Alert.alert(
      //   'Error',
      //   'Failed to add memory board note. Please try again later.',
      // );
    }
  };

  // const saveMemoryBoardNote = async () => {
  //   console.log(EQUIPMENTID, 'line78878');

  //   try {
  //     const network = await InternetConnectionCheck();
  //     if (description.trim() !== '') {
  //       let InpObj = {};

  //       if (EQUIPMENTINFO) {
  //         InpObj = {
  //           view_type: 10,
  //           reference_type: 30,
  //           reference_id: EQUIPMENTID,
  //           resolve: 1,
  //           note: description,
  //           work_order_id: mBoardProps.sono,
  //         };
  //       } else if (workflow) {
  //         InpObj = {
  //           view_type: ViewType?.MEMORY_BOARD,
  //           reference_type: 40,
  //           reference_id: mBoardProps.workflowId,
  //           resolve: 1,
  //           note: description,
  //           work_order_id: mBoardProps.sono,
  //         };
  //       }
  //       // else if (condition3) {
  //       //   // Code to execute if both condition1 and condition2 are false and condition3 is true
  //       // }
  //       else {
  //         InpObj = {
  //           view_type: ViewType?.MEMORY_BOARD,
  //           reference_type: 20,
  //           reference_id: mBoardProps.sono,
  //           resolve: 1,
  //           note: description,
  //           work_order_id: mBoardProps.sono,
  //         };
  //         // Code to execute if all conditions are false
  //       }

  //       // if (EQUIPMENTINFO) {
  //       //   InpObj = {
  //       //     view_type: 10,
  //       //     reference_type: 30,
  //       //     reference_id: EQUIPMENTID,
  //       //     resolve: 1,
  //       //     note: description,
  //       //     work_order_id: mBoardProps.sono,
  //       //   };
  //       // } else {
  //       //   InpObj = {
  //       //     view_type: ViewType?.MEMORY_BOARD,
  //       //     reference_type: customer
  //       //       ? referenceType?.CUSTOMER
  //       //       : equipment
  //       //       ? referenceType?.EQUIPMENT
  //       //       : workflow
  //       //       ? referenceType?.WORK_FLOW
  //       //       : referenceType?.WORK_ORDER,
  //       //     reference_id: mBoardProps.sono,
  //       //     resolve: 1,
  //       //     note: description,
  //       //     work_order_id: mBoardProps.sono,
  //       //   };
  //       // }

  //       let flag = await findByRecordeRcentViewExists(
  //         InpObj?.view_type,
  //         InpObj?.reference_id,
  //         InpObj?.reference_type,
  //         InpObj?.work_order_id,
  //       );

  //       if (!flag) {
  //         const result = await addMemoryBoardNoteAsync(InpObj);
  //         console.log(result, 'line13666');
  //         if (result?.data?.success) {
  //           !workflow && setIsInMemoryBoardState();
  //           workflow && savePushInMemoryBoard(InpObj?.reference_id);
  //           // Alert.alert('Success', 'Memory board note added successfully.');

  //           if (network) {
  //             await localdbAllMemoryBoardData(result);
  //           } else {
  //             await localdbAllMemoryBoardData(result);
  //             // Handle offline scenario if needed
  //           }
  //           setDescription('');
  //           ModalVisible(false);
  //         } else {
  //           Alert.alert(
  //             'Error',
  //             'Failed to add memory board note. Backend server return false.',
  //           );
  //         }
  //       } else {
  //         Alert.alert('Warning', 'This memory board note already exists.');
  //       }
  //     } else {
  //       // Empty description
  //       setDescriptionError(true);
  //       Alert.alert('Error', 'Please enter a description.');
  //     }
  //   } catch (error) {
  //     // Error occurred
  //     Alert.alert(
  //       'Error',
  //       'Failed to add memory board note. Please try again later.',
  //     );
  //   }
  // };

  const clearDescription = () => {
    setDescription('');
  };

  let orientation = HandleModeChange();
  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}
        onRequestClose={clearDescription}>
        <TouchableOpacity onPress={ModalVisible} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}>
              <View style={styles.settingsmodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={`Add Memory Board Note`}
                  />

                  <TouchableOpacity onPress={ModalVisible}>
                    <CustomIcon
                      imageUrl={CloseImg}
                      imageStyle={styles.closeImg(iconSize)}
                    />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text
                    style={{
                      marginRight: 10,
                      fontFamily: FontsFamily.SOFIAPROMEDIUM,
                      fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                      letterSpacing: LettersSpacing.NORMAL,
                      color: Colors.Icon_black,
                    }}>
                    Note :
                  </Text>
                </View>
                <View style={styles.memorycontainer}>
                  <View>
                    <TextInput
                      multiline
                      placeholder="Please enter description."
                      value={description}
                      onChangeText={handleChange}
                    />
                  </View>
                </View>

                <View>
                  <View style={styles.btnsView}>
                    <TouchableOpacity
                      style={styles.firstBtn}
                      onPress={ModalVisible}>
                      <View style={{flexDirection: 'row'}}>
                        <Icon
                          name={'close'}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={styles.IconStyle}
                        />
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SMALLSEMI,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPRO,
                            color: Colors.black3,
                          }}>
                          {'Cancel'}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.secondbtn}
                      onPress={saveMemoryBoardNote}>
                      <View style={{flexDirection: 'row'}}>
                        <Icon
                          name={IconNames.SAVE}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={styles.IconStyle}
                        />
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SMALLSEMI,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPRO,
                            color: Colors.black3,
                          }}>
                          {Strings.SAVE}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default AddMemoryBoardNote;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    backgroundColor: Colors.modalbgColor,
  },
  errorBorder: {
    borderColor: 'red',
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: orientation === Varaitions.LANDSCAPE ? '50%' : '40%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '95%',
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
    overflow: 'hidden',
  }),
  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },

  memorycontainer: {
    flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
    height: '70%', // Set the height of the container View
  },

  closeImg: iconSize => ({
    height: increaseIconSize(20, iconSize),
    width: increaseIconSize(20, iconSize),
    marginLeft: 5,
  }),
  btnsView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 6,
  },
  firstBtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 30,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  secondbtn: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 30,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
});
