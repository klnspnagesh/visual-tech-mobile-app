import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
} from 'react-native';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import CustomTextInput from '../../../components/molecules/CustomTextInput';
import CustomButton from '../../../components/atoms/CustomButton';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {ModalProperties} from '../../../utils/constants';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {addWorkFlowNotesAsync} from '../../../services/NotesService';
import LoginStyles from '../../login/LoginStyles';
import db from '../../../sqlDatabase/SqliteMainDb';
import {getnotesDetails} from '../../../sqlDatabase/LocalDbComponents/DbNotes';
import NetInfo from '@react-native-community/netinfo';

const AddNoteModal = ({
  handleAddNoteModal,
  handleNoteCloseModal,
  route,
  Item,
  handleAddedNote,
  noteState,
}) => {
  const {sono} = route.params;
  const {custNo} = route.params;
  console.log(Item?.notes?.workorder_workflow_step_notes[0], 'line32');
  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;
  const [discription, setDiscription] = React.useState(
    Item?.notes?.workorder_workflow_step_notes?.length > 0 &&
      Item?.notes?.workorder_workflow_step_notes[0] !== undefined
      ? Item?.notes?.workorder_workflow_step_notes[0].content
      : '',
  );
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [internetConnection, setinternetConnection] = React.useState(false);

  NetInfo.fetch().then(state => {
    // setConnectionStatus(state.type);
    setinternetConnection(state.isConnected);
  });

  const handleCancel = () => {
    setDiscription(
      Item?.notes?.workorder_workflow_step_notes?.length > 0 &&
        Item?.notes?.workorder_workflow_step_notes[0] !== undefined
        ? Item?.notes?.workorder_workflow_step_notes[0]
        : '',
    );
    handleAddNoteModal();
  };
  const WorkFlowaddNoteFun = async ItemObj => {
    console.log(ItemObj, 'line60');
    let note_id = 0;
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const companyId = await getUserFromStorageAsync(Strings.COMPANYID2);
    const trimmedDescription = discription.trim();
    const Input = {
      content: trimmedDescription,
      title: user,
      technician: user,
    };
    if (trimmedDescription.length === 0) {
      setisvalid(true);
    } else {
      if (internetConnection) {
        try {
          const res = await addWorkFlowNotesAsync(
            ItemObj.notes.workorder_workflow_step_notes.length > 0
              ? ItemObj.notes.workorder_workflow_step_notes[0].id
              : 0,
            // note_id, //id
            0, //equipmentid
            user, //technician
            sono,
            workordworkFlowId,
            workordStepId,
            0, //workflowid
            custNo,
            companyId, //company
            Input,
          );
          console.log(res, 'line899', ItemObj.notes);
          if (res?.success) {
            if (ItemObj.notes.workorder_workflow_step_notes.length === 0) {
              ItemObj.notes.workorder_workflow_step_notes = [];
              ItemObj.notes.workorder_workflow_step_notes.push(res?.data);
            } else {
              console.log(trimmedDescription, 'trimmedDescription');
              ItemObj.notes.workorder_workflow_step_notes[0] = Input;
            }

            note_id = res?.data?.id;
            // ItemObj.notes.workorder_workflow_step_notes[0].id = note_id;
            setisvalid(false);

            handleAddedNote(res.data, ItemObj);
            handleAddNoteModal();
            // setDiscription('');
          } else {
            setisvalid(true);
            seterrTxt(res.reason);
          }
        } catch (err) {
          console.log(err, 'consoleErr');
        }
      } else {
      }

      const notesFinalArray = await getnotesDetails(
        sono,
        ItemObj.work_order_workflow_id,
        ItemObj.workorder_step_id,
      );
      if (notesFinalArray.workorder_workflow_step_notes.length === 0) {
        return new Promise((resolve, reject) => {
          try {
            db.transaction(tx => {
              tx.executeSql(
                'SELECT * FROM notes where workorder_workflow_id=? and workorder_step_id=?',
                [ItemObj.work_order_workflow_id, ItemObj.workorder_step_id],
                (txnotes, results) => {
                  if (results.rows.length === 0) {
                    txnotes.executeSql(
                      'INSERT INTO notes(wrk_ord_nbr, owner, content, title,workorder_workflow_id,workorder_step_id,workflow_id,step_id) VALUES (?, ?, ?, ?, ?,?,?,?)',
                      [
                        sono,
                        user,
                        trimmedDescription,
                        '',
                        ItemObj.work_order_workflow_id,
                        ItemObj.workorder_step_id,
                        ItemObj.workflow_id,
                        ItemObj.workflow_step_id,
                      ],
                      async (txinsert, notesresults) => {
                        if (notesresults.rowsAffected > 0) {
                          txinsert.executeSql(
                            'INSERT INTO Transactions(table_name, transaction_type, index_id, server_sync, server_id) VALUES(?,?,?,?,?)',
                            ['notes', 'add', notesresults.insertId, 1, note_id],
                            (txtran, res) => {},
                          );

                          const notesFinalArr = await getnotesDetails(
                            sono,
                            ItemObj.work_order_workflow_id,
                            ItemObj.workorder_step_id,
                          );
                          // console.log(
                          //   notesFinalArr.workorder_workflow_step_notes,
                          //   'line122',
                          // );
                          if (
                            ItemObj.notes.workorder_workflow_step_notes
                              .length === 0
                          ) {
                            ItemObj.notes.workorder_workflow_step_notes = [];
                            ItemObj.notes.workorder_workflow_step_notes.push(
                              notesFinalArr.workorder_workflow_step_notes[0],
                            );
                          } else {
                            ItemObj.notes.workorder_workflow_step_notes[0] =
                              Input;
                          }
                          handleAddNoteModal();
                          // setDiscription('');
                          setisvalid(false);
                          handleAddedNote(
                            notesFinalArr.workorder_workflow_step_notes[0],
                            ItemObj,
                          );
                        } else {
                          setisvalid(true);
                          // seterrTxt(res.reason);
                        }
                      },
                      error => {
                        reject(error); // Reject the promise in case of an error
                      },
                    );
                  }
                },
              );
            });
          } catch (error) {
            reject(error); // Reject the promise in case of an error
          }
        });
      } else {
        return new Promise((resolve, reject) => {
          try {
            db.transaction(tx => {
              tx.executeSql(
                'UPDATE notes SET content = ? WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
                [
                  trimmedDescription,
                  sono,
                  ItemObj.work_order_workflow_id,
                  ItemObj.workorder_step_id,
                ],
                async (txNupdate, results) => {
                  if (results.rowsAffected > 0) {
                    txNupdate.executeSql(
                      'SELECT * FROM notes WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
                      [
                        sono,
                        ItemObj.work_order_workflow_id,
                        ItemObj.workorder_step_id,
                      ],
                      (txSnotes, selectresults) => {
                        for (let i = 0; i < selectresults.rows.length; ++i) {
                          let Unote_id = selectresults.rows.item(i).id;
                          txSnotes.executeSql(
                            'UPDATE transactions SET transaction_type = ? WHERE index_id = ? AND table_name = ?',
                            ['edit', Unote_id, 'notes'],
                            async (txTU, resultsss) => {
                              txTU.executeSql(
                                'Select * from transactions where index_id = ? AND table_name = ?',
                                [Unote_id, 'notes'],
                                (txTS, res) => {},
                              );
                            },
                          );

                          //  temp.push(results.rows.item(i));
                          //  return temp;
                        }

                        // setuser_id(temp.id);
                        // setUserListItems(temp);
                      },
                    );
                    ///notes insertion
                    const notesFinArray = await getnotesDetails(
                      sono,
                      ItemObj.work_order_workflow_id,
                      ItemObj.workorder_step_id,
                    );
                    if (
                      ItemObj.notes.workorder_workflow_step_notes.length === 0
                    ) {
                      ItemObj.notes.workorder_workflow_step_notes = [];
                      ItemObj.notes.workorder_workflow_step_notes.push(
                        notesFinArray.workorder_workflow_step_notes[0],
                      );
                    } else {
                      ItemObj.notes.workorder_workflow_step_notes[0] = Input;
                    }
                    handleAddNoteModal();
                    // setDiscription('');
                    setisvalid(false);
                    handleAddedNote(
                      notesFinArray.workorder_workflow_step_notes[0],
                      ItemObj,
                    );
                  } else {
                    setisvalid(true);
                    // seterrTxt(res.reason);
                  }
                },
                error => {
                  reject(error); // Reject the promise in case of an error
                },
              );
            });
          } catch (error) {
            reject(error); // Reject the promise in case of an error
          }
        });
      }
    }
  };

  return (
    <View>
      <Modal
        animationType={ModalProperties.ANIMATIONFADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleNoteCloseModal}>
        <TouchableOpacity
          onPress={handleAddNoteModal}
          style={WorkFlowModalStyles.modalfirstaddnote}>
          <View style={WorkFlowModalStyles.centeredViewaddnote}>
            <TouchableWithoutFeedback
              style={WorkFlowModalStyles.addnotemodalView}>
              <View style={WorkFlowModalStyles.addnotemodalView(isvalid)}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertextaddnote}
                    text={noteState ? Strings.EDITNOTE : Strings.NEWNOTE}
                  />
                  <TouchableOpacity onPress={handleAddNoteModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote}
                    />
                  </TouchableOpacity>
                </View>
                {
                  isvalid === true && (
                    <View style={LoginStyles.errorTextView}>
                      <CustomText
                        txtStyle={LoginStyles.errorText}
                        text={
                          discription.trim().length === 0
                            ? Strings.FIELDSNOTEMPTY
                            : errTxt
                        }
                      />
                    </View>
                  )
                  // : (
                  //   <View style={LoginStyles.errorTextView}>
                  //     <CustomText
                  //       txtStyle={LoginStyles.errorText}
                  //       text={errTxt}
                  //     />
                  //   </View>
                  // )
                }
                <View style={WorkFlowModalStyles.customTxtInptView}>
                  {/* <CustomTextInput
                    style={WorkFlowModalStyles.customtxtnpttitleTxt}
                    multiline
                    placeholder={Strings.ENTERINPTTITLE}
                    value={title}
                    onChangeText={text => {
                      setTitle(text);
                      setisvalid(false);
                    }}
                  /> */}

                  <CustomTextInput
                    style={WorkFlowModalStyles.customtxtnptdescTxt}
                    multiline
                    placeholder={Strings.ENTERINPDESC}
                    value={discription}
                    onChangeText={text => {
                      setDiscription(text);
                      setisvalid(false);
                    }}
                  />

                  <View style={WorkFlowModalStyles.addnotebuttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.addnotecustomButton2}
                      text={Strings.SAVE}
                      textStyle={WorkFlowModalStyles.addnotebuttonText2}
                      onClick={() => WorkFlowaddNoteFun(Item)}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonaddnote}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.addnotebuttonText}
                      onClick={() => handleCancel()}
                    />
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

export default AddNoteModal;
