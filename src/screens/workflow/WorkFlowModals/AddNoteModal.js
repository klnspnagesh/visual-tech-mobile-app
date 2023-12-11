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
import moment from 'moment';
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

  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;
  const [discription, setDiscription] = React.useState(
    Item?.notes[0]?.content ? Item?.notes[0]?.content : '',
  );
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [internetConnection, setinternetConnection] = React.useState(false);

  NetInfo.fetch().then(state => {
    // setConnectionStatus(state.type);
    setinternetConnection(state.isConnected);
  });

  const WorkFlowaddNoteFun = async Item => {

    let note_id = 0;
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const Input = {
      content: discription,
      title: user,
      technician: user,
    };
    if (discription.length === 0) {
  
      setisvalid(true);
    } else {

      if (internetConnection) {
        try {
          const res = await addWorkFlowNotesAsync(
            sono,
            workordworkFlowId,
            workordStepId,
            user,
            Input,
          );
          if (res?.success) {
            Item.notes = [];
            Item.notes.push(Input);
            handleAddNoteModal();
            // setDiscription('');
            note_id = res?.data?.id;
            setisvalid(false);
            handleAddedNote(res.data);
          } else {
            setisvalid(true);
            seterrTxt(res.reason);
          }
        } catch (err) {}
      }

      const notesFinalArray = await getnotesDetails(
        sono,
        Item.work_order_workflow_id,
        Item.workorder_step_id,
      );

      if (notesFinalArray.length === 0) {
        return new Promise((resolve, reject) => {
          try {
            db.transaction(tx => {
              tx.executeSql(
                'SELECT * FROM notes where workorder_workflow_id=? and workorder_step_id=?',
                [Item.work_order_workflow_id, Item.workorder_step_id],
                (tx, results) => {
                  if (results.rows.length === 0) {
                    tx.executeSql(
                      'INSERT INTO notes(wrk_ord_nbr, owner, content, title,workorder_workflow_id,workorder_step_id,workflow_id,step_id) VALUES (?, ?, ?, ?, ?,?,?,?)',
                      [
                        sono,
                        user,
                        discription,
                        '',
                        Item.work_order_workflow_id,
                        Item.workorder_step_id,
                        Item.workflow_id,
                        Item.workflow_step_id,
                      ],
                      async (tx, results) => {

                        if (results.rowsAffected > 0) {
                          tx.executeSql(
                            'INSERT INTO Transactions(table_name, transaction_type, index_id, server_sync, server_id) VALUES(?,?,?,?,?)',
                            ['notes', 'add', results.insertId, 1, note_id],
                            (tx, res) => {
       
                            },
                          );

                          const notesFinalArray = await getnotesDetails(
                            sono,
                            Item.work_order_workflow_id,
                            Item.workorder_step_id,
                          );

   
                          handleAddNoteModal();
                          // setDiscription('');
                          setisvalid(false);
                          handleAddedNote(notesFinalArray[0], Item);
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
                  discription,
                  sono,
                  Item.work_order_workflow_id,
                  Item.workorder_step_id,
                ],
                async (tx, results) => {
       
                  if (results.rowsAffected > 0) {
                    tx.executeSql(
                      'SELECT * FROM notes WHERE wrk_ord_nbr = ? AND workorder_workflow_id = ? AND workorder_step_id = ?',
                      [
                        sono,
                        Item.work_order_workflow_id,
                        Item.workorder_step_id,
                      ],
                      (tx, results) => {
         
                        let temp = [];
                        for (let i = 0; i < results.rows.length; ++i) {
                          let note_id = results.rows.item(i).id;
                          tx.executeSql(
                            'UPDATE transactions SET transaction_type = ? WHERE index_id = ? AND table_name = ?',
                            ['edit', note_id, 'notes'],
                            async (tx, resultsss) => {
        
                              tx.executeSql(
                                'Select * from transactions where index_id = ? AND table_name = ?',
                                [note_id, 'notes'],
                                (tx, res) => {
              
                                  let temp = [];
                                  for (let i = 0; i < res.rows.length; ++i) {
                    
                                  }
                                },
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
                    const notesFinalArray = await getnotesDetails(
                      sono,
                      Item.work_order_workflow_id,
                      Item.workorder_step_id,
                    );



                    handleAddNoteModal();
                    // setDiscription('');
                    setisvalid(false);
                    handleAddedNote(notesFinalArray[0], Item);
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
                          discription.length === 0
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
                      onClick={handleAddNoteModal}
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
