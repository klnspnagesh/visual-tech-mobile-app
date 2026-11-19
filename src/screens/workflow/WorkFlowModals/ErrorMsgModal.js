import React from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  ScrollView,
} from 'react-native';
import {ErrorMsgModalStyles} from './ErrorMsgModalStyles';
import {theme} from '../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  ModalPositions,
  alignProps,
} from '../../../utils/Values';
// import CustomText from '../../../components/atoms/CustomText';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import { WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {HandleModeChange} from '../../../utils/OrientationChange';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

const ErrorMsgModal = ({...props}) => {
  let list = props?.message;
  const {fontSize} = useFontSize();
  const iconSizeValue = 24;

  const orientation = HandleModeChange();
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={props.props3}>
        <View style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <View style={styles.statusupdatemodalView(orientation)}>
              <View style={styles.statusupdatemodalView(orientation)}>
                <ModalHeader
                  title={`Error - Work Order# ${props?.woId}`}
                  onClose={props.props}
                  closeTestID={workflow_modal_test_ids.workflow_error_msg_close}
                  closeIcon={
                    <CloseIcon width={iconSizeValue} height={iconSizeValue} />
                  }
                  radius={3}
                />
                <ScrollView style={styles.errScrollView}>
                  <View>
                    {list?.map((error, index) => (
                      <View key={index}>
                        <View style={[ErrorMsgModalStyles.prtText]}>
                          <Text style={{letterSpacing: 0.3, color: Colors.red}}>
                            **
                          </Text>
                          <Text
                            style={[
                              ErrorMsgModalStyles.custdescTxtStyle(fontSize),
                              {color: Colors.red}
                            ]}>
                            {error}
                          </Text>
                        </View>
                      </View>
                    ))}
                    <View style={{marginBottom: 10}}></View>
                  </View>
                </ScrollView>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

export default ErrorMsgModal;
const styles = StyleSheet.create({
  handleModalstyle: {
    backgroundColor: '#d2d6d3',
    borderRadius: 250,
    marginBottom: 2,
    marginRight: 3,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  settingstxtView: {
    padding: 7,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  statusupdatemodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    minHeight: 'auto',
    maxHeight: (WINDOWHEIGHT * 40) / 100,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 3,
  }),
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
  },
  text: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 37,
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
  },
  headerTextView: {flex: 1, justifyContent: JustifyContentProps.SPACEBETWEEN, marginBottom: 2},
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  errScrollView: {
   minHeight:40,
   marginTop: 6,
  },
  errMsg: fontSize => ({
    paddingHorizontal: 5,
    color: '#260105',
    // color: Colors.modalHeaderText,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    marginLeft: 5,
  })
});
