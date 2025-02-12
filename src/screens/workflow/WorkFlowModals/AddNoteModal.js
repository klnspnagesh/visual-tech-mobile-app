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
import {useFontSize} from '../../../components/FontSizeContext';

const AddNoteModal = ({
  handleAddNoteModal,
  handleNoteCloseModal,
  route,
  Item,
  handleAddedNote,
  handleAddedNote2,
  noteState,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const {sono} = route.params;
  const {custNo} = route.params;
  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;
  const [discription, setDiscription] = React.useState('');
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [internetConnection, setinternetConnection] = React.useState(false);

  NetInfo.fetch().then(state => {
    // setConnectionStatus(state.type);
    setinternetConnection(state.isConnected);
  });

  React.useEffect(() => {
    setDiscription(
      Item?.notes?.workorder_workflow_step_notes[0] !== undefined
        ? Item?.notes?.workorder_workflow_step_notes[0]?.content
          ? Item?.notes?.workorder_workflow_step_notes[0]?.content
          : Item?.notes?.workorder_workflow_step_notes[0]?.notes
        : '',
    );
  }, [Item?.notes?.workorder_workflow_step_notes]);
  const handleCancel = () => {
    setDiscription(
      Item?.notes?.workorder_workflow_step_notes[0] !== undefined
        ? Item?.notes?.workorder_workflow_step_notes[0]?.content
          ? Item?.notes?.workorder_workflow_step_notes[0]?.content
          : Item?.notes?.workorder_workflow_step_notes[0]?.notes
        : '',
    );
    handleAddNoteModal();
  };

  function mapNotesOnlineToOffline(res) {
    return {
      content: res.notes || '', // Map 'notes' to 'content'
      date_created: res.created_date || null, // Add 'date_created'
      id: res.id || null, // Add 'id'
      owner: res.technician_id || null, // Map 'technician_id' to 'owner'
      step_id: res.step_id || null,
      technician_id: res.technician_id || null,
      title: res.title || '', // Map 'title' directly
      workflow_id: res.workflow_id || null,
      workorder_step_id: res.workorder_step_id || null,
      workorder_workflow_id: res.workorder_workflow_id || null,
      wrk_ord_nbr: res.work_order_id || null, // Assuming 'workorder_id' maps to 'wrk_ord_nbr'
    };
  }
  const WorkFlowaddNoteFun = async ItemObj => {
    let Input2 = null;
    let server_note_response200 = null;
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
          handleAddNoteModal();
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

          Input2 = {
            id:
              ItemObj.notes.workorder_workflow_step_notes.length > 0
                ? ItemObj.notes.workorder_workflow_step_notes[0].id
                : 0,
            content: trimmedDescription,
            workorder_workflow_id: workordworkFlowId,
            workorder_step_id: workordStepId,
            technician_id: user,
            title: user,
            date_created: new Date(),
            owner: user,
            step_id: null,
            wrk_ord_nbr: sono,
          };
          if (res?.success) {
            if (ItemObj.notes.workorder_workflow_step_notes.length > 0) {
              handleAddedNote2(
                ItemObj.notes.workorder_workflow_step_notes[0]?.id,
                workordworkFlowId,
                workordStepId,
                trimmedDescription,
              );
            }

            let target = mapNotesOnlineToOffline(res?.data);
            server_note_response200 = target;
            note_id = res?.data?.id;

            if (ItemObj.notes.workorder_workflow_step_notes.length === 0) {
              ItemObj.notes.workorder_workflow_step_notes = [];
              ItemObj.notes.workorder_workflow_step_notes.push(target);
            } else {
              ItemObj.notes.workorder_workflow_step_notes[0].notes =
                trimmedDescription;
            }

            note_id = res?.data?.id;

            // ItemObj.notes.workorder_workflow_step_notes[0].id = note_id;
            setisvalid(false);
            handleAddedNote(res.data, ItemObj);
            setDiscription('');
            handleAddNoteModal();
          } else {
            setisvalid(true);
            seterrTxt(res.reason);
          }
        } catch (err) {}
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
                'SELECT * FROM note where workorder_workflow_id=? and workorder_step_id=?',
                [ItemObj.work_order_workflow_id, ItemObj.workorder_step_id],
                (txnotes, results) => {
                  if (results.rows.length === 0) {
                    txnotes.executeSql(
                      'INSERT INTO note(local_id,note_id,wrk_ord_nbr, owner,technician_id, content, title,workorder_workflow_id,workorder_step_id,workflow_id,workflow_step_id,date_created) VALUES (?,?,?,?,?, ?, ?, ?, ?,?,?,?)',
                      [
                        server_note_response200?.id,
                        server_note_response200?.id,
                        server_note_response200?.wrk_ord_nbr,
                        server_note_response200?.owner,
                        server_note_response200?.technician_id,
                        server_note_response200?.content,
                        server_note_response200?.title,
                        server_note_response200?.workorder_workflow_id,
                        server_note_response200?.workorder_step_id,
                        ItemObj.workflow_id,
                        ItemObj.workflow_step_id,
                        server_note_response200?.date_created,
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
                              server_note_response200;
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
                      'SELECT * FROM note WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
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
                      ItemObj.notes.workorder_workflow_step_notes[0] = Input2;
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
        supportedOrientations={['portrait', 'landscape']}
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
                    txtStyle={WorkFlowModalStyles.headertextaddnote(fontSize)}
                    text={noteState ? Strings.EDITNOTE : Strings.NEWNOTE}
                  />
                  <TouchableOpacity onPress={handleAddNoteModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote(iconSize)}
                    />
                  </TouchableOpacity>
                </View>
                {
                  isvalid === true && (
                    <View style={LoginStyles.errorTextView}>
                      <CustomText
                        txtStyle={LoginStyles.errorText(fontSize)}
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
                      textStyle={WorkFlowModalStyles.addnotebuttonText2(
                        fontSize,
                      )}
                      onClick={() => WorkFlowaddNoteFun(Item)}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonaddnote}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.addnotebuttonText(
                        fontSize,
                      )}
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
