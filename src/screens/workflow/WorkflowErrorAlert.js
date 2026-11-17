import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import Colors from '../../utils/Colors';
import CloseRoundIcon from '../../assets/Images/CloseRound.svg';
import { ScrollView } from 'react-native';
import { useWindowDimensions } from 'react-native';
import { workflows_test_ids } from '../../utils/AutomationTestId';
import {theme} from '../../theme';
import ModalHeader from '../../components/molecules/ModalHeader';

const WorkflowErrorAlert = ({
  visible,
  title,
  message,
  onClose,
  cancelText = 'Cancel',
}) => {
  const { width, height } = useWindowDimensions();
const isLandscape = width > height;
return (
  <Modal
    visible={visible}
    supportedOrientations={['portrait','landscape']}
    transparent
    animationType="fade"
    onRequestClose={onClose}
  >
    <View style={styles.overlay}>
      <View style={[
        styles.box,
        isLandscape && styles.boxLandscape
      ]}>
        {/* {!!title && (
            <Text style={styles.title}>{title}</Text>
          )} */}
        {!!title && (
          <ModalHeader title={title} numberOfLines={0} inset={16} radius={12} />
        )}
        {/* {!!title && ( */}
          {/* <View style={styles.header}> */}
            {/* <Text style={[styles.title, styles.headerText]}>{title}</Text> */}
          {/* </View> */}
        {/* )} */}
        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={true}
          contentContainerStyle={{ paddingBottom: 10 }}
        >

          
         {!!message?.workflowErrors?.length && (
  <View style={styles.listContainer}>
    {message.workflowErrors.map((e, i) => (
      <View key={i} style={styles.bulletRow}>
        <Text style={styles.bullet}>•</Text>
        <Text style={styles.errorIdText}>
          '{e.workflow_name}'
        </Text>
      </View>
    ))}
  </View>
)}


        </ScrollView>

        <View style={styles.buttonRow}>
          <Pressable
            testID={workflows_test_ids.workflow_error_alert_cancel}
            accessible={true}
            accessibilityLabel={workflows_test_ids.workflow_error_alert_cancel}
            style={styles.button} onPress={onClose}>
            <Text style={styles.btnText}>{cancelText}</Text>
            <CloseRoundIcon width={theme.iconSize.px18} height={theme.iconSize.px18} />
          </Pressable>
        </View>

      </View>
    </View>
  </Modal>
);

};

export default React.memo(WorkflowErrorAlert);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
 box: {
  width: '85%',
  maxHeight: '35%',  
  backgroundColor: '#fff',
  borderRadius: 12,
  padding: 16,
},

boxLandscape: {
  width: '70%',        
  maxHeight: '70%',    
},


  title: {
    fontSize: theme.fontSize.lg,
    fontWeight: '700',
    // marginBottom: 8,
  },
  // Red header bar, pulled out over the box's padding (padding 16) so it runs
  // edge to edge.
  header: {
    marginTop: -16,
    marginHorizontal: -16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  message: {
    fontSize: theme.fontSize.md,
    marginBottom: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
button: {
  paddingHorizontal: 12,
  paddingVertical: 8,
  alignSelf: 'flex-end',

  flexDirection: 'row',
  alignItems: 'center',        // ⭐ key
  justifyContent: 'center',

  borderRadius: 8,
  borderWidth: 1,
  borderColor: Colors.gray4,
  borderBottomWidth: 3,
  backgroundColor: Colors.white,
},


  cancelBtn: {
      backgroundColor: Colors.white,
       borderColor: Colors.gray4,
       borderWidth: 1,
       borderBottomWidth: 3,
  },
 btnText: {
  color: '#080808',
  fontWeight: '600',
  includeFontPadding: false,   // ⭐ Android fix
  textAlignVertical: 'center',
},


listContainer: {
  marginTop: 10,
},

// Gives way inside the capped box so the button below stays visible.
scroll: {
  flexShrink: 1,
},

bulletRow: {
  flexDirection: 'row',
  alignItems: 'flex-start',
  marginBottom: 6,
},

bullet: {
  fontSize: theme.fontSize.base,
  marginRight: 8,
  lineHeight: 22,
},

errorIdText: {
  flex: 1,              // ← KEY
  color: 'red',
  fontSize: theme.fontSize.sm,
  lineHeight: 22,
},

});
