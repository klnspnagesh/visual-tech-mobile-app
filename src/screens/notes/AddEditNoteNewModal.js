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

import {useFontSize} from '../../components/FontSizeContext';
import {getUserFromStorageAsync} from '../../services/LocalStorage';
import {addWorkFlowNotesAsync} from '../../services/NotesService';
const CloseImg = require('../../assets/Images/CloseOverlay.png');

const AddEditNoteNewModal = ({NoteModalVisible, handleNoteModal}) => {
  console.log(NoteModalVisible, handleNoteModal, 'asdbasn');
  const {fontSize, iconSize} = useFontSize();
  const [description, setDescription] = React.useState('');
  const [descriptionError, setDescriptionError] = React.useState(false);
  const [noteLoading, setNoteLoading] = React.useState(false);
  const [discription, setDiscription] = React.useState('');

  let orientation = HandleModeChange();

  const addEditNoteFun = async () => {
    setNoteLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
    let error = '';

    // if (flag && !title) {
    //   error = Strings.TITLEERROR;
    // }

    if (!discription) {
      error = Strings.DESCRIPTIONERROR;
    }

    if (!title && !discription) {
      error = Strings.TILEDESCRIPTIONERROR;
    }

    if (!error) {
      try {
        let res;
        // if (flag) {
        if (flag || isEdited) {
          const requestBody = {
            content: discription,
            title: '',
            // technician: user,
          };
          const response = await addWorkFlowNotesAsync(
            noteId,
            isCustomerNotes === true ? custNo : sono,

            sono ? sono : 0,
            isCustomerNotes === true
              ? notesTagsTypes.customer
              : notesTagsTypes.work_order,

            requestBody,
            isCustomerNotes,
            custNo,
            identifier,
            uuid,
            isConnected,
            noteId,
            item,
            noteIdForUrl,
          );

          const {data} = response;

          res = {
            data: {
              note: {
                id: data?.notesResponse?.note_id,
                type: '',
                notes: data?.notesResponse?.notes,
                title: data?.notesResponse?.title,
                reference_type: data?.notesResponse?.reference_type,
                reference_id: data?.notesResponse?.reference_id,
                transaction_id: data?.notesResponse?.transaction_id,
                uuid_id: data?.notesResponse?.uuid_id,
                workorder_id: data?.notesResponse?.work_order_id,
              },
            },

            reason: Mediacenter_values.Req_success,
            success: true,
          };
        } else {
          if (discription !== item.content) {
            const requestBody = {
              content: discription,
              title: title,
              technician: user,
            };

            const offlineData = await addWorkFlowNotesAsync(
              noteId,
              isCustomerNotes === true ? custNo : sono,
              // isCustomerNotes === true ? sono : sono,
              sono ? sono : 0,
              isCustomerNotes === true
                ? notesTagsTypes.customer
                : notesTagsTypes.work_order,

              requestBody,
              isCustomerNotes,
              custNo,
              identifier,
              uuid,
              isConnected,
              noteId,
              item,
              noteIdForUrl,
            );

            res = {
              data: {
                note: {
                  id: offlineData?.data?.note_id,
                  type: '',
                  notes: offlineData?.data?.notes,
                  title: offlineData?.data?.title,
                  reference_type: offlineData?.data?.reference_type,
                  reference_id: offlineData?.data?.reference_id,
                  transaction_id: offlineData?.data?.transaction_id,
                  uuid_id: offlineData?.data?.uuid_id,
                  workorder_id: offlineData?.data?.work_order_id,
                },
              },
              reason: Mediacenter_values.Req_success,
              success: true,
            };

            if (route.params?.postEditGoBack) {
              navigation.goBack();
            }
          } else {
            // Show alert
            Alert.alert('Please edit the note before saving.');
            setNoteLoading(false);
            return;
          }
        }

        if (isEquipmentNotes) {
          if (res?.success) {
            [res.data.note.owner] = [res.data.note.owner_id];

            let target = {
              content: null,
              date_created: null,
              id: null,
              owner: null,
              title: null,
            };

            target.content = res?.data?.note?.content;
            target.date_created = res?.data?.note?.last_modified; // Assuming you want to use last_modified for date_created
            target.id = parseInt(res?.data?.note?.id, 10);
            target.owner = parseInt(res?.data?.note?.owner, 10);
            target.title = res?.data?.note?.title;

            newNotePush(target);
            newHighlightedNoteIdPush(target?.id);

            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isDetailsNotes) {
          if (res?.success) {
            // handleDetailsSelectedNoteId(+res?.data?.note?.id);
            await saveUserInLocalStorageAsync(
              +res?.data?.note?.id,
              'SelectedNoteId',
            );
            setDiscription('');
            setTitle('');
            // saveFlagForTabRender(true);
            handleinstantNotePush(res, isEdited);
            SubNavigation({
              navigation: navigation.goBack(),
            });
          }
        } else if (isCustomerNotes) {
          if (res?.success) {
            handleCustomerSelectedNoteId(res?.data?.note);

            // await saveUserInLocalStorageAsync(
            //   +res?.data?.note?.id,
            //   'SelectedNoteId',
            // );

            setDiscription('');
            setTitle('');
            SubNavigation({
              navigation: navigation.goBack(),
            });
            // SubNavigation({
            //   to: NOTES,
            //   params: {
            //     sono: sono,
            //     jobStatus: prevStatus,
            //     custNo: custNo,
            //     customerName: customerName,
            //     action: Strings.WORKORDERNOTE,
            //     work_order_workflow_id: work_order_workflow_id,
            //     workorder_step_id: workorder_step_id,
            //     selectedNoteId: flag ? res?.data?.note?.id : item?.id,
            //     navigateTwoStop: navigateTwoStop,
            //     navFalsey: true,
            //     custnotes: true,
            //     isCustomerNotes: true,
            //     // action: action,
            //   },

            //   navigation: navigation,
            // });
          }
        } else {
          if (res?.success) {
            setDiscription('');
            setTitle('');
            navBack
              ? SubNavigation({
                  navigation: navigation.goBack(),
                })
              : SubNavigation({
                  to: NOTES,
                  params: {
                    sono: sono,
                    jobStatus: prevStatus,
                    custNo: custNo,
                    customerName: customerName,
                    action: Strings.WORKORDERNOTE,
                    work_order_workflow_id: work_order_workflow_id,
                    workorder_step_id: workorder_step_id,
                    selectedNoteId: flag ? res?.data?.note?.id : item?.id,
                    navigateTwoStop: navigateTwoStop,
                    custnotes: false,
                    // action: action,
                  },

                  navigation: navigation,
                });
          }
        }
      } catch (err) {}
    } else {
      setNoteCannotBeSavedModal(true);
    }
    setNoteLoading(false);
  };
  return (
    <Modal
      animationType={Strings.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={NoteModalVisible}>
      <TouchableOpacity onPress={handleNoteModal} style={styles.modalfirst}>
        <View style={styles.centeredView}>
          <TouchableWithoutFeedback
            style={styles.settingsmodalView(orientation)}>
            <View style={styles.settingsmodalView(orientation)}>
              <View style={styles.settingstxtView}>
                <CustomText
                  txtStyle={styles.headertext(fontSize)}
                  text={`Add Edit Note`}
                />

                <TouchableOpacity onPress={handleNoteModal}>
                  <CustomIcon
                    imageUrl={CloseImg}
                    imageStyle={styles.closeImg(iconSize)}
                  />
                </TouchableOpacity>
              </View>

              {/* <View>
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
                </View> */}
              <View style={styles.memorycontainer}>
                <View>
                  <TextInput
                    multiline
                    placeholder="Please enter description."
                    value={description}

                    // onChangeText={handleChange}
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
                    onPress={NoteModalVisible}>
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
                    onPress={addEditNoteFun}>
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
  );
};

export default AddEditNoteNewModal;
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
    // backgroundColor: Colors.searchbgColor,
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
