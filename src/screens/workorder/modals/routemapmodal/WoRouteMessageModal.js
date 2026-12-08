import React from 'react';
import {Modal, ScrollView, StyleSheet, Text, View} from 'react-native';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import DynamicButton from '../../../../components/DynamicButton';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {work_order_test_ids} from '../../../../utils/AutomationTestId';
import CloseMainIcon from '../../../../assets/Images/CloseMain.svg';

// What the Work Orders route has to say (load failure, no locations, abroad,
// stop cap, work orders left off). Shown only when message is non-empty.
const WoRouteMessageModal = ({message, onClose}) => (
  <Modal
    animationType="fade"
    supportedOrientations={['portrait', 'landscape']}
    transparent={true}
    visible={!!message}
    onRequestClose={onClose}>
    <View style={styles.backdrop}>
      <View style={styles.card}>
        <ModalHeader
          title={Strings.WO_ROUTE_TITLE}
          centerTitle
          titleStyle={styles.headerTitle}
          inset={{top: 20, horizontal: 18}}
          radius={15}
        />
        <ScrollView style={styles.body} contentContainerStyle={styles.bodyContent}>
          <Text testID={work_order_test_ids.wo_route_message} style={styles.message}>
            {message}
          </Text>
        </ScrollView>
        <DynamicButton
          title={Strings.WO_ROUTE_CLOSE}
          Icon={CloseMainIcon}
          testID={work_order_test_ids.wo_route_message_close}
          btnSizeValue={20}
          onPress={onClose}
        />
      </View>
    </View>
  </Modal>
);

export default React.memo(WoRouteMessageModal);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  card: {
    backgroundColor: Colors.white,
    width: '85%',
    maxHeight: '80%',
    paddingVertical: 20,
    paddingHorizontal: 18,
    borderRadius: 15,
  },
  headerTitle: {
    letterSpacing: theme.letterSpacing.wide,
  },
  body: {
    flexGrow: 0,
    marginTop: 8,
    marginBottom: 12,
  },
  bodyContent: {
    flexGrow: 1,
  },
  message: {
    fontSize: theme.fontSize.base,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.medium,
    color: Colors.gray1,
    textAlign: 'center',
  },
});
