import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import DynamicButton from '../DynamicButton';
import {Varaitions} from '../../utils/constants';
import {theme} from '../../theme';
import {
  JustifyContentProps,
  alignProps,
  FlexProps,
  scaleIconBox,
} from '../../utils/Values';
import Colors from '../../utils/Colors';
// import CustomText from '../atoms/CustomText';
import Strings from '../../utils/Strings';
import {HandleModeChange} from '../../utils/OrientationChange';
import CustomIcon from '../atoms/CustomIcon';
import {useFontSize} from '../FontSizeContext';
import {settings_modal_test_ids} from '../../utils/AutomationTestId';
import LogsIcon from '../../assets/Images/logs.svg';
import ModalHeader from '../molecules/ModalHeader';

const CloseImg = require('../../assets/Images/CloseOverlay.png');

const DataSyncModal = ({ModalVisible, handleModal}) => {
  const {fontSize, iconSize} = useFontSize();
  let orientation = HandleModeChange();
  const navigation = useNavigation();

  const handleViewTransactionLogs = () => {
    ModalVisible();
    navigation.navigate(Strings.DBTRANSACTION);
  };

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
                <ModalHeader
                  title="Data Sync"
                  onClose={ModalVisible}
                  closeTestID={settings_modal_test_ids.data_sync_modal_close}
                  closeIcon={
                    <CustomIcon
                      imageUrl={CloseImg}
                      imageStyle={styles.closeImgStyle(iconSize)}
                    />
                  }
                  inset={10}
                  radius={10}
                />
                {/* <View style={styles.settingstxtView}> */}
                {/*   <CustomText */}
                {/*     txtStyle={styles.headertext(fontSize)} */}
                {/*     text={`Data Sync`} */}
                {/*   /> */}
                {/*   <Pressable */}
                {/*     testID={settings_modal_test_ids.data_sync_modal_close} */}
                {/*     accessible={true} */}
                {/*     accessibilityLabel={settings_modal_test_ids.data_sync_modal_close} */}
                {/*     onPress={ModalVisible}> */}
                {/*     <CustomIcon */}
                {/*       imageUrl={CloseImg} */}
                {/*       imageStyle={styles.closeImgStyle(iconSize)} */}
                {/*     /> */}
                {/*   </Pressable> */}
                {/* </View> */}
                {/* Scrolls once a large text size makes the message taller
                    than the screen (landscape especially). */}
                <ScrollView bounces={false} alwaysBounceVertical={false}>
                <View>
                  <Text style={styles.profileInfo(fontSize)}>
                    {Strings.DATASYNCERROR}
                  </Text>
                </View>
                <DynamicButton
                  testID={settings_modal_test_ids.data_sync_modal_view_transaction_logs}
                  title={'View Transaction Logs'}
                  onPress={handleViewTransactionLogs}
                  style={styles.viewLogsBtn}
                  titleStyle={styles.viewLogsBtnText(fontSize)}
                  Icon={LogsIcon}
                  btnSizeValue={20}
                />
                </ScrollView>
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
    fontSize: theme.fontSize.px17,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
  }),
  settingstxtView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the settingsmodalView padding so the red bar runs edge to edge.
    marginTop: -10,
    marginHorizontal: -10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 10,
    borderTopRightRadius: 10,
  },
  settingsmodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    // height: orientation === Varaitions.LANDSCAPE ? '50%' : '20%',
    width: orientation === Varaitions.LANDSCAPE ? '60%' : '88%',
    maxHeight: '90%',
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
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    color: '#585A5B',
  }),
  closeImgStyle: iconSize => ({
    height: scaleIconBox(theme.iconSize.sm),
    width: scaleIconBox(theme.iconSize.sm),
    marginLeft: 5,
  }),
  viewLogsBtn: {
    marginTop: 15,
    alignSelf: alignProps.ITEMSCENTER,
    width: 'auto',
    paddingHorizontal: 20,
  },
  viewLogsBtnText: fontSize => ({
    fontSize: theme.fontSize.sm,
  }),
});
