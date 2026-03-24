import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  Modal,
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
import EqptIcon from '../../../assets/Images/equipment.svg';
import { scale, moderateScale, isTablet } from '../../../utils/Responsive';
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

  // ✅ responsive modal size
  const modalWidth =
    orientation === "LANDSCAPE"
      ? isTablet()
        ? width * 0.8
        : width * 0.6
      : width * 0.95;

const modalHeight =
  orientation === "LANDSCAPE"
    ? height * 0.98
    : height * 0.85;

const HEADER_HEIGHT = scale(45);
const FOOTER_HEIGHT = scale(60);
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
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handlecloseModal} activeOpacity={1}
        />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.container,
                {
                  width: modalWidth,
                  maxHeight: modalHeight,
                },
              ]}
            >
            

              <View style={{ flexDirection: 'row', justifyContent: 'space-between', padding: 10 }}>
                <Text
                  numberOfLines={1}
                  style={styles.headerText}
                >
                  {equipmentData?.equipment_type}
                  {" / "}
                  {
                    equipmentData?.manufacturer_code
                  }
                </Text>

                <Pressable
                  onPress={handlecloseModal}
                  hitSlop={20}
                >
                  <CloseIcon
                    width={28}
                    height={28}
                  />
                </Pressable>
              </View>
 
              {/* Scrollable Body */}
              <ScrollView
                style={{
                  maxHeight:
                    contentMaxHeight,
                }}
                contentContainerStyle={
                  styles.content
                }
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
                  }}
                />
                <DynamicButton
                  title={"Open Equipment"
                  }
                  Icon={EqptIcon}
                  btnSizeValue={
                    btnSizeValue
                  }
                  onPress={handleEquipNav }
                  style={{
                    container: styles.eqiupButton,
                    text: styles.buttonText2,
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
    backgroundColor: "#fff",
    borderRadius: moderateScale(8),
    overflow: "hidden",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: scale(10),
  },

  headerText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 20,
    color: 'black',
    flexShrink: 1,
  },
  content: {
    paddingHorizontal: scale(15),
  },
  row: {
    flexDirection: "row",
    paddingVertical:scale(4),
    flexWrap: "wrap",
  },
  label: {
    fontSize: 14,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: '#000',
    width: '45%',
  },
  value: {
    fontSize: 13,
    fontFamily:FontsFamily.SOFIAPROREGULAR,
    color: "#333",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: scale(15),
    paddingHorizontal: scale(10),
    gap: 10,
    marginTop: 10
  },
 
  cancelButton: {
    flex: 1,
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderBottomWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
  eqiupButton:{
    flex: 1,
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderBottomWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
  },
 
  buttonText2: {
    fontSize:14,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },

  createdByStyle: {
    paddingHorizontal:
      scale(15),
    marginTop:
      scale(5),
  },
});