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
  KeyboardAvoidingView,
  Platform,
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

import {localdbAllMemoryBoardData} from '../../sqlDatabase/LocalDbComponents/DbMemoryBoard';
import {findByRecordeRcentViewExists} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
import Loader from '../../utils/Loader';
import {ActivityIndicator} from 'react-native';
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
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [loading, setLoading] = React.useState(false); // State for loading

  // const handleChange = text => {

  //   if (text.length > 200) {
  //     Alert.alert(
  //       'Character Limit Exceeded',
  //       'You can only enter up to 200 characters.',
  //     );
  //     return; // Do not update the state if the limit is exceeded
  //   }
  //   setDescription(text);
  //   setDescriptionError(false);
  // };

  const handleChange = text => {
    if (text.length > 200) {
      text = text.slice(0, 200);
      setDescription(text);
      setDescriptionError(true); // Show error message
      Alert.alert(
        'Character Limit Exceeded',
        'You can only enter up to 200 characters.',
      );
    } else {
      setDescription(text);
      setDescriptionError(false);
    }
  };

  const saveMemoryBoardNote = async () => {
    try {
      if (description.trim() !== '') {
        setLoading(true); // Start loading
        let InpObj = {};

        if (EQUIPMENTINFO) {
          InpObj = {
            view_type: 10,
            reference_type: 11,
            reference_id: Math.trunc(EQUIPMENTID),
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (workflow) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: 101,
            reference_id: Math.trunc(mBoardProps.workflowId),
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else if (customer) {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: 10,
            reference_id: Math.trunc(mBoardProps.sono), //sono here is customernum
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        } else {
          InpObj = {
            view_type: ViewType?.MEMORY_BOARD,
            reference_type: 100,
            reference_id: Math.trunc(mBoardProps.sono),
            resolve: 1,
            note: description,
            work_order_id: Math.trunc(mBoardProps.sono),
            recent_view_id: 0,
          };
        }

        let flag = await findByRecordeRcentViewExists(
          InpObj?.view_type,
          InpObj?.reference_id,
          InpObj?.reference_type,
          InpObj?.work_order_id,
        );

        if (!flag) {
          const result = await addMemoryBoardNoteAsync(InpObj);

          if (result?.success) {
            !workflow && setIsInMemoryBoardState();
            workflow && savePushInMemoryBoard(InpObj?.reference_id);
            await localdbAllMemoryBoardData(result);

            setDescription('');
            setLoading(false);
            ModalVisible(false);
          } else {
            Alert.alert(
              'Error',
              'Failed to add memory board note. Backend server return false.',
            );
          }
        } else {
          Alert.alert('Warning', 'This memory board note already exists.');
        }
      } else {
        setDescriptionError(true);
        Alert.alert('Error', 'Please enter a description.');
      }
    } catch (error) {
      setLoading(false);
    }
  };

  const clearDescription = () => {
    setDescription('');
  };

  let orientation = HandleModeChange();
  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}
        onRequestClose={clearDescription}>
        <TouchableOpacity
          onPress={ModalVisible}
          style={styles.modalfirst}
          disabled={loading}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}>
              <View
                style={styles.settingsmodalView(orientation)}
                pointerEvents={loading === true ? 'none' : 'auto'}>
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
                      style={{margin: 5}}
                    />
                    {/* {descriptionError && (
                      <Text style={{color: 'red'}}>
                        Description exceeds 200 characters.
                      </Text>
                    )} */}
                  </View>
                </View>

                <View>
                  <View style={styles.btnsView}>
                    <TouchableOpacity
                      style={styles.firstBtn}
                      onPress={ModalVisible}
                      hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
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
                      onPress={saveMemoryBoardNote}
                      hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                      <View
                        style={{flexDirection: 'row', alignItems: 'center'}}>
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
                    {loading ? (
                      <ActivityIndicator />
                    ) : (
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
                    )}
                  </TouchableOpacity>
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
  IconStyle: {marginRight: 3},
});
