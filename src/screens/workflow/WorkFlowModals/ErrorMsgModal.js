import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  ScrollView,
} from 'react-native';
import {ErrorMsgModalStyles} from './ErrorMsgModalStyles';
import {
  FlexProps,
  FontsFamily,
  IconNames,
  IconSizes,
  JustifyContentProps,
  LettersSpacing,
  ModalPositions,
  alignProps,
  increaseIconSize,
} from '../../../utils/Values';
import CustomText from '../../../components/atoms/CustomText';
import Colors from '../../../utils/Colors';
import {useFontSize} from '../../../components/FontSizeContext';
import Icon from 'react-native-vector-icons/Ionicons';
import {Varaitions, WINDOWHEIGHT, WINDOWWIDTH} from '../../../utils/constants';
import {HandleModeChange} from '../../../utils/OrientationChange';

const ErrorMsgModal = ({...props}) => {
  let list = props?.message;
  const {fontSize, iconSize} = useFontSize();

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
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View style={styles.headerTextView}>
                      <CustomText
                        txtStyle={[
                          ErrorMsgModalStyles.ImageGallerytxt(fontSize),
                          {color: Colors.white}
                        ]}
                        text={`Error - Work Order#${props?.woId}`}
                      />
                    </View>
                    <View style={styles.handleModalstyle}>
                      <TouchableOpacity
                        style={{}}
                        onPress={props.props}
                        hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={increaseIconSize(
                            IconSizes.LITTLESMALL,
                            iconSize,
                          )}
                          style={styles.closeIcon}
                          color={Colors.shadow}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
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
  statusView: {
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    marginRight: 60,
  },
  iconStyle: {paddingRight: 5, marginLeft: 10},
  closeIcon: {borderRadius: 5},
  rowStyle: {flexDirection: FlexProps.DIRECTIONROW},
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
  headertext: {
    fontSize: 17,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 18,
    alignSelf: JustifyContentProps.CONTENTCENTER,
  },
  cancelView: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 90,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderWidth: 1,
    borderColor: 'black',
  },

  settingstxtView: {
    padding: 7,
    backgroundColor: Colors.blue7
  },
  cancelTxt: {fontWeight: 'bold', fontSize: 14},
  statusupdatemodalView: orientation => ({
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    minHeight: 'auto',
    maxHeight: (WINDOWHEIGHT * 40) / 100,
    // height:
    //   orientation === Varaitions.LANDSCAPE
    //     ? (WINDOWHEIGHT * 40) / 100
    //     : (WINDOWHEIGHT * 60) / 100,
    width: (WINDOWWIDTH * 90) / 100,
    borderRadius: 3,
  }),
  closebtn: {
    borderRadius: 5,
    marginLeft: 8,
    marginTop: 2,
  },

  changeStatusText: {fontWeight: 'bold', fontSize: 14},
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
  },
  bottomLine: {
    borderBottomWidth: 3,
    marginLeft: 3,
    marginBottom: 3,
    width: 260,
    marginTop: 4,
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
  filterIcon: {
    marginTop: 3,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  changeStautsTopView: {marginTop: 10},
  changeStatusmidView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
  },
  changestatussubview: {
    backgroundColor: Colors.bgColor,
    height: 40,
    width: 140,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.black,
  },
  errScrollView: {
   minHeight:40,
   marginTop: 6,
  },
});
