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

const AddNoteModal = ({
  handleAddNoteModal,
  handleNoteCloseModal,
  route,
  Item,
  handleAddedNote,
  noteState,
}) => {
  const {sono} = route.params;
  console.log(Item, 'item');
  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;
  const [discription, setDiscription] = React.useState(
    Item?.notes?.workorder_workflow_step_notes[0]?.notes
      ? Item?.notes?.workorder_workflow_step_notes[0]?.notes
      : '',
  );
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');

  const WorkFlowaddNoteFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const Input = {
      content: discription,
      title: user,
      technician: user,
    };
    if (discription.length === 0) {
      console.log('error 1', Input);
      setisvalid(true);
    } else {
      console.log('error 2');
      try {
        const res = await addWorkFlowNotesAsync(
          sono,
          workordworkFlowId,
          workordStepId,
          user,
          Input,
        );
        if (res?.success) {
          handleAddNoteModal();
          // setDiscription('');
          setisvalid(false);
          handleAddedNote(res.data);
        } else {
          setisvalid(true);
          seterrTxt(res.reason);
        }
      } catch (err) {}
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
                      onClick={WorkFlowaddNoteFun}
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
