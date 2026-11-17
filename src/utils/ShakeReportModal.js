import React from "react";
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  ScrollView,
  TouchableWithoutFeedback,
} from "react-native";
import {theme} from '../theme';
import Colors from "./Colors";
import QuestionIcon from '../assets/Images/Question.svg';
import CloseIcon from '../assets/Images/CloseOverlay.svg';
import Strings from "./Strings";
import {utils_shared_test_ids} from "./AutomationTestId";
import ModalHeader from '../components/molecules/ModalHeader';

export default function ShakeReportModal({
  visible,
  onClose,
  shakeEnabled,
  setShakeEnabled,
  navigation
}) {
const handleReportBugPress = () => {
  onClose();
  navigation.navigate(Strings.REPORTABUG);
};
  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableWithoutFeedback
        testID={utils_shared_test_ids.shake_report_modal_backdrop}
        accessible={true}
        accessibilityLabel={utils_shared_test_ids.shake_report_modal_backdrop}
        onPress={onClose}>
        <View style={styles.modalBackground}>
          <TouchableWithoutFeedback>
            <View style={styles.bottomSheet}>
              {/* <View style={{flexDirection:'row',justifyContent:'space-between'}}> */}
              {/* <View style={styles.header}> */}
                {/* <Text style={styles.title}>Report a Problem</Text> */}
                {/* <Text style={[styles.title, styles.headerText]}>Report a Problem</Text> */}
                {/* <Pressable */}
                  {/* testID={utils_shared_test_ids.shake_report_modal_close} */}
                  {/* accessible={true} */}
                  {/* accessibilityLabel={utils_shared_test_ids.shake_report_modal_close} */}
                  {/* onPress={onClose}> */}
              {/* <View style={{ paddingHorizontal: 5 }}> */}
                  {/* <CloseIcon */}
                    {/* width={theme.iconSize.sm} */}
                    {/* height={theme.iconSize.sm} */}
                    {/* style={{ color: Colors.black }} */}
                  {/* /> */}
                {/* </View> */}
                {/* </Pressable> */}
              {/* </View> */}
              <ModalHeader
                title="Report a Problem"
                onClose={onClose}
                closeTestID={utils_shared_test_ids.shake_report_modal_close}
                closeIcon={
                  <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
                }
                inset={20}
                radius={20}
                style={styles.modalHeaderBar}
              />
              {/* Everything under the title scrolls: at a large text size the
                  sheet can be taller than the screen. */}
              <ScrollView bounces={false} alwaysBounceVertical={false}>
              <Text style={styles.desc}>
                If a feature or product fails to function correctly, please
                provide feedback to help us improve.
              </Text>

              <Pressable
              testID={utils_shared_test_ids.shake_report_modal_report_button}
              accessible={true}
              accessibilityLabel={utils_shared_test_ids.shake_report_modal_report_button}
              style={styles.button}
              onPress={handleReportBugPress}>
                <Text style={styles.buttonText}>Report a problem</Text>
                <View style={{ paddingHorizontal: 5 }}>
                  <QuestionIcon
                    width={theme.iconSize.sm}
                    height={theme.iconSize.sm}
                    style={{ color: Colors.black }}
                  />
                </View>
              </Pressable>

              <View style={styles.switchRow}>
                <Text style={styles.switchText}>Shake phone to report</Text>
                <Switch
                  testID={utils_shared_test_ids.shake_report_modal_shake_switch}
                  accessible={true}
                  accessibilityLabel={utils_shared_test_ids.shake_report_modal_shake_switch}
                  value={shakeEnabled}
                  onValueChange={setShakeEnabled}
                />
              </View>
               <Text style={styles.desc}>
               Toggling on the features enabled to report a problem by shaking you phone.
              </Text>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    justifyContent: "flex-end", // 👈 push content to bottom
    backgroundColor: Colors.modalbgColor, // dark overlay
  },
  bottomSheet: {
    backgroundColor: "#fff",
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 10,
    maxHeight: '90%',
  },
  title: {
    flexShrink: 1,
    fontSize: theme.fontSize.lg,
    fontFamily:theme.fontFamily.medium,
    // marginBottom: 10,
  },
  // Red header bar, pulled out over the sheet's padding (padding 20) so it
  // runs edge to edge.
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: -20,
    marginHorizontal: -20,
    marginBottom: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  modalHeaderBar: {
    marginBottom: 12,
  },
  desc: {
    fontSize: theme.fontSize.sm,
    fontFamily:theme.fontFamily.regular,
    color: "#444",
    marginBottom: 20,
  },
  button: {
    borderWidth:1,
    borderBottomWidth:3,
    flexDirection:'row',
padding:10,
    alignSelf:'center',
    borderRadius: 8,
borderColor:Colors.gray4,
    alignItems: "center",
    marginBottom: 20,
  },
  buttonText: {
    // color: "#fff",
    fontSize: theme.fontSize.base,
    textAlign:'center'
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  switchText: {
    flexShrink: 1,
    fontSize: theme.fontSize.base,
        fontFamily:theme.fontFamily.medium,
  },
  closeBtn: {
    backgroundColor: "#333",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },
});
