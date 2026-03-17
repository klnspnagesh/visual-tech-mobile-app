import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  useWindowDimensions,
  Pressable,
} from 'react-native';

const EquipmentSelectionModal = ({ visible, onClose }) => {
  const { width, height } = useWindowDimensions();

  const modalWidth = width * 0.9;   // 90% of screen width
  const modalHeight = height * 0.6; // 60% of screen height

    return (
        <Modal
            transparent 
            visible={visible}
            animationType="fade"
            supportedOrientations={['portrait', 'landscape']}
            propagateSwipe={true}
        >
            <View style={styles.overlay}>
                <View
                    style={[
                        styles.modalContainer,
                        {
                            width: modalWidth,
                            height: modalHeight,
                        },
                    ]}
                >
                    <Text style={styles.title}>EquipmentSelectionModal</Text>

                    <Pressable onPress={onClose} style={styles.button}>
                        <Text style={{ color: '#fff' }}>Close</Text>
                    </Pressable>
                </View>
            </View>
        </Modal>
    );
};

export default EquipmentSelectionModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    elevation: 5,
  },
  title: {
    fontSize: 18,
    marginBottom: 20,
  },
  button: {
    marginTop: 'auto',
    backgroundColor: 'blue',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
});