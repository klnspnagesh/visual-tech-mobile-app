import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Image,
  ScrollView,
  Text,
  StyleSheet,
} from 'react-native';
import {
  FontsFamily,
  FontsValues,
  ModalPositions,
  YEARMONTHDATE,
  increaseFontSize,
} from '../../../utils/Values';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import moment from 'moment';
import styles from './NoteDeleteModalStyles';
import {useFontSize} from '../../../components/FontSizeContext';
const CloseImg = '../../../assets/Images/close.png';

const NotesHistoryModal = ({
  handleNotesHistoryModal,
  handleModal,
  params,
  dateCreated,
}) => {
  const {fontSize, iconSize} = useFontSize();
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
                    txtStyle={styles.headertext(fontSize)}
                    text={Strings.NOTEHISTORY}
                  />
                  <TouchableOpacity
                    onPress={() => {
                      handleNotesHistoryModal(!handleModal);
                    }}>
                    <Image
                      source={require(CloseImg)}
                      style={styles.img(iconSize)}
                    />
                  </TouchableOpacity>
                </View>
                <View style={{alignItems: 'flex-end'}}>
                  <View style={styles.dateandtext}>
                    {/* <CustomText
                      txtStyle={{
                        fontsize: increaseFontSize(
                          FontsValues.SEMISMALL,
                          fontSize,
                        ),
                        fontfamily: FontsFamily.SOFIAPRO,
                      }}
                      text={moment(params?.created_date).format(
                        YEARMONTHDATE.MMDDYYYY,
                      )}
                    /> */}
                  </View>
                </View>
                {/* <View style={styles.bothViews}>
                  <View style={styles.dateandtext}>
                    <CustomText
                      txtStyle={styles.headertext3}
                      text={Strings.CREATED}
                    />
                    <CustomText
                      txtStyle={styles.headertext2}
                      text={moment(params?.created_date).format(
                        YEARMONTHDATE.MMDYYYYATHMM,
                      )}
                    />
                  </View>
                </View> */}
                <View>
                  <CustomText
                    txtStyle={styles.headertextnotes(fontSize)}
                    text={params?.notes}
                  />
                </View>
                <ScrollView style={styles.contentScrollView}>
                  <CustomText
                    txtStyle={styles.contentheadertext(fontSize)}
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
