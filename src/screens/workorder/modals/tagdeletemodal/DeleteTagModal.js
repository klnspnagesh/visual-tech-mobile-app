import React from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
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
  increaseIconSize,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
} from '../../../../utils/Values';
import {useFontSize} from '../../../../components/FontSizeContext';
import db from '../../../../sqlDatabase/SqliteMainDb';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {generateUuidGlobal} from '../../../../services/Uuid';
import {HandleModeChange} from '../../../../utils/OrientationChange';
import {Varaitions, WINDOWHEIGHT} from '../../../../utils/constants';

import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';
import DeleteIcon from '../../../../assets/Images/Delete.svg';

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
  const iconSizeValue = increaseIconSize(22, iconSize);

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
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleDeleteTagCloseModal}>
        <View style={WorkFlowModalStyles.modalfirst}>
          <View style={WorkFlowModalStyles.centeredView}>
            <View style={WorkFlowModalStyles.pswdmodalView(orientation)}>
              <View style={WorkFlowModalStyles.DelTAGmodalView}>
                <View style={WorkFlowModalStyles.completeWoView}>
                  <Text style={WorkFlowModalStyles.deletetagTxt(fontSize)}>
                    {Strings.DELETEDESC1}
                  </Text>
                  <View>
                    <ScrollView
                      nestedScrollEnabled={true}
                      style={{
                        maxHeight:
                          orientation === Varaitions.LANDSCAPE ? '80%' : WINDOWHEIGHT*80/100,
                      }}>
                      <Text style={WorkFlowModalStyles.deletetagname(fontSize)}>
                        {tagname?.name ? tagname?.name : tagname?.tag_data}
                        <Text style={{color: Colors.black}}> ?</Text>
                      </Text>
                    </ScrollView>

                    <View style={WorkFlowModalStyles.buttons}>
                      <TouchableOpacity
                        style={styles.cancelButton}
                        onPress={handleDeleteTagModal}
                        activeOpacity={0.7}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}>
                          <Text style={styles.buttonText2(fontSize)}>
                            {Strings.CANCEL}
                          </Text>
                          <CloseMainIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={styles.saveButton}
                        onPress={DeleteTag}
                        activeOpacity={0.7}>
                        <View
                          style={{
                            flexDirection: 'row',
                            alignItems: 'center',
                          }}>
                          <Text style={styles.buttonText(fontSize)}>
                            {Strings.DELETE}
                          </Text>
                          <DeleteIcon
                            width={iconSizeValue}
                            height={iconSizeValue}
                          />
                        </View>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
                <View></View>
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
