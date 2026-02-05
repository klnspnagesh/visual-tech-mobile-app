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
import { WINDOWWIDTH } from '../../utils/constants';
import { isTablet } from 'react-native-device-info';
import { alignProps, JustifyContentProps } from '../../utils/Values';

const WrkflwErrAlert = ({
  visible,
  title,
  message,
  onClose,
  cancelText = 'Cancel',
}) => {
  const errorText = message?.workflowErrors
  ?.map(e => e.message)
  .join('\n');
  const errorName = message?.workflowErrors?.map(e => e.workflow_name)
  .join('\n');
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.box}>
          
          {!!title && (
            <Text style={styles.title}>{title}</Text>
          )}

            {!!errorText && (
              <Text style={styles.message}>
                {errorText}{' '}
                <Text style={styles.errorIdText}>  '{errorName}'</Text>
              </Text>
            )}

          <View style={styles.buttonRow}>
            <Pressable style={styles.button} onPress={onClose}>
              <Text style={styles.btnText}>{cancelText}</Text>
              <CloseRoundIcon width={18} height={18} />
            </Pressable>
          </View>

        </View>
      </View>
    </Modal>
  );
};

export default React.memo(WrkflwErrAlert);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  box: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 18,
    elevation: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  message: {
    fontSize: 15,
    marginBottom: 18,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
 button: {
  width: isTablet() ? Platform.OS === 'ios' ? WINDOWWIDTH*0.08 : WINDOWWIDTH*0.12 : WINDOWWIDTH*0.2,
  height:35,
     alignSelf:'flex-end',
     justifyContent:JustifyContentProps.CONTENTCENTER,
     alignItems:alignProps.ITEMSCENTER,
     borderRadius: 8,
     borderWidth: 1,
     borderColor: Colors.gray4,
     borderBottomWidth: 3,
     backgroundColor: Colors.white,
     flexDirection:'row'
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
  },
  errorIdText: {
  color: 'red',
  fontWeight: '700',
  gap:20
},

});
