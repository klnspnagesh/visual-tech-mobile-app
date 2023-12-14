import React, {useState} from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {WINDOWWIDTH} from '../../../utils/constants';
import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  IconSizes,
  FlexProps,
  alignProps,
  ModalPositions,
  JustifyContentProps,
  IconNames,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {ToggleSwitchStyles} from '../ToggleSwitchStyles';
const FilterMain = '../../../assets/Images/FilterAltFill.png';

const WoStatusUpdateModal = ({modalVisible, handleModal, navigation}) => {
  const [openStatus, setOpenStatus] = useState(false);
  const [inProgressStatus, setInProgressStatus] = useState(false);
  const [holdStatus, setHoldStatus] = useState(false);
  const [completedStatus, setCompletedStatus] = useState(false);

  const handleStatusChange = status => {
    switch (status) {
      case 'open':
        setOpenStatus(!openStatus);
        setInProgressStatus(false);
        setCompletedStatus(false);
        setHoldStatus(false);
        break;
      case 'inProgress':
        setInProgressStatus(!inProgressStatus);
        setOpenStatus(false);
        setHoldStatus(false);
        setCompletedStatus(false);
        break;
      case 'hold':
        setHoldStatus(!holdStatus);
        setOpenStatus(false);
        setInProgressStatus(false);
        setCompletedStatus(false);
        break;
      case 'completed':
        setCompletedStatus(!completedStatus);
        setOpenStatus(false);
        setInProgressStatus(false);
        setHoldStatus(false);
        break;
      default:
        break;
    }
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <TouchableOpacity onPress={handleModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.statusupdatemodalView}>
              <View style={styles.statusupdatemodalView}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View>
                      <Image
                        style={styles.filterIcon}
                        source={require(FilterMain)}
                        color={Colors.shadow}
                      />
                    </View>
                    <View style={styles.headerTextView}>
                      <CustomText
                        txtStyle={styles.headertext}
                        text={Strings.WORKORDERSTATUS}
                      />
                    </View>
                    <View
                      style={{
                        marginRight: 40,
                        backgroundColor: '#d2d6d3',
                        borderRadius: 250,
                        width: 22,
                        height: 22,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <TouchableOpacity style={{}} onPress={handleModal}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={15}
                          style={{borderRadius: 5}}
                          color={Colors.shadow}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.bottomLine,
                      {borderBottomColor: Colors.searchbgColor},
                    ]}
                  />
                </View>

                <View
                  style={{
                    alignItems: 'flex-end',
                    justifyContent: 'flex-end',
                    marginRight: 60,
                  }}>
                  <TouchableOpacity onPress={() => handleStatusChange('open')}>
                    <View style={{flexDirection: 'row'}}>
                      <Text>Open</Text>
                      <Icon
                        name={!openStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={{paddingRight: 5, marginLeft: 10}}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStatusChange('inProgress')}>
                    <View style={{flexDirection: 'row'}}>
                      <Text>In Progress</Text>
                      <Icon
                        name={!inProgressStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={{paddingRight: 5, marginLeft: 10}}
                      />
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => handleStatusChange('hold')}>
                    <View style={{flexDirection: 'row'}}>
                      <Text>Hold</Text>
                      <Icon
                        name={!holdStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={{paddingRight: 5, marginLeft: 10}}
                      />
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => handleStatusChange('completed')}>
                    <View style={{flexDirection: 'row'}}>
                      <Text>Completed</Text>
                      <Icon
                        name={!completedStatus ? 'ellipse-outline' : 'ellipse'}
                        size={IconSizes.SMALL}
                        color={Colors.grey35}
                        style={{paddingRight: 5, marginLeft: 10}}
                      />
                    </View>
                  </TouchableOpacity>
                </View>

                <View style={{marginTop: 10}}>
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-around',
                    }}>
                    <TouchableOpacity>
                      <View
                        style={{
                          backgroundColor: Colors.bgColor,
                          height: 40,
                          width: 140,
                          justifyContent: 'center',
                          alignItems: 'center',
                          borderRadius: 5,
                          borderWidth: 1,
                          borderColor: 'black',
                        }}>
                        <View style={{flexDirection: 'row'}}>
                          <Text style={{fontWeight: 'bold', fontSize: 14}}>
                            Change Stauts
                          </Text>
                          <Image
                            source={require('../../../assets/Images/update.png')}
                            style={ToggleSwitchStyles.statusChange}
                          />
                        </View>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleModal}>
                      <View>
                        <View
                          style={{
                            backgroundColor: Colors.bgColor,
                            height: 40,
                            width: 90,
                            borderRadius: 5,
                            justifyContent: 'center',
                            alignItems: 'center',
                            borderWidth: 1,
                            borderColor: 'black',
                          }}>
                          <View style={{flexDirection: 'row'}}>
                            <Text style={{fontWeight: 'bold', fontSize: 14}}>
                              Cancel
                            </Text>
                            <Icon
                              name={IconNames.CLOSE}
                              size={15}
                              style={{
                                borderRadius: 5,
                                marginLeft: 8,
                                marginTop: 2,
                              }}
                              // color={Colors.gray4}
                            />
                          </View>
                        </View>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default WoStatusUpdateModal;

const styles = StyleSheet.create({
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
  firstView: {
    marginTop: 10,
    alignSelf: JustifyContentProps.CONTENTCENTER,
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    height: 45,
    width: (WINDOWWIDTH * 50) / 100,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: Colors.black3,
  },
  settingstxtView: {
    padding: 8,
  },
  iconSize: {marginTop: 9, marginRight: 13},
  settingsmodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 200,
    width: 275,
    borderRadius: 5,
  },
  statusupdatemodalView: {
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 200,
    width: 280,
    borderRadius: 5,
  },
  innerTextView: {
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    marginTop: 8,
    marginLeft: 5,
    color: Colors.black3,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
  },
  bottomLine: {
    borderBottomWidth: 3,
    marginLeft: 3,
    marginBottom: 3,
    width: 246,
    marginTop: 4,
  },
  titleSubView: {flexDirection: FlexProps.DIRECTIONROW},
  checkmarkView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    marginLeft: 4,
  },
  checkMark: {
    height: 23,
    width: 23,
    borderWidth: 1,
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
  button1: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEEVENLY,
  },
  text2: {
    marginBottom: 4,
    marginRight: 10,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  },
  img2: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 37,
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
  },
  text3: {
    marginLeft: 10,
    marginBottom: 1,
    marginRight: 5,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  },
  icon2: {marginRight: 5, color: Colors.black3},
  icon1: {marginRight: 10, color: Colors.black3},
  iconTop: {marginTop: 15},
  text4: {
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: FontsValues.SMALLSEMI,
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black3,
  },
  text4Top: {flexDirection: FlexProps.DIRECTIONROW, marginBottom: 5},
  text4TopMargin: {marginRight: 50},
  nextMainView: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconClose: {marginTop: 3, marginLeft: 5},
  headerTextView: {justifyContent: JustifyContentProps.SPACEBETWEEN},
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
    alignItems: 'center',
  },
  closeTopView: {marginRight: 50, backgroundColor: '#d2d6d3', shadowRadius: 5},
});
