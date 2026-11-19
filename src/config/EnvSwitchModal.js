import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableWithoutFeedback,
  Pressable,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setEnvironmentMode } from '../config/Environment';
import Colors from '../utils/Colors';
import {theme} from '../theme';
import { FlexProps, JustifyContentProps } from '../utils/Values';
// import CloseIcon from '../assets/Images/CloseOverlay.svg';
import ModalHeader from '../components/molecules/ModalHeader';
import Strings from '../utils/Strings';
import { VERSION } from '@env';
import { UseAppContext } from '../screens/AppContextLogin/LoginAppContext';
import { env_switch_modal_test_ids } from '../utils/AutomationTestId';

const MODES = [
  {
    key: 'production',
    title: 'Live Mode',
    desc: 'Intended for general users, optimized for reliable performance with prioritizing safety and standard operation.',
  },
  {
    key: 'staging',
    title: 'Staging Mode',
    desc: 'Testing environment that allows users to see and validate changes before release.',
  },
  {
    key: 'dev',
    title: 'Dev Mode',
    desc: 'For developers, provides more control over system behavior and performance.',
  },
];

const ModeSwitchModal = ({ visible, onClose, onSelectMode }) => {
  const [currentMode, setCurrentMode] = useState('production');
   const {handleResetAppContext} = UseAppContext()

  useEffect(() => {
    AsyncStorage.getItem('APP_MODE').then(mode => {
      setCurrentMode(mode || 'production');
    });
  }, [visible]);

  const handleModeChange = async (mode) => {
    await setEnvironmentMode(mode);
    setCurrentMode(mode);
    onSelectMode(mode)
    alert(`Switched to ${mode} mode`);
    handleResetAppContext()
    onClose();
  };

  const availableModes = MODES.filter(m => m.key !== currentMode);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <TouchableWithoutFeedback>
        <View style={styles.modalBackground}>
            <View style={styles.bottomSheet}>
              <ModalHeader
                title="Mode Switch"
                onClose={onClose}
                closeTestID={env_switch_modal_test_ids.env_switch_modal_close}
                inset={10}
                radius={20}
              />
              {/* <View style={styles.header}> */}
              {/*   <Text style={styles.title}>Mode Switch</Text> */}
              {/*   <Pressable */}
              {/*     testID={env_switch_modal_test_ids.env_switch_modal_close} */}
              {/*     accessible={true} */}
              {/*     accessibilityLabel={env_switch_modal_test_ids.env_switch_modal_close} */}
              {/*     onPress={onClose}> */}
              {/*     <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} style={{ color: Colors.black }} /> */}
              {/*   </Pressable> */}
              {/* </View> */}
                <View style={styles.envRow}>
                  {availableModes.map(env => (
                    <Pressable
                      key={env.key}
                      testID={env_switch_modal_test_ids.env_switch_modal_mode_card(env.key)}
                      accessible={true}
                      accessibilityLabel={env_switch_modal_test_ids.env_switch_modal_mode_card(env.key)}
                      style={styles.envCard}
                      onPress={() => handleModeChange(env.key)}
                    >
                      <Text style={styles.modeTitle}>{env.title}</Text>
                      <Text style={styles.modeDesc}>{env.desc}</Text>
                      <Text style={styles.versionText}>V{VERSION}</Text>
                    </Pressable>
                  ))}
                </View>
              <View style={{padding:5}}><Text style={styles.copyRight}>{Strings.COPYRIGHT}</Text></View>
            </View>
          </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: Colors.modalbgColor,
 
  },
  bottomSheet: {
    backgroundColor: Colors.white,
    padding: 10,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    elevation: 10,
  },
  header: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    padding:15,
    // backgroundColor: Colors.modalHeaderBg,
    // Cancel the bottomSheet padding so the red bar runs edge to edge.
    marginTop: -10,
    marginHorizontal: -10,
    marginBottom: 8,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  title: {
    fontSize: theme.fontSize.lg,
    fontFamily: theme.fontFamily.medium,
    color:Colors.black,
    // color: Colors.modalHeaderText,
  },
  envRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    backgroundColor: '#f2f2f2',
    padding: 10,
    borderRadius: 8,
  },
  envCard: {
    width: '49%',
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
  },
  modeTitle: {
    fontSize: theme.fontSize.px17,
    fontFamily: theme.fontFamily.medium,
    // marginBottom: 8,
    color:Colors.black,
    
  },
  modeDesc: {
    fontSize: theme.fontSize.px13,
    fontFamily: theme.fontFamily.regular,
    color: '#444',
    marginBottom: 10,
  },
  versionText: {
    fontSize: theme.fontSize.xs,
    textAlign: 'center',
    marginTop: 10,
    color: Colors.black,
    fontFamily:theme.fontFamily.regular
  },
  copyRight:{
    textAlign:'center',
    fontSize:theme.fontSize.px13,
    fontFamily:theme.fontFamily.regular
  }
});

export default ModeSwitchModal;