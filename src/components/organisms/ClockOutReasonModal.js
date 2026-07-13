import React, {useState} from 'react';
import {
  View,
  Modal,
  Pressable,
  TouchableWithoutFeedback,
  StyleSheet,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import Colors from '../../utils/Colors';
import CustomText from '../atoms/CustomText';
import {
  FontsFamily,
  FontsValues,
  increaseFontSize,
} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {moderateScale, scale} from '../../utils/Responsive';

const REASONS = ['Done for the day', 'Taking a break', 'Personal emergency', 'Other'];

const ClockOutReasonModal = ({visible, onSkip, onSubmit}) => {
  const {fontSize} = useFontSize();
  const [selectedReason, setSelectedReason] = useState(null);
  const [otherText, setOtherText] = useState('');

  const reset = () => {
    setSelectedReason(null);
    setOtherText('');
  };

  const handleSkip = () => {
    reset();
    onSkip();
  };

  const handleSubmit = () => {
    const reason = selectedReason === 'Other' ? otherText.trim() : selectedReason;
    reset();
    onSubmit(reason);
  };

  return (
    <Modal
      animationType="fade"
      transparent
      visible={visible}
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={handleSkip}>
      <Pressable style={styles.overlay} onPress={handleSkip}>
        <TouchableWithoutFeedback>
          <View style={styles.container}>
            {/* Header */}
            <View style={styles.header}>
              <CustomText
                txtStyle={styles.headerTitle(fontSize)}
                text="Clock Out Reason"
              />
              <Pressable onPress={handleSkip} hitSlop={styles.hitSlop}>
                <CloseIcon width={moderateScale(24)} height={moderateScale(24)} />
              </Pressable>
            </View>

            {/* Body */}
            <View style={styles.body}>
              <CustomText
                txtStyle={styles.subtitle(fontSize)}
                text="Choose one reason for clocking out:"
              />

              {REASONS.map(reason => (
                <Pressable
                  key={reason}
                  style={styles.radioRow}
                  onPress={() => setSelectedReason(reason)}>
                  <View style={styles.radioOuter}>
                    {selectedReason === reason && <View style={styles.radioInner} />}
                  </View>
                  <CustomText
                    txtStyle={styles.radioLabel(fontSize)}
                    text={reason}
                  />
                </Pressable>
              ))}

              {selectedReason === 'Other' && (
                <TextInput
                  style={styles.textInput(fontSize)}
                  placeholder="Please specify..."
                  placeholderTextColor={Colors.gray4}
                  value={otherText}
                  onChangeText={setOtherText}
                  multiline
                  maxLength={200}
                />
              )}
            </View>

            {/* Footer buttons */}
            <View style={styles.footer}>
              <Pressable style={styles.btn} onPress={handleSkip}>
                <CustomText txtStyle={styles.btnText(fontSize)} text="Skip" />
                <Icon name="close" size={moderateScale(14)} color={Colors.black3} />
              </Pressable>
              <Pressable style={styles.btn} onPress={handleSubmit}>
                <CustomText txtStyle={styles.btnText(fontSize)} text="Submit reason" />
                <Icon name="save-outline" size={moderateScale(14)} color={Colors.black3} />
              </Pressable>
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
    </Modal>
  );
};

export default ClockOutReasonModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    backgroundColor: Colors.white,
    borderRadius: moderateScale(12),
    width: '85%',
    overflow: 'hidden',
  },
  header: {
    // backgroundColor: Colors.blue_6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(14),
    paddingVertical: moderateScale(12),
  },
  headerTitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black,
  }),
  body: {
    paddingHorizontal: scale(14),
    // paddingTop: moderateScale(14),
    paddingBottom: moderateScale(8),
  },
  subtitle: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black3,
    marginBottom: moderateScale(10),
  }),
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: moderateScale(7),
    gap: moderateScale(10),
  },
  radioOuter: {
    width: moderateScale(18),
    height: moderateScale(18),
    borderRadius: moderateScale(9),
    borderWidth: 1.5,
    borderColor: Colors.gray3,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioInner: {
    width: moderateScale(10),
    height: moderateScale(10),
    borderRadius: moderateScale(5),
    backgroundColor: Colors.blue_6,
  },
  radioLabel: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black3,
  }),
  textInput: fontSize => ({
    marginTop: moderateScale(8),
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: moderateScale(6),
    paddingHorizontal: scale(10),
    paddingVertical: moderateScale(8),
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.black3,
    minHeight: moderateScale(60),
    textAlignVertical: 'top',
  }),
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    paddingHorizontal: scale(14),
    paddingVertical: moderateScale(12),
    borderTopWidth: 1,
    borderTopColor: '#EEEEEE',
    gap: moderateScale(8),
  },
  btn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: moderateScale(8),
    borderRadius: moderateScale(6),
    borderWidth: 1,
    borderColor: '#CCCCCC',
    gap: moderateScale(4),
  },
  btnText: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
  }),
  hitSlop: {top: 10, bottom: 10, left: 10, right: 10},
});
