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
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import {
  TOP_TABS_NAVIGATION,
  Varaitions,
  ViewType,
  WINDOWHEIGHT,
  WINDOWWIDTH,
  WORK_FLOW,
  notesTagsTypes,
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
  workflowpreview,
  setIsInMemoryBoardState,
  wolisttype,
  removeInMemoryBoard,
  EQUIPMENTINFO,
  eqptType,
  wodetails,
  eqptinfo,
  custtype,
  customermbnote,
}) => {
  console.log(preview, 'linij');
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [memoryBoardNote, setmemoryBoardNote] = React.useState({});
  const [InfoDetails, setInfoDetails] = React.useState({});

  const [memoryBoardeditNote, setMemoryBoardeditNote] = React.useState({
    note: preview?.note ? preview?.note : memoryBoardNote?.note,
  });

  const handleChange = text => {
    setDescription(text);
    setDescriptionError(false);
  };

  const handlenoteChange = text => {
    setMemoryBoardeditNote({
      ...memoryBoardeditNote,
      note: text,
    });
  };

  // const getMemoryInfoPreview = React.useCallback(async () => {
  //   db.transaction(tx => {
  //     tx.executeSql(
  //       'SELECT * FROM recent_view',
  //       [],
  //       async (_, results) => {
  //         if (results.rows.length > 0) {
  //           let memoryNoteDataPreview = [];
  //           for (let i = 0; i < results.rows.length; i++) {
  //             memoryNoteDataPreview.push(results.rows.item(i));
  //           }

  //           // Handle the data according to your needs
  //           let mNote = memoryNoteDataPreview[0];

  //           const descText = preview?.note ? preview?.note : mNote?.note;
  //           setDescription(descText);
  //           // console.log(mNote, 'kajshdkj');
  //           setmemoryBoardNote(mNote);
  //         } else {
  //           // Handle case when there are no results
  //         }
  //       },
  //       (_, error) => {
  //         console.error('SQL error:', error);
  //         // Handle SQL error
  //       },
  //     );
  //   });
  // }, []);

  const getMemoryInfoPreview = React.useCallback(
    async (referenceId, referenceType) => {
      db.transaction(tx => {
        tx.executeSql(
          'SELECT * FROM recent_view WHERE reference_id=? AND reference_type=?',
          [referenceId, referenceType],
          async (_, results) => {
            if (results.rows.length > 0) {
              let memoryNoteDataPreview = [];
              for (let i = 0; i < results.rows.length; i++) {
                memoryNoteDataPreview.push(results.rows.item(i));
              }

              // Handle the data according to your needs
              let mNote = memoryNoteDataPreview[0];

              const descText = preview?.note ? preview?.note : mNote?.note;
              setDescription(descText);

              setmemoryBoardNote(mNote);
            } else {
              // Handle case when there are no results
            }
          },
          (_, error) => {
            console.error('SQL error:', error);
            // Handle SQL error
          },
        );
      });
    },
    [],
  );

  // Example of how you might use this function
  React.useEffect(() => {
    if (preview && preview.id) {
      // Dynamically pass referenceId and referenceType as needed
      getMemoryInfoPreview(preview.id, notesTagsTypes.work_order); //  100 with the appropriate reference type
    } else if (preview && preview.work_order_workflow_id) {
      getMemoryInfoPreview(
        preview.work_order_workflow_id,
        notesTagsTypes.work_order_work_flow, //50
      );
    } else if (preview && preview.equipment_id) {
      getMemoryInfoPreview(preview.equipment_id, notesTagsTypes.equipment); //11
    } else if (preview && preview.type === 'CUSTOMER') {
      getMemoryInfoPreview(preview?.reference_id, notesTagsTypes.customer); //10
    } else {
      console.warn('Unknown preview type');
      return; // Exit if the type is unknown
    }
  }, [preview, getMemoryInfoPreview]);

  const clearDescription = () => {
    setDescription('');
  };

  // React.useEffect(() => {

  //   // setDescription(preview?.note ? preview?.note : memoryBoardNote?.note);
  // }, [preview]);
  let orientation = HandleModeChange();
  // const handlePress = React.useCallback(
  //   async (viewType, referenceId, refType, recentViewId) => {
  //     try {
  //       // Call the database function to find and remove if exists
  //       let res = await findAndRemoveIfExists(
  //         viewType,
  //         referenceId,
  //         refType,
  //         recentViewId,
  //       );
  //       res && removeItem(viewType, referenceId, refType, recentViewId);
  //       !res && Alert.alert('Record not exist');
  //       ModalVisible();
  //     } catch (error) {}
  //   },
  //   [ModalVisible, removeItem],
  // );

  const handlePress = React.useCallback(async (woId, recentViewId) => {
    try {
      // Call the database function to find and remove if exists

      let res = await findAndRemoveIfExists(woId, recentViewId);

      // If record was deleted locally, call the API
      if (res) {
        let apiRes = await deleteMemoryBoardNoteAsync(woId, recentViewId);

        setIsInMemoryBoardState;

        if (preview?.work_order_workflow_id) {
          removeInMemoryBoard(preview?.work_order_workflow_id);
        } else {
          removeItem(woId, recentViewId);
        }
        ModalVisible();
      } else {
        Alert.alert('Record not exist');
      }
    } catch (error) {
      console.error('Error occurred:', error);
      // Handle errors as needed
    }
  }, []);

  const editmbnote = async memoryBoardNote => {
    // try {
    // Log the note data for debugging
    //   const apiEndpoint = 'https://your-api-url.com/notes';
    //   const noteId = memoryBoardNote.id;
    //   const updatedNoteData = {
    //     title: memoryBoardNote.title,
    //     content: memoryBoardNote.content,
    //   };
    //   // Send the PUT request to update the note
    //   const response = await fetch(`${apiEndpoint}/${noteId}`, {
    //     method: 'PUT',
    //     headers: {
    //       'Content-Type': 'application/json',
    //       'Authorization': 'Bearer YOUR_ACCESS_TOKEN',
    //     },
    //     body: JSON.stringify(updatedNoteData),
    //   });
    //   if (!response.ok) {
    //     throw new Error(`Error: ${response.statusText}`);
    //   }
    //   // Optionally, handle the response data
    //   const responseData = await response.json();
    // } catch (error) {
    //   console.error('Failed to update the note:', error);
    // }
  };

  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}
        onRequestClose={clearDescription}>
        <TouchableOpacity onPress={ModalVisible} style={styles.modalfirst(orientation)}>
        <KeyboardAvoidingView style={{flex:1,justifyContent:'center'}} behavior= {(Platform.OS === 'ios')? "padding" : null}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}>
              <View style={styles.settingsmodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  {preview?.type === 'WORKORDER' && (
                    <View style={{flex: 1}}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <View>
                            <Text
                              style={styles.headertext(fontSize)}
                              numberOfLines={1}>
                              {preview?.name}
                            </Text>
                          </View>
                          <View style={{marginLeft: 5}}>
                            <Text style={styles.headertextid(fontSize)}>
                              #{preview?.id}
                            </Text>
                          </View>
                        </View>

                        <View>
                          <TouchableOpacity onPress={ModalVisible}>
                            <CustomIcon
                              imageUrl={CloseImg}
                              imageStyle={styles.closeImg(iconSize)}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View>
                        <View>
                          <Text
                            style={{
                              marginRight: 10,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              letterSpacing: LettersSpacing.NORMAL,
                              color: Colors.Icon_black,
                            }}
                            numberOfLines={1}>
                            Description :{' '}
                            {preview?.desc
                              ? preview?.desc
                              : preview?.description}
                          </Text>
                        </View>

                        <View style={styles.memorycontainer}>
                          {/* <ScrollView
                            style={{flex: 1}}
                            contentContainerStyle={{flexGrow: 1}}> */}
                          <View style={{flex: 1}}>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={
                                description
                                // preview?.note
                                //   ? preview?.note
                                //   : memoryBoardNote?.note
                              }
                              onChangeText={handleChange}
                              editable={false}
                              style={{
                                marginTop: -10,
                                padding: 10,
                                fontSize: 16,
                                // minHeight: '60%',
                              }}
                            />
                          </View>
                          {/* </ScrollView> */}
                        </View>

                        <View style={styles.removebtnView}>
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
                            {/* {preview?.type === 'EQUIPMENT' ? (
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
                            ) : ( */}
                            {wodetails === true ? (
                              ''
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
                            {/* )} */}

                            <TouchableOpacity
                              style={styles.firstBtn}
                              onPress={ModalVisible} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                              {/* onPress={editmbnote(memoryBoardNote)}> */}

                              <View style={{flexDirection: 'row'}}>
                                <Icon
                                  name={'close'}
                                  color={Colors.INBLACK}
                                  size={increaseIconSize(
                                    IconSizes.VERYSMALL,
                                    iconSize,
                                  )}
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
                          </View>
                        </View>
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.settingstxtView}>
                  {/* {workflowpreview === true &&
                    preview?.reference_type === 40 && ( */}
                  {/* {(workflowpreview === true &&
                    preview?.reference_type === 40) ||
                  preview?.work_order_workflow_id ? ( */}
                  {preview?.type === 'WORKFLOW' ? (
                    <View style={{flex: 1}}>
                      <View
                        style={{
                          flexDirection: 'row',
                          justifyContent: 'space-between',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <View>
                            <Text style={styles.headertext(fontSize)}>
                              {preview?.workflow_name
                                ? preview?.workflow_name
                                : preview?.label}
                            </Text>
                          </View>
                          <View style={{marginLeft: 5}}>
                            <Text style={styles.headertextid(fontSize)}>
                              #
                              {mBoardProps.sono
                                ? mBoardProps.sono
                                : preview?.work_order_id}
                            </Text>
                          </View>
                        </View>

                        <View>
                          <TouchableOpacity onPress={ModalVisible}>
                            <CustomIcon
                              imageUrl={CloseImg}
                              imageStyle={styles.closeImg(iconSize)}
                            />
                          </TouchableOpacity>
                        </View>
                      </View>
                      <View>
                        <View>
                          <Text
                            style={{
                              marginRight: 10,
                              fontFamily: FontsFamily.SOFIAPROMEDIUM,
                              fontSize: increaseFontSize(
                                FontsValues.SMALL,
                                fontSize,
                              ),
                              letterSpacing: LettersSpacing.NORMAL,
                              color: Colors.Icon_black,
                            }}
                            numberOfLines={1}>
                            Description :{' '}
                            {preview?.desc
                              ? preview?.desc
                              : preview?.description}
                          </Text>
                        </View>

                        <View style={styles.memorycontainer}>
                          <View>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={
                                preview?.note
                                  ? preview?.note
                                  : memoryBoardNote?.note
                              }
                              editable={false}
                              style={{marginTop: -10}}
                            />
                          </View>
                        </View>

                        <View style={styles.removebtnView}>
                          <TouchableOpacity
                            onPress={() =>
                              handlePress(
                                mBoardProps.sono
                                  ? mBoardProps.sono
                                  : preview?.work_order_id,

                                preview?.recent_view_id
                                  ? preview?.recent_view_id
                                  : memoryBoardNote?.recent_view_id,
                              )
                            }
                            style={styles.secondbtn3}>
                            <View
                              style={{
                                flexDirection: 'row',
                              }}>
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
                              onPress={ModalVisible} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                              <View style={{flexDirection: 'row'}}>
                                <Icon
                                  name={'close'}
                                  color={Colors.INBLACK}
                                  size={increaseIconSize(
                                    IconSizes.VERYSMALL,
                                    iconSize,
                                  )}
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
                                  {'Close'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                            {workflowpreview === true ? (
                              ''
                            ) : (
                              <TouchableOpacity
                                style={styles.secondbtn}
                                onPress={() => {
                                  SubNavigation({
                                    to: TOP_TABS_NAVIGATION,
                                    params: {
                                      sono: preview?.work_order_id,
                                      interfacenumber:
                                        preview?.interface_number,
                                      custNo: preview?.customer_id,
                                      customerName: preview?.customer_name,
                                      customerDesc: preview?.desc,
                                      jobStatus: preview?.status,
                                      cookies: '',
                                      attachment: '',
                                      woObject: '',
                                      screen: WORK_FLOW,
                                    },
                                    navigation: navigation,
                                  });
                                  ModalVisible();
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
                                    {'Open WorkFlow'}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            )}
                            {/* {preview?.type === 'WORKFLOW' ? (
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
                            )} */}
                          </View>
                        </View>
                      </View>
                    </View>
                  ) : (
                    ''
                  )}
                </View>

                {/* //eqpttype   */}
                <View style={styles.settingstxtView}>
                  {/* {(eqptType === true && preview?.reference_type === 30) ||
                  preview?.equipment_id ? ( */}
                  {
                    preview?.type === 'EQUIPMENT' && (
                      <View style={{flex: 1}}>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          }}>
                          <View style={{flexDirection: 'row'}}>
                            <View>
                              <Text style={styles.headertext(fontSize)}>
                                {preview?.equipment_type}
                              </Text>
                            </View>

                            <View style={{marginLeft: 5}}>
                              <Text style={styles.headertextid(fontSize)}>
                                /{' '}
                                {preview?.manufacturer?.manufacturer_name
                                  ? preview?.manufacturer?.manufacturer_name
                                  : preview?.manufacturer_code}
                              </Text>
                            </View>
                          </View>

                          <View>
                            <TouchableOpacity onPress={ModalVisible}>
                              <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImg(iconSize)}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View>
                          <View>
                            <Text
                              style={{
                                marginRight: 10,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                letterSpacing: LettersSpacing.NORMAL,
                                color: Colors.Icon_black,
                              }}>
                              Model # : {preview?.model_number}
                            </Text>
                            <Text
                              style={{
                                marginRight: 10,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                letterSpacing: LettersSpacing.NORMAL,
                                color: Colors.Icon_black,
                              }}>
                              Serial # : {preview?.serial_number}
                            </Text>
                          </View>

                          <View style={styles.memorycontainereqpttt}>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={memoryBoardNote?.note}
                              editable={false}
                              style={{marginTop: -10}}
                            />
                          </View>

                          <View style={styles.removebtnView}>
                            <TouchableOpacity
                              onPress={() =>
                                handlePress(
                                  mBoardProps?.sono,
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

                          <View style={styles.btnsView}>
                            <TouchableOpacity
                              style={styles.firstBtn}
                              onPress={ModalVisible} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                              <View style={{flexDirection: 'row'}}>
                                <Icon
                                  name={'close'}
                                  color={Colors.INBLACK}
                                  size={increaseIconSize(
                                    IconSizes.VERYSMALL,
                                    iconSize,
                                  )}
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
                                  {'Close'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                            {eqptinfo === true ? null : (
                              <TouchableOpacity
                                onPress={() => {
                                  navigation.navigate(
                                    Strings.TOP_EQUIP_TABS_NAVIGATION,
                                    {
                                      screen: Strings.EQUIPMENT_INFO,
                                      params: {
                                        equipmentName: preview?.equipment_name,
                                        equipmentId: preview?.equipment_id,
                                        id: preview?.equipment_id,
                                        equipObj: preview,
                                        editable: false,
                                        sono: mBoardProps?.sono,
                                        mBoardProps,
                                        status: 'To Do',
                                      },
                                    },
                                  );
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
                                    source={require('../../assets/Images/inkedEqpt.png')}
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
                            )}
                          </View>
                        </View>
                      </View>
                    )
                    // {/* ) : (
                    //   ''
                    // )} */}
                  }
                </View>

                {/* //customer// */}

                <View style={styles.settingstxtView}>
                  {preview?.type === 'CUSTOMER' ? (
                    <View style={{flex: 1}}>
                      <View>
                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                          }}>
                          <View style={{flexDirection: 'row'}}>
                            <View>
                              <Text style={styles.headertext(fontSize)}>
                                {preview?.customer_name
                                  ? preview?.customer_name
                                  : preview?.name}
                              </Text>
                            </View>

                            {/* <View style={{marginLeft: 5}}>
                                <Text style={styles.headertextid(fontSize)}>
                                  /{' '}
                                  {preview?.manufacturer?.manufacturer_name
                                    ? preview?.manufacturer?.manufacturer_name
                                    : preview?.manufacturer_code}
                                </Text>
                              </View> */}
                          </View>

                          <View>
                            <TouchableOpacity onPress={ModalVisible}>
                              <CustomIcon
                                imageUrl={CloseImg}
                                imageStyle={styles.closeImg(iconSize)}
                              />
                            </TouchableOpacity>
                          </View>
                        </View>

                        <View>
                          <View>
                            <Text
                              style={{
                                marginRight: 10,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                letterSpacing: LettersSpacing.NORMAL,
                                color: Colors.Icon_black,
                              }}>
                              Customer # : {preview?.reference_id}
                            </Text>
                            <Text
                              style={{
                                marginRight: 10,
                                fontFamily: FontsFamily.SOFIAPROMEDIUM,
                                fontSize: increaseFontSize(
                                  FontsValues.SMALL,
                                  fontSize,
                                ),
                                letterSpacing: LettersSpacing.NORMAL,
                                color: Colors.Icon_black,
                              }}>
                              Address # : {preview?.address}
                            </Text>
                          </View>

                          <View style={styles.memorycontainereqpttt}>
                            <TextInput
                              multiline={true}
                              placeholder="Please enter description."
                              value={preview?.note}
                              editable={false}
                              style={{marginTop: -10}}
                            />
                          </View>

                          <View style={styles.removebtnView}>
                            <TouchableOpacity
                              onPress={() =>
                                handlePress(
                                  mBoardProps?.sono
                                    ? mBoardProps?.sono
                                    : mBoardProps.wonumb,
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

                          <View style={styles.btnsView}>
                            <TouchableOpacity
                              style={styles.firstBtn}
                              onPress={ModalVisible} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                              <View style={{flexDirection: 'row'}}>
                                <Icon
                                  name={'close'}
                                  color={Colors.INBLACK}
                                  size={increaseIconSize(
                                    IconSizes.VERYSMALL,
                                    iconSize,
                                  )}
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
                                  {'Close'}
                                </Text>
                              </View>
                            </TouchableOpacity>
                            {custtype === true ? (
                              ''
                            ) : (
                              <TouchableOpacity
                                onPress={() => {
                                  navigation.navigate(
                                    'TOP_CUST_TABS_NAVIGATION',
                                    {
                                      screen: 'INFO_CUSTOMER',
                                      custItem: preview?.reference_id,
                                      wonum: preview?.work_order_id,
                                      status: 'To Do',
                                      interfacenumber: preview?.work_order_id,
                                      custName: preview?.customer_name,
                                    },
                                  );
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
                                    source={require('../../assets/Images/Userimg.png')}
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
                                    {'Open Customer'}
                                  </Text>
                                </View>
                              </TouchableOpacity>
                            )}
                          </View>
                        </View>
                      </View>
                    </View>
                  ) : (
                    ''
                  )}
                </View>

                {/* {preview?.type === 'EQUIPMENT' ? (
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
                )} */}
                {/* <View
                  style={[
                    styles.memorycontainer,
                    descriptionError && styles.errorBorder,
                  ]}> */}

                {/* <View style={styles.btnsView}>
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
                </View> */}

                {/* <View>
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
                </View> */}
              </View>
            </TouchableWithoutFeedback>
          </View>
          </KeyboardAvoidingView>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default MemoryBoardModalPreview;
const styles = StyleSheet.create({
  modalfirst: orientation => ({
    height:
      orientation === Varaitions.LANDSCAPE
        ? (WINDOWHEIGHT * 49) / 100
        : WINDOWHEIGHT,
    width: '100%',
    backgroundColor: Colors.modalbgColor,
  }),
  errorBorder: {
    borderColor: 'red',
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    maxWidth: 250,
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
    height: orientation === Varaitions.LANDSCAPE ? '90%' : '42%',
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
    // flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
    height: '58%', // Set the height of the container View
  },

  memorycontainereqpttt: {
    // flex: 1,
    borderWidth: 1,
    borderColor: 'gray',
    borderRadius: 8,
    marginTop: 5,
    backgroundColor: Colors.searchbgColor,
    // padding: 8,
    height: '53%', // Set the height of the container View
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
  removebtnView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 6,
    // width: WINDOWWIDTH,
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
    width: '70%',
    borderColor: Colors.black,
    borderWidth: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    backgroundColor: Colors.searchbgColor,
  },
  IconStyle: {marginRight: 3, marginTop: 1},
});
