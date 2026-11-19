import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  useWindowDimensions,
  Pressable,
  FlatList,
} from 'react-native';
import {theme} from '../../../theme';
import { alignProps, JustifyContentProps } from '../../../utils/Values';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import Colors from '../../../utils/Colors';
import DynamicButton from '../../../components/DynamicButton';
import ModalHeader from '../../../components/molecules/ModalHeader';
import { MathTruncHandler } from '../../../components/MathTruncHandler';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import EqptIcon from '../../../assets/Images/equipment.svg';
import { scale,moderateScale,isTablet,responsiveFont } from '../../../utils/Responsive';
import Strings from '../../../utils/Strings';
import { useLoginDetailsStore } from '../../../store/globalStore';
import { equipment_test_ids } from '../../../utils/AutomationTestId';
const InfoRow = React.memo(({ label, value }) => {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value || '-'}</Text>
    </View>
  );
}, (prev, next) => prev.value === next.value);
const EquipInfoModal = ({
  handlecloseModal,
  handleModal,
  equipmentData,
  handleEquipNav,
  hideOpenButton = false,
}) => {
  const { width, height } = useWindowDimensions();
  const isLandscape = width > height;
  const btnSizeValue = 20;
  const [user, setUser] = useState('');
  useEffect(() => {
    const loadUser = async () => {
      const u = useLoginDetailsStore.getState()?.[Strings.TECH_NAME]
      setUser(u);
    };
    loadUser();
  }, []);

  const modalWidth = useMemo(() => {
    if (isLandscape) {
      return isTablet() ? width * 0.6 : width * 0.65;
    }
    return width * 0.95;
  }, [isLandscape, width]);

const modalHeight = useMemo(() => {
  if (isLandscape) {
    return height * 0.8;
  }
  return height * 0.45;
}, [isLandscape, height]);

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
          testID={equipment_test_ids.equipment_info_modal_backdrop}
          accessible={true}
          accessibilityLabel={equipment_test_ids.equipment_info_modal_backdrop}
          style={StyleSheet.absoluteFill}
          onPress={handlecloseModal}
        />
        <View style={styles.centeredView}>
          <View
            style={[
              styles.container,
              {
                width: modalWidth,
                height: modalHeight,
              },
            ]}
          >
            {/* HEADER */}
            <ModalHeader
              title={`${equipmentData?.equipment_type ?? ''} / ${equipmentData?.manufacturer_code ?? ''}`}
              onClose={handlecloseModal}
              closeTestID={equipment_test_ids.equipment_info_modal_close_icon}
              inset={0}
              radius={moderateScale(12)}
            />
            {/* <View style={styles.headerRow}> */}
            {/*   <Text numberOfLines={1} style={styles.headerText}> */}
            {/*     {equipmentData?.equipment_type} / {equipmentData?.manufacturer_code} */}
            {/*   </Text> */}

            {/*   <Pressable */}
            {/*     testID={equipment_test_ids.equipment_info_modal_close_icon} */}
            {/*     accessible={true} */}
            {/*     accessibilityLabel={equipment_test_ids.equipment_info_modal_close_icon} */}
            {/*     onPress={handlecloseModal} */}
            {/*     hitSlop={20}> */}
            {/*     <CloseIcon width={theme.iconSize.px26} height={theme.iconSize.px26} /> */}
            {/*   </Pressable> */}
            {/* </View> */}

            {/* SCROLLABLE BODY */}
            <View style={{ flex: 1 }}>
              <FlatList
                data={rows}
                keyExtractor={(_, i) => i.toString()}
                renderItem={({ item }) => (
                  <InfoRow label={item.label} value={item.value} />
                )}
                contentContainerStyle={{
                  paddingHorizontal: scale(10),
                  // paddingBottom: 10,
                }}
                showsVerticalScrollIndicator
                nestedScrollEnabled
                keyboardShouldPersistTaps="handled"
              />
            </View>

            {/* CREATED INFO */}
            <View style={styles.createdByStyle}>
              <Text style={styles.value}>
                Created by {user} at {time} on {date}
              </Text>
            </View>

            {/* FOOTER */}
            <View style={styles.footer}>
              <DynamicButton
                testID={equipment_test_ids.equipment_info_modal_close}
                title={'Close'}
                Icon={CloseMainIcon}
                btnSizeValue={btnSizeValue}
                onPress={handlecloseModal}
                style={{ container: styles.btn, text: styles.btnText }}
              />

              {!hideOpenButton && (
                <DynamicButton
                  testID={equipment_test_ids.equipment_info_modal_open}
                  title="Open"
                  Icon={EqptIcon}
                  btnSizeValue={btnSizeValue}
                  onPress={handleEquipNav}
                  style={{ container: styles.btn, text: styles.btnText }}
                />
              )}
            </View>

          </View>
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
    flexDirection: 'column',
  },

  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    // backgroundColor: Colors.modalHeaderBg,
  },

  headerText: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
    flexShrink: 1,
    color: '#000',
    // color: Colors.modalHeaderText,
  },
  row: {
    flexDirection: 'row',
    // marginBottom: scale(10),
    padding:scale(5),
    flexWrap: 'wrap',
  },
  label: {
    // grows past 40% at large text; the wrapping row drops the value below
    minWidth: '40%',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: '#000',
  },

  value: {
    fontSize: theme.fontSize.px13,
    fontFamily:
   theme.fontFamily.regular,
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
    fontSize: theme.fontSize.sm,
    fontFamily:
      theme.fontFamily.medium,
  },

});