import React from 'react';
// import {Modal, View, Text, Pressable, StyleSheet, ScrollView} from 'react-native';
import {Modal, View, Pressable, StyleSheet, ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
// import CloseIcon from '../../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import {WoAssignmentCard} from '../../../components/WoAssignmentsRow';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';

// Asks which assignment of a work order to open when it has more than one.
// The choice drives both the GetTechData download (technician + date) and the
// assignment the work order details screen opens on.
const GlobalSearchAssignmentPickerModal = ({visible, workOrder, assignments, onSelect, onClose}) => {
  const woNumber = workOrder?.interface_number || workOrder?.work_order_id;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      supportedOrientations={['portrait', 'landscape']}
      onRequestClose={onClose}>
      <SafeAreaView style={styles.backdrop}>
        <View style={styles.card}>
          <ModalHeader
            title="Select Assignment"
            subtitle={[workOrder?.name, woNumber && `#${woNumber}`].filter(Boolean).join(' · ')}
            onClose={onClose}
            closeTestID={global_search_test_ids.global_search_assignment_picker_close}
            inset={{top: 18, horizontal: 16}}
            radius={16}
          />
          {/* <View style={styles.header}> */}
            {/* <View style={styles.headerText}> */}
              {/* <Text style={styles.headerTitle}>Select Assignment</Text> */}
              {/* {!!(workOrder?.name || woNumber) && ( */}
                {/* <Text style={styles.headerSubtitle} numberOfLines={1}> */}
                  {/* {[workOrder?.name, woNumber && `#${woNumber}`].filter(Boolean).join(' · ')} */}
                {/* </Text> */}
              {/* )} */}
            {/* </View> */}
            {/* <Pressable */}
              {/* testID={global_search_test_ids.global_search_assignment_picker_close} */}
              {/* accessible={true} */}
              {/* accessibilityLabel={global_search_test_ids.global_search_assignment_picker_close} */}
              {/* onPress={onClose} */}
              {/* hitSlop={8}> */}
              {/* <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
            {/* </Pressable> */}
          {/* </View> */}

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.list}>
            {assignments?.map((assignment, i) => (
              <Pressable
                key={assignment?.assignment_id ?? i}
                testID={global_search_test_ids.global_search_assignment_picker_item(
                  assignment?.assignment_id ?? i,
                )}
                accessible={true}
                accessibilityLabel={global_search_test_ids.global_search_assignment_picker_item(
                  assignment?.assignment_id ?? i,
                )}
                onPress={() => onSelect(assignment)}
                style={({pressed}) => pressed && styles.pressed}>
                <WoAssignmentCard assignment={assignment} style={styles.assignmentCard} />
              </Pressable>
            ))}
          </ScrollView>

          <DynamicButton
            testID={global_search_test_ids.global_search_assignment_picker_cancel}
            title="Cancel"
            Icon={CloseMainIcon}
            onPress={onClose}
            style={styles.cancelBtn}
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: 16,
    width: '100%',
    maxWidth: 480,
    maxHeight: '85%',
    paddingVertical: 18,
    paddingHorizontal: 16,
    elevation: 12,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the card padding so the red bar runs edge to edge.
    marginTop: -18,
    marginHorizontal: -16,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
  },
  headerSubtitle: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.xs,
    color: Colors.gray3,
    // color: Colors.modalHeaderText,
    marginTop: 2,
  },
  list: {
    gap: 8,
    paddingBottom: 4,
  },
  assignmentCard: {
    maxWidth: '100%',
  },
  pressed: {
    opacity: 0.6,
  },
  cancelBtn: {
    marginTop: 16,
    width: '50%',
    alignSelf: 'center',
  },
});

export default GlobalSearchAssignmentPickerModal;
