import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  Image,
  Text,
  Platform,
  Keyboard
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import {Varaitions, WINDOWWIDTH} from '../../../utils/constants';
import CustomButton from '../../../components/atoms/CustomButton';

import {
  FontsFamily,
  FontsValues,
  LettersSpacing,
  IconSizes,
  FlexProps,
  alignProps,
  ImageDimensions,
  ModalPositions,
  SearchDimensions,
  JustifyContentProps,
  increaseFontSize,
  increaseIconSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import Search from '../../workorder/search/Search';
import DateTimePickerModal from 'react-native-modal-datetime-picker';
import {FilterStyles} from '../../workorder/filters/FilterStyles';
import {useFontSize} from '../../../components/FontSizeContext';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { HandleModeChange } from '../../../utils/OrientationChange';
const CloseImg = '../../../assets/Images/close.png';
const CalendarImg = '../../../assets/Images/Calender.png';

const LibraryFilterModal = ({ModalVisible, handleModal, navigation}) => {
  const {fontSize, iconSize} = useFontSize();
const orientation = HandleModeChange();
  const [checkedAll, setCheckedAll] = React.useState(false);
  const [checkedOpen, setCheckedOpen] = React.useState(false);
  const [checkedRequired, setCheckedRequired] = React.useState(false);
  const [isDatePickerVisible, setIsDatePickerVisible] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const searchFilterFunction = text => {
    setSearch(text);
  };

  const handleCheckbox = filter => {
    if (filter === 'ALL') {
      setCheckedAll(!checkedAll);
    }
    if (filter === 'OPEN') {
      setCheckedOpen(!checkedOpen);
    }
    if (filter === 'REQUIRED') {
      setCheckedRequired(!checkedRequired);
    }
  };
  const hideDatePicker = () => {
    setIsDatePickerVisible(!isDatePickerVisible);
  };
  const handleConfirm = date => {
    hideDatePicker();
  };
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={handleModal}>
                <KeyboardAvoidingView
             style={{flex: 1}}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
             >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <TouchableOpacity onPress={()=>{Keyboard.dismiss();ModalVisible()}} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.settingsmodalView}>
              <View style={styles.settingsmodalView}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View style={styles.headerTextView}>
                      <CustomText
                        txtStyle={styles.headertext(fontSize)}
                        text={Strings.ADDFILTER}
                      />
                    </View>
                    <View style={styles.closeTopView}>
                      <TouchableOpacity onPress={() => {Keyboard.dismiss();ModalVisible();}}>
                        <Image
                          source={require(CloseImg)}
                          style={[styles.img(iconSize), styles.imgMargin]}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
                <View style={styles.searchTop2}>
                  <Search
                    onChangeText={text => searchFilterFunction(text)}
                    value={search}
                    width={SearchDimensions.WIDTH2}
                    height={SearchDimensions.HEIGHT}
                    backgroundColor={Colors.searchbgColor}
                    placeholder={Strings.SEARCH}
                    inputStyle={{fontFamily: FontsFamily.SOFIAPROMEDIUM}}
                    borderBottomWidth={2}
                    borderBottomColor={Colors.shadowColor}
                  />
                </View>
                <View style={styles.textViewDate}>
                  <Text>File Creation Date</Text>
                </View>
                <View style={styles.textViewDateMargin}>
                  <CustomButton
                    btnStyle={styles.filterView}
                    text={Strings.DATE}
                    textStyle={FilterStyles.txtStyle(fontSize)}
                    onClick={() => hideDatePicker()}
                    imageUrl={require(CalendarImg)}
                    imageStyle={FilterStyles.calenderIconStyle}
                  />
                </View>

                    <DateTimePickerModal
                      isVisible={isDatePickerVisible}
                      mode={Strings.DATE}
                      modalPropsIOS={styles.modalPropsIOS}
                      backdropStyleIOS={styles.backdropStyleIOS}
                      pickerStyleIOS={styles.pickerStyleIOS}
                      pickerContainerStyleIOS={styles.pickerContainerStyleIOS(orientation)}
                      pickerComponentStyleIOS={styles.pickerComponentStyleIOS(orientation)}
                      onCancel={hideDatePicker}
                      onConfirm={handleConfirm}
                      display="inline"
                    />

                <View style={styles.filterMainView1}>
                  <View>
                    <View>
                      <View style={styles.filterMainSubView1}>
                        <Text
                          style={[
                            styles.text4(fontSize),
                            styles.filterMaintext1,
                          ]}>
                          {Strings.GALLERY2}
                        </Text>
                        <View style={styles.checkbox1View}>
                          <View style={{backgroundColor: Colors.searchbgColor}}>
                            <TouchableOpacity
                              onPress={() => handleCheckbox(Strings.REQUIRED2)}
                              activeOpacity={0.8}
                              hitSlop={{
                                top: 30,
                                bottom: 30,
                                left: 30,
                                right: 30,
                              }}>
                              <View style={styles.checkmarkView}>
                                {checkedRequired ? (
                                  <Icon
                                    name="checkmark"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    color={Colors.black}
                                    style={styles.checkMark}
                                  />
                                ) : (
                                  <Icon
                                    name="stop"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    color={Colors.white}
                                    style={styles.checkMark}
                                  />
                                )}
                              </View>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View>
                    <View style={styles.filterSubView1}>
                      <View>
                        <Text style={styles.text4(fontSize)}>
                          {Strings.INSTALLATIONAND}
                        </Text>
                        <Text style={[styles.text4(fontSize), styles.align]}>
                          {Strings.OPERATION2}
                        </Text>
                        <Text style={[styles.text4(fontSize), styles.align]}>
                          {Strings.MANUALS2}
                        </Text>
                      </View>
                      <View style={styles.margin1}>
                        <View style={{backgroundColor: Colors.searchbgColor}}>
                          <TouchableOpacity
                            onPress={() => handleCheckbox(Strings.REQUIRED2)}
                            activeOpacity={0.8}
                            hitSlop={{
                              top: 30,
                              bottom: 30,
                              left: 30,
                              right: 30,
                            }}>
                            <View style={styles.checkmarkView}>
                              {checkedRequired ? (
                                <Icon
                                  name="checkmark"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={styles.checkMark}
                                />
                              ) : (
                                <Icon
                                  name="stop"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  color={Colors.white}
                                  style={styles.checkMark}
                                />
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.filterMainView2}>
                  <View>
                    <View>
                      <View style={styles.filterFlex2}>
                        <Text
                          style={[
                            styles.text4(fontSize),
                            styles.filterMainSubView2,
                          ]}>
                          {Strings.DOCUMENTS2}
                        </Text>
                        <View style={styles.checkbox2View}>
                          <View style={{backgroundColor: Colors.searchbgColor}}>
                            <TouchableOpacity
                              onPress={() => handleCheckbox(Strings.REQUIRED2)}
                              activeOpacity={0.8}
                              hitSlop={{
                                top: 30,
                                bottom: 30,
                                left: 30,
                                right: 30,
                              }}>
                              <View style={styles.checkmarkView}>
                                {checkedRequired ? (
                                  <Icon
                                    name="checkmark"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    style={styles.checkMark}
                                  />
                                ) : (
                                  <Icon
                                    name="stop"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    color={Colors.white}
                                    style={styles.checkMark}
                                  />
                                )}
                              </View>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View>
                    <View style={styles.subView2}>
                      <View style={styles.margin2}>
                        <Text style={[styles.text4(fontSize), styles.align]}>
                          {Strings.SERVICE2}
                        </Text>
                        <Text style={[styles.text4(fontSize), styles.self]}>
                          {Strings.BULLETIONS2}
                        </Text>
                      </View>
                      <View style={styles.margin3}>
                        <View style={{backgroundColor: Colors.searchbgColor}}>
                          <TouchableOpacity
                            onPress={() => handleCheckbox(Strings.REQUIRED2)}
                            activeOpacity={0.8}
                            hitSlop={{
                              top: 30,
                              bottom: 30,
                              left: 30,
                              right: 30,
                            }}>
                            <View style={styles.checkmarkView}>
                              {checkedRequired ? (
                                <Icon
                                  name="checkmark"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={styles.checkMark}
                                />
                              ) : (
                                <Icon
                                  name="stop"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  color={Colors.white}
                                  style={styles.checkMark}
                                />
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.subView3}>
                  <View>
                    <View>
                      <View style={styles.subView2Margin}>
                        <Text
                          style={[
                            styles.text4(fontSize),
                            styles.textFilterView3,
                          ]}>
                          {Strings.PARTSMANUAL2}
                        </Text>
                        <View style={styles.checkbox4}>
                          <View style={{backgroundColor: Colors.searchbgColor}}>
                            <TouchableOpacity
                              onPress={() => handleCheckbox(Strings.REQUIRED2)}
                              activeOpacity={0.8}
                              hitSlop={{
                                top: 30,
                                bottom: 30,
                                left: 30,
                                right: 30,
                              }}>
                              <View style={styles.checkmarkView}>
                                {checkedRequired ? (
                                  <Icon
                                    name="checkmark"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    style={styles.checkMark}
                                  />
                                ) : (
                                  <Icon
                                    name="stop"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    color={Colors.white}
                                    style={styles.checkMark}
                                  />
                                )}
                              </View>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View>
                    <View style={styles.subView5}>
                      <View style={styles.filterView5}>
                        <Text style={[styles.text4(fontSize), styles.align]}>
                          {Strings.INTERACTIVE2}
                        </Text>
                        <Text style={[styles.text4(fontSize)]}>
                          {Strings.PARTSDIAGRAMS2}
                        </Text>
                      </View>
                      <View style={styles.filterMargin5}>
                        <View style={{backgroundColor: Colors.searchbgColor}}>
                          <TouchableOpacity
                            onPress={() => handleCheckbox(Strings.REQUIRED2)}
                            activeOpacity={0.8}
                            hitSlop={{
                              top: 30,
                              bottom: 30,
                              left: 30,
                              right: 30,
                            }}>
                            <View style={styles.checkmarkView}>
                              {checkedRequired ? (
                                <Icon
                                  name="checkmark"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={styles.checkMark}
                                />
                              ) : (
                                <Icon
                                  name="stop"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  color={Colors.white}
                                  style={styles.checkMark}
                                />
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.filterMainView6}>
                  <View>
                    <View>
                      <View style={styles.filterFlex2}>
                        <Text
                          style={[
                            styles.text4(fontSize),
                            styles.textFilterView3,
                          ]}>
                          {Strings.MAINTANCELOG}
                        </Text>
                        <View style={styles.checkbox1View}>
                          <View style={{backgroundColor: Colors.searchbgColor}}>
                            <TouchableOpacity
                              onPress={() => handleCheckbox(Strings.REQUIRED2)}
                              activeOpacity={0.8}
                              hitSlop={{
                                top: 30,
                                bottom: 30,
                                left: 30,
                                right: 30,
                              }}>
                              <View style={styles.checkmarkView}>
                                {checkedRequired ? (
                                  <Icon
                                    name="checkmark"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    style={styles.checkMark}
                                  />
                                ) : (
                                  <Icon
                                    name="stop"
                                    size={increaseIconSize(
                                      IconSizes.LARGE,
                                      iconSize,
                                    )}
                                    color={Colors.white}
                                    style={styles.checkMark}
                                  />
                                )}
                              </View>
                            </TouchableOpacity>
                          </View>
                        </View>
                      </View>
                    </View>
                  </View>

                  <View>
                    <View style={styles.filterMargin6}>
                      <View style={styles.filterView5}>
                        <Text style={[styles.text4(fontSize), styles.align]}>
                          {Strings.VIDEOBASED}
                        </Text>
                        <Text style={[styles.text4(fontSize)]}>
                          {Strings.CURRENTEQUIPMENT}
                        </Text>
                      </View>
                      <View style={styles.margin6}>
                        <View style={{backgroundColor: Colors.searchbgColor}}>
                          <TouchableOpacity
                            onPress={() => handleCheckbox(Strings.REQUIRED2)}
                            activeOpacity={0.8}
                            hitSlop={{
                              top: 30,
                              bottom: 30,
                              left: 30,
                              right: 30,
                            }}>
                            <View style={styles.checkmarkView}>
                              {checkedRequired ? (
                                <Icon
                                  name="checkmark"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={styles.checkMark}
                                />
                              ) : (
                                <Icon
                                  name="stop"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  color={Colors.white}
                                  style={styles.checkMark}
                                />
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.filterView7}>
                  <View>
                    <View style={styles.filterFlex2}>
                      <View>
                        <Text style={styles.text4(fontSize)}>GENERAL</Text>
                        <Text style={[styles.text4(fontSize), styles.align]}>
                          MANUALS
                        </Text>
                      </View>
                      <View style={styles.margin7}>
                        <View style={{backgroundColor: Colors.searchbgColor}}>
                          <TouchableOpacity
                            onPress={() => handleCheckbox(Strings.REQUIRED2)}
                            activeOpacity={0.8}
                            hitSlop={{
                              top: 30,
                              bottom: 30,
                              left: 30,
                              right: 30,
                            }}>
                            <View style={styles.checkmarkView}>
                              {checkedRequired ? (
                                <Icon
                                  name="checkmark"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  style={styles.checkMark}
                                />
                              ) : (
                                <Icon
                                  name="stop"
                                  size={increaseIconSize(
                                    IconSizes.LARGE,
                                    iconSize,
                                  )}
                                  color={Colors.white}
                                  style={styles.checkMark}
                                />
                              )}
                            </View>
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>

                <View style={styles.iconTop}>
                  <View style={styles.button1}>
                    <View>
                      <TouchableOpacity
                        hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                        <View style={styles.text}>
                          <Icon
                            name={'save'}
                            size={increaseIconSize(14, iconSize)}
                            style={styles.icon1}
                          />
                          <Text style={styles.text2(fontSize)}>Save</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity onPress={() => {Keyboard.dismiss();ModalVisible();}} hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                      <View style={styles.img2}>
                        <Icon
                          name={'close'}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={styles.icon2}
                        />
                        <Text style={styles.text3(fontSize)}>Cancel</Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
        </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
};

export default LibraryFilterModal;
const styles = StyleSheet.create({
  pickerComponentStyleIOS: (orientation)=>({height: orientation === Varaitions.LANDSCAPE ? '95%' : 'auto',  }),
  pickerContainerStyleIOS: (orientation)=>({flexDirection:
                                orientation === Varaitions.LANDSCAPE ? 'row' : 'column',
                                   justifyContent: 'center',  }),
  pickerStyleIOS: {alignSelf: 'center',
                                   alignItems: 'center',
                                   justifyContent: 'center',  },
  backdropStyleIOS: {width:'auto',  },
  modalPropsIOS: {supportedOrientations: ['portrait',
     'landscape'] ,  },
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 10,
    alignSelf: alignProps.ITEMSCENTER,
  }),
  firstView: {
    marginTop: 10,
    alignSelf: alignProps.ITEMSCENTER,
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
    height: 515,
    width: (WINDOWWIDTH * 91) / 100,
    borderRadius: 10,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  bottomLine: {
    borderBottomWidth: 3,
    marginLeft: 3,
    marginBottom: 3,
    width: (WINDOWWIDTH * 62) / 100,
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
    height: 35,
    width: 155,
    backgroundColor: Colors.searchbgColor,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  button1: {
    flexDirection: FlexProps.DIRECTIONROW,
    margin: '5%',
    justifyContent: JustifyContentProps.SPACEBETWEEN,
  },
  text2: fontSize => ({
    marginBottom: 4,
    marginRight: 10,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  img2: {
    flexDirection: FlexProps.DIRECTIONROW,
    height: 35,
    width: 155,
    backgroundColor: Colors.searchbgColor,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  text3: fontSize => ({
    marginBottom: 2,
    marginRight: 5,
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  icon2: {marginRight: 5, color: Colors.black3},
  icon1: {marginRight: 10, color: Colors.black3},
  iconTop: {marginTop: 15},
  text4: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SEMISMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  text4Top: {flexDirection: FlexProps.DIRECTIONROW, marginBottom: 5},
  text4TopMargin: {marginRight: 50},
  nextMainView: {
    alignItems: alignProps.FLEXEND,
    justifyContent: alignProps.FLEXEND,
  },
  iconClose: {marginTop: 3, marginLeft: 5},
  headerTextView: {justifyContent: JustifyContentProps.SPACEBETWEEN},
  filterIcon: {
    marginTop: 5,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: 20,
    height: 20,
  },
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop: '1%',
  },
  closeTopView: {marginRight: '3.5%'},
  img: iconSize => ({
    height: increaseIconSize(ImageDimensions.HEIGHTSALL, iconSize),
    width: increaseIconSize(ImageDimensions.WIDTHSMALL, iconSize),
  }),
  searchTop2: {marginBottom: '4%'},
  filterView: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    height: 36,
    alignSelf: alignProps.SELFCENTER,
    borderWidth: 2,
    width: (WINDOWWIDTH * 81) / 100,
    borderColor: Colors.lightGrey,
    borderRadius: 10,
    backgroundColor: Colors.searchbgColor,
    paddingHorizontal: 10,
    marginTop: 5,
  },
  imgMargin: {marginTop: 7},
  textViewDate: {
    alignItems: alignProps.ITEMSCENTER,
    fontFamily: FontsFamily.SOFIAPRO,
  },
  textViewDateMargin: {marginBottom: 15},
  filterMainView1: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginLeft: 13,
  },
  filterMainSubView1: {flexDirection: FlexProps.DIRECTIONROW, marginLeft: 18},
  filterMaintext1: {marginTop: 17, marginLeft: 10},
  checkbox1View: {marginTop: 15, marginLeft: 2},
  filterMainView2: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 15,
    marginLeft: 18,
  },
  filterFlex2: {flexDirection: FlexProps.DIRECTIONROW},
  filterMainSubView2: {marginTop: 17},
  checkbox2View: {marginTop: 15, marginLeft: 2},
  filterSubView1: {flex: 1, flexDirection: FlexProps.DIRECTIONROW},
  align: {alignSelf: alignProps.ITEMSCENTER},
  margin1: {marginTop: 15, marginLeft: 11},
  subView2: {flex: 1, flexDirection: FlexProps.DIRECTIONROW},
  margin2: {marginTop: 10, marginLeft: 11},
  self: {alignSelf: 'flex-start'},
  margin3: {marginTop: 15, marginLeft: 35},
  subView3: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 15,
    marginLeft: 1,
  },
  subView2Margin: {flexDirection: FlexProps.DIRECTIONROW, marginLeft: 4},
  textFilterView3: {marginTop: 17},
  checkbox4: {marginTop: 15, marginLeft: 2},
  subView5: {flex: 1, flexDirection: FlexProps.DIRECTIONROW},
  filterView5: {marginTop: 10},
  filterMargin5: {marginTop: 15, marginLeft: 15},
  filterMainView6: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    marginTop: 15,
    marginLeft: 6,
  },
  filterMargin6: {
    flex: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    marginRight: 10,
  },
  margin6: {marginTop: 15, marginLeft: 10},
  filterView7: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: 'flex-start',
    marginTop: 15,
    marginLeft: 50,
  },
  margin7: {marginTop: 5, marginLeft: 11},
});
