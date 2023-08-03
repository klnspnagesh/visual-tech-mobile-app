import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Image,
  Alert,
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
  navigation,
  workorder_workflow_step_notes,
  onUpdateWorkflowSteps,
  handleAddedNote,
}) => {
  console.log(workorder_workflow_step_notes, 'nnnnn');
  const {sono} = route.params;
  // console.log(Item, 'full');
  // console.log(Item.work_order_workflow_id, 'workflowid');
  // console.log(Item.workorder_step_id, 'workordstepid');

  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;
  const [title, setTitle] = React.useState('');
  const [discription, setDiscription] = React.useState('');
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');

  const WorkFlowaddNoteFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    console.log(user, 'user');
    const Input = {
      content: discription,
      title: title,
      technician: user,
    };
    if (title.length === 0 || discription.length === 0) {
      setisvalid(true);
    } else {
      try {
        const res = await addWorkFlowNotesAsync(
          sono,
          workordworkFlowId,
          workordStepId,
          user,
          Input,
        );
        if (res?.success) {
          console.log(res, 'line64');
          handleAddNoteModal();
          setDiscription('');
          setTitle('');
          setisvalid(false);
          Alert.alert('Note Added Successfully');
          handleAddedNote(res.data);
        } else {
          setisvalid(true);
          seterrTxt(res.reason);
        }
      } catch (err) {
        // Handle error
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
              <View style={WorkFlowModalStyles.addnotemodalView}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertextaddnote}
                    text={Strings.NEWNOTE}
                  />
                  <TouchableOpacity onPress={handleAddNoteModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote}
                    />
                  </TouchableOpacity>
                </View>
                <View>
                  {isvalid === true &&
                  (title.length === 0 || discription.length === 0) ? (
                    <View style={LoginStyles.errorTextView}>
                      <CustomText
                        txtStyle={LoginStyles.errorText}
                        text={'Fields Should Not Be Empty'}
                      />
                    </View>
                  ) : (
                    <View style={LoginStyles.errorTextView}>
                      <CustomText
                        txtStyle={LoginStyles.errorText}
                        text={errTxt}
                      />
                    </View>
                  )}
                </View>
                <View style={WorkFlowModalStyles.customTxtInptView}>
                  <CustomTextInput
                    style={WorkFlowModalStyles.customtxtnpttitleTxt}
                    multiline
                    placeholder="Enter Title"
                    value={title}
                    onChangeText={text => {
                      setTitle(text);
                      setisvalid(false);
                    }}
                  />

                  <CustomTextInput
                    style={WorkFlowModalStyles.customtxtnptdescTxt}
                    multiline
                    placeholder="Enter Description"
                    value={discription}
                    onChangeText={text => {
                      setDiscription(text);
                      setisvalid(false);
                    }}
                  />

                  <View style={WorkFlowModalStyles.addnotebuttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.addnotecustomButton2}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.addnotebuttonText2}
                      onClick={handleAddNoteModal}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonaddnote}
                      text={Strings.SAVE}
                      textStyle={WorkFlowModalStyles.addnotebuttonText}
                      onClick={WorkFlowaddNoteFun}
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
