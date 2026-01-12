import React from 'react';
import {
  View,
  Text,
  Modal,
  ActivityIndicator,
  StyleSheet,
  Dimensions,
} from 'react-native';
import Loginstyles from '../screens/login/LoginStyles';
import {useFontSize} from '../components/FontSizeContext';
import Colors from './Colors';

const OverlayLoader = ({visible}) => {
  const {fontSize} = useFontSize();
  return (
    <Modal
      transparent={true}
      supportedOrientations={['portrait', 'landscape']}
      animationType="none"
      visible={visible}
      onRequestClose={() => {}}>
      <View style={styles.modalBackground}>
        {/* <View style={styles.activityIndicatorWrapper}>
          <ActivityIndicator
            animating={visible}
            size="small"
            color={Colors.loader}
          />
          <Text style={Loginstyles.loadingText(fontSize)}>Loading</Text>
        </View> */}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalBackground: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1000,
  },
  activityIndicatorWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-evenly',
    backgroundColor: '#FFFFFF',
    width: Dimensions.get('window').width * 0.4,
    height: Dimensions.get('window').height * 0.09,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.8,
    shadowRadius: 2,
    elevation: 4,
    padding: 20,
  },
});

export default OverlayLoader;
