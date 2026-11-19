import React from 'react';
import {Modal, View, Pressable, StyleSheet, ScrollView} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import DynamicButton from '../../../components/DynamicButton';
import {WoAssignmentCard} from '../../../components/WoAssignmentsRow';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import ModalHeader from '../../../components/molecules/ModalHeader';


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
