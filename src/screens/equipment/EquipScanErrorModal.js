import { Modal, StyleSheet, TouchableWithoutFeedback, View,Text, Pressable } from "react-native";
import {theme} from '../../theme';
import { alignProps, FlexProps, JustifyContentProps, ModalPositions } from "../../utils/Values";
import { CreateWoSaveDiscardStyles } from "../workorder/workorder/modals/CreateWoSaveDiscardStyles";

import { useFontSize } from "../../components/FontSizeContext";
import Colors from "../../utils/Colors";
import { equipment_test_ids } from "../../utils/AutomationTestId";
import Strings from "../../utils/Strings";
import { scale } from "../../utils/Responsive";
import ModalHeader from "../../components/molecules/ModalHeader";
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
                <ModalHeader
                  title={Strings.SCAN_ERROR}
                  inset={scale(6)}
                  radius={8}
                />
                {/* <View style={styles.header}> */}
                {/*   <Text style={styles.headerText}>{Strings.SCAN_ERROR}</Text> */}
                {/* </View> */}
 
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
    // Red header bar, pulled out over the card's padding (scale(6) in
    // CreateWoSaveDiscardStyles.modalView) so it runs edge to edge.
    header: {
        alignSelf: 'stretch',
        marginTop: -scale(6),
        marginHorizontal: -scale(6),
        marginBottom: 8,
        paddingHorizontal: 12,
        paddingVertical: 8,
        // backgroundColor: Colors.modalHeaderBg,
        borderTopLeftRadius: 8,
        borderTopRightRadius: 8,
      },
    headerText: {
        fontSize: theme.fontSize.lg,
        fontWeight: 'bold',
        // color: Colors.modalHeaderText,
      },
    buttons: {
        flexDirection: FlexProps.DIRECTIONROW,
        justifyContent: JustifyContentProps.SPACEAROUND,
        marginTop: 10,
      },
     buttonText2: fontSize => ({
        fontSize: theme.fontSize.px17,
        fontFamily: theme.fontFamily.medium,
        color: Colors.black3,
        letterSpacing: theme.letterSpacing.wider,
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
        TextStyle: fontSize => ({  letterSpacing: theme.letterSpacing.tight,
            paddingHorizontal: 10,
            color: Colors.black3,
            fontSize: theme.fontSize.base,
            fontFamily: theme.fontFamily.regular,
            textAlign: alignProps.ITEMSCENTER,
            letterSpacing:0.5,
            marginTop: 5,})
})