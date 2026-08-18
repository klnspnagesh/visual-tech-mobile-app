import React, {useState} from 'react';
import {
  View,
  Modal,
  Pressable,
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
  increaseIconSize,
  increaseFontSize,
} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import CustomText from '../../../components/atoms/CustomText';
import Strings from '../../../utils/Strings';
import {useFontSize} from '../../../components/FontSizeContext';
import { workflow_modal_test_ids } from '../../../utils/AutomationTestId';
const FilterMain = '../../../assets/Images/FilterAltFill.png';

const CheckboxItem = ({label, checked, onPress, fontSize, iconSize}) => (
  <View style={styles.text4TopMargin}>
    <View style={styles.text4Top}>
      <Text style={styles.text4(fontSize)}>{label}:</Text>
      <View style={styles.titleSubView}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_filter_checkbox(label)}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_filter_checkbox(label)}
          onPress={onPress} activeOpacity={0.8} hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
          <View style={styles.checkmarkView}>
            {checked ? (
              <Icon
                name={IconNames.CHECKMARK}
                size={increaseIconSize(IconSizes.LARGE, iconSize)}
                style={styles.checkMark}
              />
            ) : (
              <Icon
                name={IconNames.STOP}
                size={increaseIconSize(IconSizes.LARGE, iconSize)}
                color={Colors.white}
                style={styles.checkMark}
              />
            )}
          </View>
        </Pressable>
      </View>
    </View>
  </View>
);

const WorkFlowFilterModal = ({modalVisible, handleModal, navigation}) => {
  const [checkedAll, setCheckedAll] = useState(false);
  const [checkedOpen, setCheckedOpen] = useState(false);
  const [checkedRequired, setCheckedRequired] = useState(false);
  const {fontSize, iconSize} = useFontSize();

  const handleCheckbox = filter => {
    if (filter === Strings.FILTERALL2) {
      setCheckedAll(!checkedAll);
    }
    if (filter === Strings.FILTEROPEN2) {
      setCheckedOpen(!checkedOpen);
    }
    if (filter === Strings.FILTERREQUIRED2) {
      setCheckedRequired(!checkedRequired);
    }
  };

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <Pressable
          testID={workflow_modal_test_ids.workflow_filter_backdrop}
          accessible={true}
          accessibilityLabel={workflow_modal_test_ids.workflow_filter_backdrop}
          onPress={handleModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.settingsmodalView}>
              <View style={styles.settingsmodalView}>
                <View style={styles.settingstxtView}>
                  <View style={styles.filterIconView}>
                    <View>
                      <Image
                        style={styles.filterIcon(iconSize)}
                        source={require(FilterMain)}
                        color={Colors.shadow}
                      />
                    </View>
                    <View style={styles.headerTextView}>
                      <CustomText
                        txtStyle={styles.headertext(fontSize)}
                        text={Strings.WORKORDERFILTER}
                      />
                    </View>
                    <View
                      style={{
                        marginRight: 40,
                        backgroundColor: '#d2d6d3',
                        borderRadius: 250,
                        width: 25,
                        height: 25,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}>
                      <Pressable
                      testID={workflow_modal_test_ids.workflow_filter_close}
                      accessible={true}
                      accessibilityLabel={workflow_modal_test_ids.workflow_filter_close}
                      onPress={handleModal}
                      hitSlop={{ top: 30, bottom: 30, left: 30, right: 30 }}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={{borderRadius: 5}}
                          color={Colors.shadow}
                        />
                      </Pressable>
                    </View>
                  </View>
                  <View
                    style={[
                      styles.bottomLine,
                      {borderBottomColor: Colors.searchbgColor},
                    ]}
                  />
                </View>

                <View style={styles.nextMainView}>
                  <CheckboxItem
                    label={Strings.FILTERALL}
                    checked={checkedAll}
                    onPress={() => handleCheckbox(Strings.FILTERALL2)}
                    fontSize={fontSize}
                    iconSize={iconSize}
                  />
                  <CheckboxItem
                    label={Strings.FILTEROPEN}
                    checked={checkedOpen}
                    onPress={() => handleCheckbox(Strings.FILTEROPEN2)}
                    fontSize={fontSize}
                    iconSize={iconSize}
                  />
                  <CheckboxItem
                    label={Strings.FILTERREQUIRED}
                    checked={checkedRequired}
                    onPress={() => handleCheckbox(Strings.FILTERREQUIRED2)}
                    fontSize={fontSize}
                    iconSize={iconSize}
                  />
                </View>

                <View style={styles.iconTop}>
                  <View style={styles.button1}>
                    <Pressable>
                      <View style={styles.text}>
                        <Text style={styles.text2(fontSize)}>Save</Text>
                        <Icon
                          name={IconNames.SAVE}
                          size={increaseIconSize(IconSizes.SMALL2, iconSize)}
                          style={styles.icon1}
                        />
                      </View>
                    </Pressable>
                    <Pressable
                      testID={workflow_modal_test_ids.workflow_filter_cancel}
                      accessible={true}
                      accessibilityLabel={workflow_modal_test_ids.workflow_filter_cancel}
                      onPress={handleModal}>
                      <View style={styles.img2}>
                        <Text style={styles.text3(fontSize)}>Cancel</Text>
                        <Icon
                          name={IconNames.CLOSE}
                          size={increaseIconSize(IconSizes.SMALL, iconSize)}
                          style={styles.icon2}
                        />
                      </View>
                    </Pressable>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

export default WorkFlowFilterModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 10,
    alignSelf: JustifyContentProps.CONTENTCENTER,
  }),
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
    height: 37,
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    borderWidth: 1,
  },
  text3: fontSize => ({
    marginLeft: 10,
    marginBottom: 1,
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
    letterSpacing: LettersSpacing.EMSMALLWide,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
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
  filterIcon: iconSize => ({
    marginTop: 5,
    marginRight: 5,
    marginLeft: 40,
    resizeMode: 'contain',
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    height: increaseIconSize(IconSizes.SMALL, iconSize),
  }),
  filterIconView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: 'center',
  },
  closeTopView: {marginRight: 50, backgroundColor: '#d2d6d3', shadowRadius: 5},
});
