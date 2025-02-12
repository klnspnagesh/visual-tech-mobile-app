import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {deleteTagAsync, deleteTagOffline} from '../../../../services/WorkOrderService';
import Colors from '../../../../utils/Colors';
import {ModalPositions} from '../../../../utils/Values';
// import {deleteTagByIdLocal} from '../../../../sqlDatabase/LocalDbComponents/MemoryBoardRepository';
import {useFontSize} from '../../../../components/FontSizeContext';
import db from '../../../../sqlDatabase/SqliteMainDb';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import { generateUuidGlobal } from '../../../../services/Uuid';

const DeleteTagModal = ({
  handleDeleteTagModal,
  handleDeleteTagCloseModal,
  tagname,
  tagupdate,
  onHandleTagDeletePush,
  action,
}) => {
  const {fontSize, iconSize} = useFontSize();
  const isConnected = useIsConnected();
  // const DeleteTag = async () => {
  //   const tagId = tagname?.id ? tagname?.id : tagname?.tag_id;
  //   const res = await deleteTagAsync(tagId);
  //   if (res.success === true) {
  //     // await onHandleTagDeletePush(tagId);
  //     await tagupdate(tagname);
  //     await deleteTagByIdLocal(tagId);
  //     await handleDeleteTagModal();
  //   } else {
  //     handleDeleteTagModal();
  //     tagupdate(tagname);
  //     deleteTagByIdLocal(tagId);
  //   }
  // };
  const DeleteTag = async () => {
    const tagId = tagname?.id ? tagname?.id : tagname?.tag_id;
    const uuidNo = await generateUuidGlobal();
    const res = await deleteTagAsync(tagId, isConnected, tagname ,uuidNo);
    const res1 = await deleteTagOffline(tagId);


    if (res.success && action === 'workflow') {
      await handleDeleteTagModal();
      await onHandleTagDeletePush(tagId);
      await tagupdate(tagname);
      await deleteTagByIdLocal(tagId);
    } else {
      handleDeleteTagModal();
      tagupdate(tagname);
      deleteTagByIdLocal(tagId);
    }
  };

  const deleteTagByIdLocal = tagId => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          'DELETE FROM tag WHERE tag_id = ?',
          [tagId],
          (tx, results) => {
            if (results.rowsAffected > 0) {
              resolve({success: true});
            } else {
              resolve({success: false, message: 'Tag not found'});
            }
          },
          (tx, error) => {
            reject({success: false, error: error.message});
          },
        );
      });
    });
  };
  //  const {fontSize, iconSize} = useFontSize();
  // const DeleteTag = async () => {
  //   const tagId = tagname?.id ? tagname?.id : tagname?.tag_id;
  //   const res = await deleteTagAsync(tagId);
  //   if (res.success && action === 'workflow') {
  //     await handleDeleteTagModal();
  //     await onHandleTagDeletePush(tagId);
  //     await tagupdate(tagname);
  //     await deleteTagByIdLocal(tagId);
  //   } else {
  //     handleDeleteTagModal();
  //     tagupdate(tagname);
  //     deleteTagByIdLocal(tagId);
  //   }
  // };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteTagCloseModal}>
        <TouchableOpacity
          onPress={handleDeleteTagModal}
          style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <TouchableWithoutFeedback style={WorkFlowModalStyles.pswdmodalView}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEDESC}
                  </Text>
                  <View>
                    <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                      {tagname.name}
                      <Text style={{color: Colors.black}}> ?</Text>
                    </Text>
                  </View>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton2}
                      text={Strings.DELETION}
                      textStyle={WorkFlowModalStyles.buttonText2(fontSize)}
                      onClick={DeleteTag}
                      imageUrl={require('../../../../assets/Images/trash.png')}
                      imageStyle={{
                        height: 20,
                        width: 20,
                      }}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButton}
                      text={Strings.CANCEL}
                      textStyle={WorkFlowModalStyles.buttonText(fontSize)}
                      onClick={handleDeleteTagModal}
                      imageUrl={require('../../../../assets/Images/AddMain.png')}
                      imageStyle={{
                        transform: [{rotate: '45deg'}],
                        height: 20,
                        width: 20,
                      }}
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

export default DeleteTagModal;
