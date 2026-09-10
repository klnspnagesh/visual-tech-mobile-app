import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  StyleSheet,
  Image,
} from 'react-native';
import RNQRGenerator from 'rn-qr-generator';
import CloseOverlay from '../../../assets/Images/CloseOverlay.svg';
import Colors from '../../../utils/Colors';
import { FontsFamily, FontsValues } from '../../../utils/Values';

const InfoRow = ({ label, value }) => (
  <View style={styles.infoRow}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const IncurredExpensesQRModal = ({
  visible,
  onClose,
  workOrderName,
  availableCredit,
  balanceDue,
  customerId,
  paymentLink,
}) => {
  const [qrUri, setQrUri] = useState('');
  const displayLink = paymentLink ?? 'https://www.9packsoftware/paymentsecurelink.com';

  useEffect(() => {
    if (visible) {
      RNQRGenerator.generate({ value: displayLink, height: 260, width: 260 })
        .then(({ uri }) => setQrUri(uri))
        .catch(() => {});
    }
  }, [visible, displayLink]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.sheet}>
          {/* Drag handle */}
          <View style={styles.handle} />

          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Incurred Expensed QR Code</Text>
            <Pressable onPress={onClose} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <CloseOverlay width={24} height={24} />
            </Pressable>
          </View>

          {/* Combined card */}
          <View style={styles.infoCard}>
            <InfoRow
              label="Work Order #"
              value={workOrderName ? `#${workOrderName}` : '—'}
            />
            <InfoRow
              label="Available Credit:"
              value={availableCredit ?? '$0'}
            />
            <InfoRow
              label="Balance Due:"
              value={balanceDue ?? '$0'}
            />
            <InfoRow
              label="Customer ID:"
              value={customerId ? `#${customerId}` : '—'}
            />

            <View style={styles.divider} />

            <View style={styles.qrWrapper}>
              <View style={styles.qrFrame}>
                {qrUri ? (
                  <Image
                    source={{ uri: qrUri }}
                    style={styles.qrImage}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.qrPlaceholder} />
                )}
              </View>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default IncurredExpensesQRModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingBottom: 36,
    width: '100%',
  },
  handle: {
    width: 44,
    height: 5,
    backgroundColor: Colors.gray4,
    borderRadius: 3,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  headerTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.MEDIUM,
    color: Colors.black,
    flex: 1,
    marginRight: 10,
  },
  infoCard: {
    marginHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 5,
    gap: 6,
  },
  infoLabel: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
  },
  infoValue: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALLSEMI,
    color: Colors.black3,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.gray5,
    marginVertical: 14,
  },
  qrWrapper: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  qrFrame: {
    borderWidth: 2,
    borderColor: Colors.gray4,
    borderRadius: 14,
    padding: 10,
    backgroundColor: Colors.white,
  },
  qrImage: {
    width: 240,
    height: 240,
  },
  qrPlaceholder: {
    width: 240,
    height: 240,
    backgroundColor: Colors.gray5,
    borderRadius: 6,
  },
});
