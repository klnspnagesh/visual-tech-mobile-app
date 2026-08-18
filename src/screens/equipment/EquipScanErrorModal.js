import { Modal, StyleSheet, TouchableWithoutFeedback, View,Text, Pressable } from "react-native";
import { alignProps, FlexProps, FontsFamily, FontsValues, increaseFontSize, JustifyContentProps, LettersSpacing, ModalPositions } from "../../utils/Values";
import { CreateWoSaveDiscardStyles } from "../workorder/workorder/modals/CreateWoSaveDiscardStyles";

import { useFontSize } from "../../components/FontSizeContext";
import Colors from "../../utils/Colors";
import { equipment_test_ids } from "../../utils/AutomationTestId";
const EquipScanErrorModal = ({visible,closeModal})=>{
    const {fontSize} = useFontSize();
    return(
        <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={visible}>
        <Pressable
          testID={equipment_test_ids.equipment_scan_error_backdrop}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_scan_error_backdrop}
          style={CreateWoSaveDiscardStyles.mainView}
          onPress={closeModal}>
          <View>
            <TouchableWithoutFeedback>
              <View style={CreateWoSaveDiscardStyles.modalView}>
 
                <View>
                  <Text
                    style={styles.TextStyle(
                      fontSize,
                    )}>
                    {'No image could be uploaded or scanned.\nPlease try again.'}
                  </Text>
                </View>
                <View>
                  <View style={styles.buttons}>
                    <Pressable
                      testID={equipment_test_ids.equipment_scan_error_ok}
                      accessible={true}
                      accessibilityLabel={equipment_test_ids.equipment_scan_error_ok}
                      style={styles.okButton}
                      onPress={closeModal}
                      activeOpacity={0.7}>
                      <Text style={styles.buttonText2(fontSize)}>OK</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </Pressable>
      </Modal>
    </View>
    )
}
 
export default EquipScanErrorModal;
 
const styles = StyleSheet.create({
    buttons: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.SPACEAROUND,
        marginTop: 10,
      },
     buttonText2: fontSize => ({
        fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
        fontFamily: FontsFamily.SOFIAPROMEDIUM,
        color: Colors.black3,
        letterSpacing: LettersSpacing.EMWIDER,
      }),
       okButton: {
          // width: '48%',
          paddingVertical:4,
          backgroundColor: Colors.white,
          justifyContent: JustifyContentProps.CONTENTCENTER,
          alignItems: alignProps.ITEMSCENTER,
          borderRadius: 8,
          borderColor: Colors.gray4,
          borderWidth: 1,
          flexDirection: FlexProps.DIRECTIONROW,
          borderBottomWidth: 3,
          paddingHorizontal:24
        },
        TextStyle: fontSize => ({  letterSpacing: LettersSpacing.NORMAL,
            paddingHorizontal: 10,
            color: Colors.black3,
            fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
            fontFamily: FontsFamily.SOFIAPRO,
            textAlign: alignProps.ITEMSCENTER,
            letterSpacing:0.5,
            marginTop: 5,})
})