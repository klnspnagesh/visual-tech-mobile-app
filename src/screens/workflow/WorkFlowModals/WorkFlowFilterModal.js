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
const FilterMain = '../../../assets/Images/FilterAltFill.png';

const CheckboxItem = ({label, checked, onPress}) => (
  <View style={styles.text4TopMargin}>
    <View style={styles.text4Top}>
      <Text style={styles.text4}>{label}:</Text>
      <View style={styles.titleSubView}>
        <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
          <View style={styles.checkmarkView}>
            {checked ? (
              <Icon
                name={IconNames.CHECKMARK}
                size={IconSizes.LARGE}
                style={styles.checkMark}
              />
            ) : (
              <Icon
                name={IconNames.STOP}
                size={IconSizes.LARGE}
                color={Colors.white}
                style={styles.checkMark}
              />
            )}
          </View>
        </TouchableOpacity>
      </View>
    </View>
  </View>
);

const WorkFlowFilterModal = ({modalVisible, handleModal, navigation}) => {
  const [checkedAll, setCheckedAll] = useState(false);
  const [checkedOpen, setCheckedOpen] = useState(false);
  const [checkedRequired, setCheckedRequired] = useState(false);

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
        transparent={true}
        propagateSwipe={true}
        visible={modalVisible}>
        <TouchableOpacity onPress={handleModal} style={styles.modalfirst}>
          <View style={styles.centeredView}>
            <TouchableWithoutFeedback style={styles.settingsmodalView}>
              <View style={styles.settingsmodalView}>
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
                        text={Strings.WORKORDERFILTER}
                      />
                    </View>
                    <View style={styles.closeTopView}>
                      <TouchableOpacity onPress={handleModal}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={IconSizes.LARGE}
                          style={styles.iconClose}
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

                <View style={styles.nextMainView}>
                  <CheckboxItem
                    label={Strings.FILTERALL}
                    checked={checkedAll}
                    onPress={() => handleCheckbox(Strings.FILTERALL2)}
                  />
                  <CheckboxItem
                    label={Strings.FILTEROPEN}
                    checked={checkedOpen}
                    onPress={() => handleCheckbox(Strings.FILTEROPEN2)}
                  />
                  <CheckboxItem
                    label={Strings.FILTERREQUIRED}
                    checked={checkedRequired}
                    onPress={() => handleCheckbox(Strings.FILTERREQUIRED2)}
                  />
                </View>

                <View style={styles.iconTop}>
                  <View style={styles.button1}>
                    <TouchableOpacity>
                      <View style={styles.text}>
                        <Icon
                          name={IconNames.SAVE}
                          size={IconSizes.SMALL2}
                          style={styles.icon1}
                        />
                        <Text style={styles.text2}>Save</Text>
                      </View>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={handleModal}>
                      <View style={styles.img2}>
                        <Icon
                          name={IconNames.CLOSE}
                          size={IconSizes.SMALL}
                          style={styles.icon2}
                        />
                        <Text style={styles.text3}>Cancel</Text>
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

export default WorkFlowFilterModal;

const styles = StyleSheet.create({
  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  headertext: {
    fontSize: FontsValues.SEMILARGE,
    letterSpacing: LettersSpacing.EMSMALLWide,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
    paddingHorizontal: 10,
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
    height: '27%',
    width: (WINDOWWIDTH * 70) / 100,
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
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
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
    height: 35,
    width: 110,
    backgroundColor: Colors.searchbgColor,
    borderRadius: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: JustifyContentProps.CONTENTCENTER,
  },
  text3: {
    marginBottom: 2,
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
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  closeTopView: {marginRight: 50},
});
