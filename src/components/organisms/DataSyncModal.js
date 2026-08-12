import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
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
  increaseFontSize,
  FontsValues,
  increaseIconSize,
  IconSizes,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../atoms/CustomIcon';
import {useFontSize} from '../FontSizeContext';
import {settings_modal_test_ids} from '../../utils/AutomationTestId';

const CloseImg = require('../../assets/Images/CloseOverlay.png');

const DataSyncModal = ({ModalVisible, handleModal}) => {
  const {fontSize, iconSize} = useFontSize();
  let orientation = HandleModeChange();
  return (
    <View>
      <Modal
        animationType={Strings.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
        <Pressable
          testID={settings_modal_test_ids.data_sync_modal_backdrop}
          accessible={true}
          accessibilityLabel={settings_modal_test_ids.data_sync_modal_backdrop}
          onPress={ModalVisible}
          style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback
              style={styles.settingsmodalView(orientation)}>
              <View style={styles.settingsmodalView(orientation)}>
                <View style={styles.settingstxtView}>
                  <CustomText
                    txtStyle={styles.headertext(fontSize)}
                    text={`Data Sync Error`}
                  />
                  <Pressable
                    testID={settings_modal_test_ids.data_sync_modal_close}
                    accessible={true}
                    accessibilityLabel={settings_modal_test_ids.data_sync_modal_close}
                    onPress={ModalVisible}>
                    <CustomIcon
                      imageUrl={CloseImg}
                      imageStyle={styles.closeImgStyle(iconSize)}
                    />
                  </Pressable>
                </View>
                <View>
                  <Text style={styles.profileInfo(fontSize)}>
                    {Strings.DATASYNCERROR}
                  </Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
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
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    // height: orientation === Varaitions.LANDSCAPE ? '50%' : '20%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '88%',
    paddingHorizontal: 10,
    padding: 10,
    borderRadius: 10,
    overflow: 'hidden',
  }),

  centeredView: {
    height: '100%',
    width: '100%',
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    
  },
  profileInfo: fontSize => ({
    marginTop: 5,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: '#585A5B',
  }),
  closeImgStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginLeft: 5,
  }),
});
