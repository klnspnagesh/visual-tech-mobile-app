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
  Image,
} from 'react-native';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  ViewType,
  referenceType,
  reference_type,
} from '../../utils/constants';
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
import {SubNavigation} from '../../navigation/SubNavigation';
import {
  findAndRemoveIfExists,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
const CloseImg = require('../../assets/Images/CloseOverlay.png');

const MemoryBoardModalPreview = ({
  ModalVisible,
  handleModal,
  navigation,
  mBoardProps,
  workflow,
  equipment,
  preview,
  removeItem,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);

  const handleChange = text => {
    setDescription(text);
    setDescriptionError(false);
  };

  const clearDescription = () => {
    setDescription('');
  };

  let orientation = HandleModeChange();
  const handlePress = React.useCallback(
    async (viewType, referenceId, refType) => {
      try {
        // Call the database function to find and remove if exists
        let res = await findAndRemoveIfExists(viewType, referenceId, refType);
        res && removeItem(viewType, referenceId, refType);
        !res && Alert.alert('Record not exist');
        ModalVisible();
      } catch (error) {}
    },
    [ModalVisible, removeItem],
  );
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
                  <View style={{flexDirection: 'row'}}>
                    <CustomText
                      txtStyle={styles.headertext(fontSize)}
                      text={preview?.label}
                    />
                    {/* <CustomText
                      txtStyle={styles.headertextno}
                      text={preview?.reference_id}
                    /> */}
                  </View>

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
                    Description : {preview?.desc}
                  </Text>
                </View>
                {/* <View
                  style={[
                    styles.memorycontainer,
                    descriptionError && styles.errorBorder,
                  ]}> */}
                <View style={styles.memorycontainer}>
                  <View>
                    <TextInput
                      multiline={true}
                      placeholder="Please enter description."
                      value={preview?.note}
                      editable={false}
                      style={{marginTop: -10}}
                    />
                  </View>
                </View>
                <View style={styles.btnsView}>
                  <TouchableOpacity
                    onPress={() => handlePress(10, preview?.reference_id, 40)}
                    style={styles.secondbtn3}>
                    <View style={{flexDirection: 'row'}}>
                      <Image
                        style={{
                          height: increaseIconSize(16, iconSize),
                          width: increaseIconSize(16, iconSize),
                          marginTop: 1,
                          marginRight: 3,
                        }}
                        source={require('../../assets/Images/MBoardimg.png')}
                      />
                      <Text
                        style={{
                          fontSize: increaseFontSize(
                            FontsValues.SEMISMALL13,
                            fontSize,
                          ),
                          fontFamily: FontsFamily.SOFIAPRO,
                          color: Colors.black3,
                        }}>
                        {'Remove from Memory Board'}
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>

                <View>
                  <View style={styles.btnsView}>
                    <TouchableOpacity
                      style={styles.firstBtn}
                      onPress={ModalVisible}>
                      <View style={{flexDirection: 'row'}}>
                        <Icon
                          name={'close'}
                          color={Colors.INBLACK}
                          size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                          style={styles.IconStyle}
                        />
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SEMISMALL13,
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
                      onPress={() => {
                        SubNavigation({
                          to: TOP_TABS_NAVIGATION,
                          screen: Strings.DETAILS,
                          params: {
                            sono: preview?.work_order_id,
                            interfacenumber: preview.interface_number,
                            custNo: preview.customer_id,
                            customerName: preview.customer_name,
                            customerDesc: preview?.note,
                            jobStatus: preview?.status,
                          },
                          navigation: navigation,
                        });
                        ModalVisible();
                      }}
                      style={styles.secondbtn}>
                      <View style={{flexDirection: 'row'}}>
                        <Image
                          style={{
                            height: increaseIconSize(16, iconSize),
                            width: increaseIconSize(16, iconSize),
                            marginTop: 1,
                            marginRight: 3,
                          }}
                          source={require('../../assets/Images/filerromdoc.png')}
                        />
                        <Text
                          style={{
                            fontSize: increaseFontSize(
                              FontsValues.SEMISMALL13,
                              fontSize,
                            ),
                            fontFamily: FontsFamily.SOFIAPRO,
                            color: Colors.black3,
                          }}>
                          {'Open Work Order'}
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

export default MemoryBoardModalPreview;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    backgroundColor: Colors.modalbgColor,
  },
  errorBorder: {
    borderColor: 'red',
  },
  inputStyle: {
    flex: 1,
    height: '100%',
    padding: 8,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SMALL,
    letterSpacing: LettersSpacing.NORMAL,
    color: Colors.Icon_black,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(17, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  headertextno: {
    fontSize: 17,
    paddingHorizontal: 10,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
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
    height: 35,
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
    height: 35,
    width: '48%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  secondbtn3: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
    width: '57%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
});
