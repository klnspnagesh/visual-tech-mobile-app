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
import {
  addMemoryBoardNoteAsync,
  deleteMemoryBoardNoteAsync,
} from '../../services/MemoryBoardNoteService';
import InternetConnectionCheck from '../../components/molecules/InternetConnectionCheck';
import {localdbAllMemoryBoardData} from '../../sqlDatabase/LocalDbComponents/DbMemoryBoard';
import {SubNavigation} from '../../navigation/SubNavigation';
import {
  findAndRemoveIfExists,
  findByRecordeRcentViewExists,
} from '../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../components/FontSizeContext';
import db from '../../sqlDatabase/SqliteMainDb';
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
  setIsInMemoryBoardState,
}) => {
  console.log(preview, 'line6555');
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState({});
  console.log(preview, 'item6767');
  const handleChange = text => {
    setDescription(text);
    setDescriptionError(false);
  };

  const getMemoryInfoPreview = React.useCallback(async () => {
    db.transaction(tx => {
      tx.executeSql(
        'SELECT * FROM recent_view where reference_id=? and reference_type=?',
        [preview.id, 20],
        //reference need to get ref type
        async (_, results) => {
          if (results.rows.length > 0) {
            let memoryNoteDataPreview = [];
            for (let i = 0; i < results.rows.length; i++) {
              memoryNoteDataPreview.push(results.rows.item(i));
            }
            console.log(memoryNoteDataPreview, 'memoryNoteDataPreview');
            // Filter memoryNoteData to remove items with reference_type equal to 100
            // const filteredData = memoryNoteData.filter(
            //   item => item.reference_type !== 100,
            // );

            // let res = await fetchSingeResultSet(filteredData);
            let mNote = memoryNoteDataPreview[0];
            // setSingeEntity(res);
            setmemoryBoardNote(mNote);
          } else {
            // Handle case when there are no results
          }
        },
        (_, error) => {
          // Handle SQL error
        },
      );
    });
  }, []);

  React.useEffect(() => {
    getMemoryInfoPreview();
  }, [getMemoryInfoPreview]);

  const clearDescription = () => {
    setDescription('');
  };

  let orientation = HandleModeChange();
  // const handlePress = React.useCallback(
  //   async (viewType, referenceId, refType, recentViewId) => {
  //     console.log(viewType, referenceId, refType, recentViewId, 'line114');
  //     try {
  //       // Call the database function to find and remove if exists
  //       let res = await findAndRemoveIfExists(
  //         viewType,
  //         referenceId,
  //         refType,
  //         recentViewId,
  //       );
  //       console.log(res, 'delrecords');
  //       res && removeItem(viewType, referenceId, refType, recentViewId);
  //       !res && Alert.alert('Record not exist');
  //       ModalVisible();
  //     } catch (error) {}
  //   },
  //   [ModalVisible, removeItem],
  // );

  const handlePress = React.useCallback(async (woId, recentViewId) => {
    console.log(woId, recentViewId, 'line114');
    try {
      // Call the database function to find and remove if exists
      let res = await findAndRemoveIfExists(woId, recentViewId);
      console.log(res, 'delrecords');

      // If record was deleted locally, call the API
      if (res) {
        // Call your API here
        let apiRes = await deleteMemoryBoardNoteAsync(woId, recentViewId);
        console.log(apiRes, 'apiResponse');
        setIsInMemoryBoardState();
        console.log(setIsInMemoryBoardState, 'stateresponse');
        ModalVisible();
        console.log(ModalVisible, 'modalres');
        removeItem(woId, recentViewId);
      } else {
        Alert.alert('Record not exist');
      }
    } catch (error) {
      console.error('Error occurred:', error);
      // Handle errors as needed
    }
  }, []);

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
                      text={
                        preview?.equipment_type
                          ? preview?.equipment_type
                          : preview?.label
                          ? preview?.label
                          : preview?.name
                      }
                    />
                    <CustomText
                      txtStyle={styles.headertextid(fontSize)}
                      text={`# ${
                        preview?.work_order_id
                          ? preview?.work_order_id
                          : preview?.id
                      }`}
                    />
                    {/* work_order_id */}
                  </View>

                  <TouchableOpacity onPress={ModalVisible}>
                    <CustomIcon
                      imageUrl={CloseImg}
                      imageStyle={styles.closeImg(iconSize)}
                    />
                  </TouchableOpacity>
                </View>
                {preview?.type === 'EQUIPMENT' ? (
                  <View>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                        letterSpacing: LettersSpacing.NORMAL,
                        color: Colors.Icon_black,
                      }}>
                      Model # : {preview?.model_number}
                    </Text>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                        letterSpacing: LettersSpacing.NORMAL,
                        color: Colors.Icon_black,
                      }}>
                      Serial # : {preview?.serial_number}
                    </Text>
                  </View>
                ) : (
                  <View>
                    <Text
                      style={{
                        marginRight: 10,
                        fontFamily: FontsFamily.SOFIAPROMEDIUM,
                        fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
                        letterSpacing: LettersSpacing.NORMAL,
                        color: Colors.Icon_black,
                      }}>
                      Description :{' '}
                      {preview?.desc ? preview?.desc : preview?.description}
                    </Text>
                  </View>
                )}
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
                      value={
                        preview?.note ? preview?.note : memoryBoardNote?.note
                      }
                      editable={false}
                      style={{marginTop: -10}}
                    />
                  </View>
                </View>
                <View style={styles.btnsView}>
                  <TouchableOpacity
                    onPress={() =>
                      handlePress(
                        // 10,
                        preview?.work_order_id
                          ? preview?.work_order_id
                          : preview?.id,
                        // preview?.reference_type
                        //   ? preview?.reference_type
                        //   : memoryBoardNote.reference_type,
                        preview?.recent_view_id
                          ? preview?.recent_view_id
                          : memoryBoardNote?.recent_view_id,
                      )
                    }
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
                    {preview?.type === 'EQUIPMENT' ? (
                      <TouchableOpacity
                        style={styles.secondbtn}
                        onPress={() => {
                          // Navigate to the specified screen with the updated parameters
                          navigation.navigate(
                            Strings.TOP_EQUIP_TABS_NAVIGATION,
                            {
                              screen: Strings.EQUIPMENT_INFO,
                              params: {
                                equipmentName: preview?.equipment_name,
                                equipmentId: preview?.equipment_id,
                                id: preview?.equipment_id,
                                // route: newBuildRoute,
                                equipObj: preview,
                                editable: false,
                                sono: mBoardProps?.sono,
                                mBoardProps,
                                status: '',
                              },
                            },
                          );
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <Image
                            style={{
                              height: increaseIconSize(20, iconSize),
                              width: increaseIconSize(20, iconSize),

                              marginRight: 3,
                            }}
                            source={require('../../assets/Images/filledEqpt.png')}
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
                            {'Open Equipment'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    ) : (
                      <TouchableOpacity
                        onPress={() => {
                          SubNavigation({
                            to: TOP_TABS_NAVIGATION,
                            screen: Strings.DETAILS,
                            params: {
                              sono: preview?.work_order_id
                                ? preview?.work_order_id
                                : preview.id,
                              interfacenumber: preview.interface_number
                                ? preview.interface_number
                                : preview?.interfacenumber,
                              custNo: preview.customer_id
                                ? preview?.customer_id
                                : preview?.Customer?.id,
                              customerName: preview.customer_name
                                ? preview.customer_name
                                : preview.Customer?.name,
                              customerDesc: preview?.note
                                ? preview?.note
                                : preview?.description,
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
                    )}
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
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  headertextid: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    paddingHorizontal: 3,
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
