import React from 'react';
import {View, Modal, TouchableOpacity, Image, ScrollView} from 'react-native';
import {ModalPositions, YEARMONTHDATE} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import moment from 'moment';
import styles from './NoteDeleteModalStyles';
const CloseImg = '../../../assets/Images/close.png';

const NotesHistoryModal = ({
  handleNotesHistoryModal,
  handleModal,
  params,
  dateCreated,
}) => {
  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent={true}
      propagateSwipe={true}
      visible={handleModal}>
      <View
        onPress={() => {
          handleNotesHistoryModal(!handleModal);
        }}
        style={styles.modalfirst}>
        <View style={styles.centeredView}>
          <View style={styles.pswdmodalView}>
            <ScrollView contentContainerStyle={styles.scrollViewContent}>
              <View style={styles.modalContent}>
                <View style={styles.close}>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={Strings.NOTEHISTORY}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      handleNotesHistoryModal(!handleModal);
                    }}>
                    <Image source={require(CloseImg)} style={styles.img} />
                  </TouchableOpacity>
                </View>
                <View style={styles.bothViews}>
                  <View>
                    <CustomText
                      txtStyle={styles.headertext}
                      text={params?.title}
                    />
                  </View>
                  <View style={styles.dateandtext}>
                    <CustomText
                      txtStyle={styles.headertext3}
                      text={Strings.CREATED}
                    />
                    <CustomText
                      txtStyle={styles.headertext2}
                      text={moment(dateCreated).format(
                        YEARMONTHDATE.MMDYYYYATHMM,
                      )}
                    />
                  </View>
                </View>
                <ScrollView style={styles.contentScrollView}>
                  <CustomText
                    txtStyle={styles.contentheadertext}
                    text={params?.content}
                  />
                </ScrollView>
              </View>
            </ScrollView>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default NotesHistoryModal;
