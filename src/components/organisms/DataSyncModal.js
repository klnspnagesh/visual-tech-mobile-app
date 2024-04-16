import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import {Varaitions} from '../../utils/constants';
import {
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  FlexProps,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../atoms/CustomIcon';

const CloseImg = require('../../assets/Images/CloseOverlay.png');

const DataSyncModal = ({ModalVisible, handleModal, navigation}) => {
  let orientation = HandleModeChange();
  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <TouchableOpacity onPress={ModalVisible} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}>
              <View style={styles.settingsmodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext}
                    text={`Data Sync Error`}
                  />
                  <TouchableOpacity onPress={ModalVisible}>
                    <CustomIcon
                      imageUrl={CloseImg}
                      imageStyle={styles.closeImgStyle}
                    />
                  </TouchableOpacity>
                </View>
                <View>
                  <Text style={styles.profileInfo}>
                    {Strings.DATASYNCERROR}
                  </Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default DataSyncModal;
const styles = StyleSheet.create({
  modalfirst: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: 17,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: orientation === Varaitions.LANDSCAPE ? '50%' : '20%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '88%',
    paddingHorizontal: 10,
    padding: '3%',
    borderRadius: 10,
    overflow: 'hidden',
  }),

  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  profileInfo: {
    marginTop: 5,
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: '#585A5B',
  },
  closeImgStyle: {height: 20, width: 20, marginLeft: 5},
});
