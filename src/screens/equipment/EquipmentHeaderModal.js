import {
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import React from 'react';
import {
  FlexProps,
  FontWeight,
  FontsFamily,
  IconSizes,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../utils/Values';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';

const EquipmentHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
}) => {
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleWorkflowHeaderCloseModal}>
        <TouchableOpacity
          onPress={handleWorkFlowHeaderModal}
          style={styles.wfHeadermodalfirst}>
          <View style={styles.wfHeadercenteredView}>
            <TouchableWithoutFeedback style={styles.wfHeadermodalView}>
              <View style={styles.wfHeadermodalView}>
                <TouchableOpacity>
                  <View style={styles.headerModal}>
                    <Icon
                      name={'share-social'}
                      size={IconSizes.SEMISMALL}
                      style={styles.woheadericon}
                    />
                    <Text style={styles.sharetxt}>Share</Text>
                  </View>
                </TouchableOpacity>
                <View>
                  <TouchableOpacity>
                    <View style={styles.headerModal}>
                      <Image
                        source={require('../../assets/Images/Filter_main.png')}
                        style={styles.woheaderupdateicon}
                      />
                      <Text style={styles.sharetxt}>Filter</Text>
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default EquipmentHeaderModal;

const styles = StyleSheet.create({
  wfHeadermodalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.FLEXEND,
    alignItems: alignProps.FLEXEND,
    backgroundColor: Colors.modalbgColor,
  },
  wfHeadercenteredView: {
    flex: 1,
    marginTop: 34,
    marginRight: 10,
  },
  wfHeadermodalView: {
    backgroundColor: Colors.white,
    height: 70,
    width: 100,
    borderRadius: 10,
    marginTop: '2.5%',
    paddingHorizontal: 8,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  headerModal: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
  },
  sharetxt: {
    // marginTop: 10,
    fontSize: 14,
    marginLeft: 6,
    fontFamily: FontsFamily.SOFIAPRO,
    fontWeight: FontWeight.BOLD,
    letterSpacing: 0.5,
  },
  woheadericon: {marginTop: 0, marginLeft: 0},
  woheaderupdateicon: {marginTop: 0, marginLeft: 0},
});
