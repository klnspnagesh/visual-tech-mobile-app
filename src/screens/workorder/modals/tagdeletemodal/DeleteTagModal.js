import React from 'react';
import {View, Text, Modal, ScrollView, StyleSheet} from 'react-native';
import CustomButton from '../../../../components/atoms/CustomButton';
import Strings from '../../../../utils/Strings';
import {WorkFlowModalStyles} from '../../../workflow/WorkFlowModals/WorkFlowModalStyles';
import {
  deleteTagAsync,
  deleteTagOffline,
} from '../../../../services/WorkOrderService';
import Colors from '../../../../utils/Colors';
import {
  alignProps,
  FontsFamily,
  FontsValues,
  increaseFontSize,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
} from '../../../../utils/Values';
import {useFontSize} from '../../../../components/FontSizeContext';
import db from '../../../../sqlDatabase/SqliteMainDb';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {generateUuidGlobal} from '../../../../services/Uuid';
import {HandleModeChange} from '../../../../utils/OrientationChange';

const DeleteTagModal = ({
  handleDeleteTagModal,
  handleDeleteTagCloseModal,
  tagname,
  tagupdate,
  onHandleTagDeletePush,
  action,
}) => {
  const {fontSize} = useFontSize();
  const isConnected = useIsConnected();

  const orientation = HandleModeChange();
  const DeleteTag = async () => {
    const tagId = tagname?.id ? tagname?.id : tagname?.tag_id;
    const uuidNo = await generateUuidGlobal();
    const res = await deleteTagAsync(tagId, isConnected, tagname, uuidNo);
    await deleteTagOffline(tagId);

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
          (_tx, results) => {
            if (results.rowsAffected > 0) {
              resolve({success: true});
            } else {
              resolve({success: false, message: 'Tag not found'});
            }
          },
          (_tx, error) => {
            reject({success: false, error: error.message});
          },
        );
      });
    });
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteTagCloseModal}>
        <View style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                {/* <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    paddingHorizontal: 10,
                  }}>
                  <View>
                    <Text style={styles.buttonText3(fontSize)}>Tag Delete</Text>
                  </View>

                  <View>
                    <Text style={styles.buttonText3(fontSize)}> x</Text>
                  </View>
                </View> */}
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEDESC}
                  </Text>
                  <View style={{minHeight: 50, maxHeight: 150}}>
                    <ScrollView nestedScrollEnabled={true}>
                      <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                        {tagname.name}
                        <Text style={{color: Colors.black}}> ?</Text>
                      </Text>
                    </ScrollView>
                  </View>
                </View>
                <View>
                  <View style={WorkFlowModalStyles.buttons}>
                    <CustomButton
                      btnStyle={styles.cancelButton}
                      text={Strings.CANCEL}
                      onClick={handleDeleteTagModal}
                      textStyle={styles.buttonText2(fontSize)}
                      imageUrl={require('../../../../assets/Images/AddMain.png')}
                      imageStyle={{
                        transform: [{rotate: '45deg'}],
                        height: 18,
                        width: 18,
                        marginTop: 1,
                        marginLeft: 1,
                      }}
                    />

                    {/* {isTagSaving ? (
                      <View style={styles.saveButton}>
                        <ActivityIndicator
                          size={'small'}
                          color={Colors.black}
                        />
                      </View>
                    ) : ( */}
                    <CustomButton
                      btnStyle={styles.saveButton}
                      text={Strings.DELETE}
                      onClick={DeleteTag}
                      textStyle={styles.buttonText(fontSize)}
                      imageUrl={require('../../../../assets/Images/trash.png')}
                      imageStyle={{
                        height: 18,
                        width: 18,
                        marginLeft: 1,
                        marginLeft: 3,
                      }}
                    />
                    {/* )} */}
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default DeleteTagModal;
const styles = StyleSheet.create({
  saveButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  cancelButton: {
    width: '48%',
    backgroundColor: Colors.white,
    height: 38,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    flexDirection: 'row',
    borderBottomWidth: 3,
    // elevation: 5,
  },
  buttonText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText2: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
  buttonText3: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black3,
    letterSpacing: LettersSpacing.EMWIDER,
    // textTransform: alignProps.UPPERCASE,
  }),
});
