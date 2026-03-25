import React, { useEffect, useMemo, useState, useCallback } from 'react';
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
import { alignProps, FontsFamily, increaseIconSize, JustifyContentProps } from '../../../utils/Values';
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
import { scale,moderateScale,isTablet,responsiveFont } from '../../../utils/Responsive';
const InfoRow = React.memo(({ label, value }) => {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || '-'}</Text>
    </View>
  );
});
const EquipInfoModal = ({
  handlecloseModal,
  handleModal,
  equipmentData,
  handleEquipNav
}) => {   
  const { width, height } = useWindowDimensions();
  const orientation = HandleModeChange();
  const { iconSize } = useFontSize();
  const btnSizeValue = increaseIconSize(20, iconSize);
  const [user, setUser] = useState('');
  useEffect(() => {
    const loadUser = async () => {
      const u = await getUserFromStorageAsync(EMP_NAME);
      setUser(u);
    };
    loadUser();
  }, []);
const modalWidth = useMemo(() => {
  if (orientation === 'LANDSCAPE') {
    return isTablet() ? width * 0.45 : width * 0.65;
  }

  return width * 0.95;
}, [orientation, width]);



  const modalHeight = useMemo(() => {
    if (orientation === 'LANDSCAPE') {
      return height * 0.9;
    }
    return height * 0.8;
  }, [orientation, height]);



  const HEADER_HEIGHT = scale(40);
  const FOOTER_HEIGHT = scale(60);

  const contentMaxHeight = modalHeight - HEADER_HEIGHT - FOOTER_HEIGHT;
  const rows = useMemo(() => {
    return [
      {
        label: 'Equipment Id :',
        value: MathTruncHandler(
          equipmentData?.equipment_id
        ),
      },
      {
        label: 'Equipment Type :',
        value: equipmentData?.equipment_type,
      },
      {
        label: 'Location :',
        value: equipmentData?.location,
      },
      {
        label: 'Manufacturer :',
        value: equipmentData?.manufacturer_code,
      },
      {
        label: 'Model Number :',
        value: equipmentData?.model_number,
      },
      {
        label: 'Serial Number :',
        value: equipmentData?.serial_number,
      },
      {
        label: 'Warranty Date :',
        value: equipmentData?.warranty_date,
      },
      {
        label: 'Install Date :',
        value: equipmentData?.install_date,
      },
      {
        label: 'Description :',
        value: equipmentData?.note,
      },
    ];
  }, [equipmentData]);



  const formatDateTime = useCallback((iso) => {
    if (!iso) return {};

    const d = new Date(iso);

    const date = d.toLocaleDateString('en-GB');
    const time = d.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

    return { date, time };
  }, []);


  const { date, time } = formatDateTime(equipmentData?.created_date);


  return (
    <Modal
      animationType="fade"
      transparent
      visible={handleModal}
      supportedOrientations={[
        'portrait',
        'landscape',
      ]}
      onRequestClose={handlecloseModal}
    >
      <View style={styles.modalfirst}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={handlecloseModal}
        />
        <View style={styles.centeredView}>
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
              {/* HEADER */}
              <View style={{flexDirection:'row',justifyContent:'space-between',padding:10}}>
                <Text
                  numberOfLines={1}
                  style={styles.headerText}
                >
                  {equipmentData?.equipment_type}
                  {' / '}
                  {equipmentData?.manufacturer_code}
                </Text>
                <Pressable onPress={handlecloseModal}
                 hitSlop={20}>
                  <CloseIcon width={26} height={26} />
                </Pressable>
              </View>
              {/* BODY */}
              <ScrollView
                style={{ maxHeight: contentMaxHeight }}
                contentContainerStyle={styles.content}
                showsVerticalScrollIndicator
              >
                {rows.map((item, index) => (
                  <InfoRow key={index} label={item.label} value={item.value} />
                ))}
             
              </ScrollView>
              <View style={styles.createdByStyle}>
                <Text style={styles.value}>
                  Created by {user} at {time} on {date}
                </Text>
              </View>
              <View style={styles.footer}>
                <DynamicButton
                  title={'Cancel'}
                  Icon={CloseMainIcon}
                  btnSizeValue={btnSizeValue}
                  onPress={handlecloseModal}
                  style={{
                    container: styles.btn,
                    text: styles.btnText,
                  }}
                />
                <DynamicButton
                  title="Open"
                  Icon={EqptIcon}
                  btnSizeValue={btnSizeValue}
                  onPress={handleEquipNav }
                  style={{
                    container:
                      styles.btn,
                    text: styles.btnText,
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

  modalfirst: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
    zIndex: 999,
  },
  centeredView: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
  },
  container: {
    backgroundColor: '#fff',
    borderRadius: moderateScale(12),
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: scale(12),
  },
  headerText: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: 16,
    flexShrink: 1,
    color: '#000',
  },
  content: {
    paddingHorizontal: scale(15),
    paddingVertical: scale(5),
  },
  row: {
    flexDirection: 'row',
    marginBottom: scale(10),
    flexWrap: 'wrap',
  },
  label: {
    width: '45%',
    fontSize: 13,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: '#000',
  },

  value: {
    // width: '55%',
    fontSize: 13,
    fontFamily:
    FontsFamily.SOFIAPROREGULAR,
    color: '#333',
    letterSpacing:0.5
  },

  createdByStyle: {
    paddingHorizontal: scale(15),
    paddingVertical: scale(5),
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: scale(10),
    paddingBottom: scale(15),
  },

  btn: {
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: Colors.gray4,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },

  btnText: {
    fontSize: 14,
    fontFamily:
      FontsFamily.SOFIAPROMEDIUM,
  },

});