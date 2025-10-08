import React from "react";
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  StyleSheet,
  Switch,
  TouchableWithoutFeedback,
} from "react-native";
import { WINDOWWIDTH } from "./constants";
import { FontsFamily } from "./Values";
import Colors from "./Colors";
import QuestionIcon from '../assets/Images/Question.svg';
import CloseIcon from '../assets/Images/CloseOverlay.svg';
import Strings from "./Strings";

export default function ShakeReportModal({
  visible,
  onClose,
  shakeEnabled,
  setShakeEnabled,
  navigation
}) {
  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.modalBackground}>
          <TouchableWithoutFeedback>
            <View style={styles.bottomSheet}>
              <View style={{flexDirection:'row',justifyContent:'space-between'}}>
                <Text style={styles.title}>Report a Problem</Text>
                <TouchableOpacity onPress={onClose}>
              <View style={{ paddingHorizontal: 5 }}>
                  <CloseIcon
                    width={20}
                    height={20}
                    style={{ color: Colors.black }}
                  />
                </View>
                </TouchableOpacity>
              </View>
              
              <Text style={styles.desc}>
                If a feature or product fails to function correctly, please
                provide feedback to help us improve.
              </Text>

              <TouchableOpacity style={styles.button} onPress={()=>navigation.navigate(Strings.REPORTABUG)}>
                <Text style={styles.buttonText}>Report a problem</Text>
                <View style={{ paddingHorizontal: 5 }}>
                  <QuestionIcon
                    width={20}
                    height={20}
                    style={{ color: Colors.black }}
                  />
                </View>
              </TouchableOpacity>

              <View style={styles.switchRow}>
                <Text style={styles.switchText}>Shake phone to report</Text>
                <Switch value={shakeEnabled} onValueChange={setShakeEnabled} />
              </View>
               <Text style={styles.desc}>
               Toggling on the features enabled to report a problem by shaking you phone.
              </Text>


              {/* <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                <Text style={{ color: "#fff" }}>Close</Text>
              </TouchableOpacity> */}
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
  },
  title: {
    fontSize: 18,
    fontFamily:FontsFamily.SOFIAPROMEDIUM,
    marginBottom: 10,
  },
  desc: {
    fontSize: 14,
    fontFamily:FontsFamily.SOFIAPRO,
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
    fontSize: 16,
    textAlign:'center'
  },
  switchRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  switchText: {
    fontSize: 16,
        fontFamily:FontsFamily.SOFIAPROMEDIUM,
  },
  closeBtn: {
    backgroundColor: "#333",
    padding: 10,
    borderRadius: 6,
    alignItems: "center",
  },
});
