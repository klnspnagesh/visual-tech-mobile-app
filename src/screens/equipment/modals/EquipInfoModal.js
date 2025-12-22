import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
  useWindowDimensions,
  Pressable,
  ScrollView,
  Platform,
} from 'react-native';
import { FontsFamily, increaseIconSize } from '../../../utils/Values';
import { WorkFlowModalStyles } from '../../workflow/WorkFlowModals/WorkFlowModalStyles';
import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import Colors from '../../../utils/Colors';
import { HandleModeChange } from '../../../utils/OrientationChange';
import DynamicButton from '../../../components/DynamicButton';
import { useFontSize } from '../../../components/FontSizeContext';
import { EMP_NAME } from '../../../utils/constants';
import { getUserFromStorageAsync } from '../../../services/LocalStorage';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import EqptIcon from '../../../assets/Images/EqptOutline.svg';
const InfoRow = React.memo(({ label, value }) => (
  <View style={styles.row}>
    <Text style={styles.label}>{label}</Text>
    <Text style={styles.value}>{value || '-'}</Text>
  </View>
));
 
const EquipInfoModal = ({
  handlecloseModal,
  handleModal,
  equipmentData,
  handleEquipNav
}) => {   // empty array = run only once on mount
  const { width, height } = useWindowDimensions();
  const orientation = HandleModeChange();
  const { iconSize } = useFontSize();
  const btnSizeValue = increaseIconSize(20, iconSize);
const [user, setUser] = useState("");
 useEffect(() => {
  const loadUser = async () => {
    const user = await getUserFromStorageAsync(EMP_NAME);
     setUser(user);  
 
  };
 
  loadUser();
}, []);
  // Modal sizing
  const modalWidth = orientation === 'LANDSCAPE' ? width * 0.55 : width * 0.95;
  const modalHeight = orientation === 'LANDSCAPE' ? height * 0.85 : height * 0.75;
 
  // Header + footer estimated heights (tweak if your styles differ)
  const HEADER_HEIGHT = 50;
  const FOOTER_HEIGHT = 60; // accounts for buttons + padding
 
  const contentMaxHeight = modalHeight - HEADER_HEIGHT - FOOTER_HEIGHT;
 
  // Memoize rows for performance
  const rows = useMemo(() => [
    { label: 'Equipment Id :', value: MathTruncHandler(equipmentData?.equipment_id) },
    { label: 'Equipment Type :', value: equipmentData?.equipment_type },
    { label: 'Location :', value: equipmentData?.location },
    { label: 'Manufacturer :', value: equipmentData?.manufacturer_code },
    { label: 'Model Number :', value: equipmentData?.model_number },
    { label: 'Serial Number :', value: equipmentData?.serial_number },
    { label: 'Warranty Date :', value: equipmentData?.warranty_date },
    { label: 'Install Date :', value: equipmentData?.install_date },
    { label: 'Description :', value: equipmentData?.note },
  ], [equipmentData]);
 const formatDateTime = (isoString) => {
  if (!isoString) return "";

  const date = new Date(isoString);

  const optionsDate = { day: "2-digit", month: "2-digit", year: "numeric" };
  const optionsTime = { hour: "2-digit", minute: "2-digit", hour12: true };

  const formattedDate = date.toLocaleDateString("en-GB", optionsDate);  // DD/MM/YYYY
  const formattedTime = date.toLocaleTimeString("en-US", optionsTime); // 08:39 AM

  return { formattedDate, formattedTime };
};
const { formattedDate, formattedTime } = formatDateTime(equipmentData.created_date);

  return (
    <Modal
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      visible={handleModal}
      onRequestClose={handlecloseModal}
    >
      <View style={WorkFlowModalStyles.modalfirst}>
 
        {/* Close on outside press */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={handlecloseModal} activeOpacity={1}
        />
 
        <View style={WorkFlowModalStyles.centeredView}>
          <TouchableWithoutFeedback>
            <View
              behavior={Platform.select({ ios: 'padding', android: undefined })}
              style={[styles.container, { width: modalWidth, maxHeight: modalHeight }]}
            >
              {/* Header */}
              <View style={[styles.header, { height: HEADER_HEIGHT }]}>
                <Text numberOfLines={1} style={styles.headerText}>
                  {equipmentData?.equipment_type} / {equipmentData?.manufacturer_code}
                </Text>
                <Pressable onPress={handlecloseModal}   
                 hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}>
                  <CloseIcon width={28} height={28} />
                </Pressable>
              </View>
 
              {/* Scrollable Body */}
              <ScrollView
                style={{ maxHeight: contentMaxHeight }}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator={true}
              >
                {rows.map((item, index) => (
                  <InfoRow key={index} label={item.label} value={item.value} />
                ))}
             
              </ScrollView>
              <View style={styles.createdByStyle}>
                 <Text style={styles.value}>
                     Created by {user}  at {formattedTime} on {formattedDate}
                   </Text>
              </View>
 
 
              {/* Footer */}
              <View style={[styles.footer]}>
                <DynamicButton
                  title={'Cancel'}
                  Icon={CloseMainIcon}
                  btnSizeValue={btnSizeValue}
                  onPress={handlecloseModal}
                  style={{
                    container: styles.cancelButton,
                    text: styles.buttonText2,
                    icon: { marginLeft: 8 },
                  }}
                />
 
                <DynamicButton
                  title={'Open Equipment Page'}
                  btnSizeValue={btnSizeValue}
                    Icon={EqptIcon}
                  onPress={handleEquipNav }
                  style={{
                    container: styles.eqiupButton,
                    text: styles.buttonText2,
                    icon: { marginLeft: 8 },
                  }}
                />
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </View>
    </Modal>
  );
};
 
export default React.memo(EquipInfoModal);
 
const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 12,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 8,
    alignItems: 'center',
    paddingHorizontal: 10,
    borderBottomEndRadius: 0,
    borderBottomLeftRadius: 0
  },
  headerText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 20,
    color: 'black',
    flexShrink: 1,
  },
  content: {
    paddingHorizontal: 15,
  },
  row: {
    flexDirection: 'row',
    marginBottom: 10,
    flexWrap: 'wrap',
    width: '100%',
  },
  label: {
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: '#000',
    width: '45%',
  },
  value: {
    fontSize: 13,
    color: '#333',
    width: '55%',
    flexWrap: 'wrap',
    fontFamily:FontsFamily.SOFIAPROREGULAR,
    letterSpacing:0.5
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 10,
    columnGap: 12,
    flexWrap: 'wrap',
    marginBottom:15
  },
 
  cancelButton: {
    minWidth: 90,
    maxWidth: '30%',
    paddingHorizontal: 12,
    backgroundColor: Colors.white,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    flexDirection: 'row',
  },
  eqiupButton:{
    minWidth: 190,
    maxWidth: '60%',
    paddingHorizontal: 12,
    backgroundColor: Colors.white,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderColor: Colors.gray4,
    borderWidth: 1,
    borderBottomWidth: 3,
    flexDirection: 'row',
  },
 
  buttonText2: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 14,
    color: '#000',
  },
  createdByStyle:{ 
    width: '100%',
    alignItems: 'flex-end',
    paddingHorizontal: 10 
}
});
