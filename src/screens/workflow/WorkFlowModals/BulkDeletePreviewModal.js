import React from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import {theme} from '../../../theme';
import { ModalPositions, FlexProps } from '../../../utils/Values';
import { WINDOWWIDTH } from '../../../utils/constants';
import Colors from '../../../utils/Colors';
import { useFontSize } from '../../../components/FontSizeContext';
import DynamicButton from '../../../components/DynamicButton';
import { modal_test_ids, workflow_modal_test_ids } from '../../../utils/AutomationTestId';
import Strings from '../../../utils/Strings';
import { moderateScale } from '../../../utils/Responsive';
import DeleteIcon from '../../../assets/Images/Delete.svg';
import CloseMainIcon from '../../../assets/Images/CloseMain.svg';
import ModalHeader from '../../../components/molecules/ModalHeader';

const BulkDeletePreviewModal = ({ visible, workflows, onCancel, onConfirm }) => {
  const { fontSize } = useFontSize();

  return (
    <Modal
      animationType={ModalPositions.FADE}
      transparent
      visible={visible}
      supportedOrientations={['portrait', 'landscape']}
    >
      <Pressable
        testID={workflow_modal_test_ids.workflow_bulk_delete_backdrop}
        accessible={true}
        accessibilityLabel={workflow_modal_test_ids.workflow_bulk_delete_backdrop}
        style={styles.overlay} onPress={onCancel}>
        <TouchableWithoutFeedback>
          <View style={styles.container}>
            {/* <Text style={styles.title(fontSize)}>Delete Workflow</Text> */}
            {/* <View style={styles.header}> */}
              {/* <Text style={[styles.title(fontSize), styles.headerText]}> */}
                {/* Delete Workflow */}
              {/* </Text> */}
            {/* </View> */}
            <ModalHeader
              title="Delete Workflow"
              inset={16}
              radius={8}
              style={styles.modalHeaderBar}
            />
            <Text style={styles.subtitle(fontSize)}>
              {'Deleting: '}
              <Text style={styles.parentName(fontSize)}>
                {workflows[0]?.label || workflows[0]?.workflow_name || `Workflow ${workflows[0]?.work_order_workflow_id}`}
              </Text>
            </Text>
            <Text style={styles.linkedLabel(fontSize)}>
              {'The following linked workflow(s) will also be removed:'}
            </Text>
            <View style={styles.listWrapper}>
              <ScrollView style={styles.scrollView} nestedScrollEnabled>
                {workflows.slice(1).map((wf, index) => (
                  <View
                    key={wf.work_order_workflow_id?.toString() || index.toString()}
                    style={styles.workflowRow}
                  >
                    <Text style={styles.bullet}>{'•'}</Text>
                    <Text style={styles.workflowName(fontSize)} numberOfLines={2}>
                      {wf.label || wf.workflow_name || `Workflow ${wf.work_order_workflow_id}`}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
            <View style={styles.buttons}>
              <DynamicButton
                testID={modal_test_ids.tag_cancel}
                title={Strings.CANCEL}
                Icon={CloseMainIcon}
                btnSizeValue={18}
                onPress={onCancel}
                style={styles.btn}
              />
              <DynamicButton
                testID={workflow_modal_test_ids.workflow_bulk_delete_confirm}
                accessible={true}
                accessibilityLabel={workflow_modal_test_ids.workflow_bulk_delete_confirm}
                title={Strings.DELETE}
                Icon={DeleteIcon}
                btnSizeValue={18}
                onPress={onConfirm}
                style={styles.btn}
              />
            </View>
          </View>
        </TouchableWithoutFeedback>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },
  container: {
    backgroundColor: Colors.white,
    borderRadius: 8,
    padding: 16,
    width: (WINDOWWIDTH * 90) / 100,
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  title: fontSize => ({
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
    // marginBottom: 8,
  }),
  // Red header bar, pulled out over the container's padding (padding 16) so it
  // runs edge to edge.
  header: {
    marginTop: -16,
    marginHorizontal: -16,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: 8,
    borderTopRightRadius: 8,
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  modalHeaderBar: {
    marginBottom: 10,
  },
  subtitle: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 10,
  }),
  parentName: fontSize => ({
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  }),
  linkedLabel: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 8,
  }),
  listWrapper: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    marginBottom: 16,
    paddingVertical: 6,
    paddingHorizontal: 8,
  },
  scrollView: {
    maxHeight: 180,
  },
  workflowRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  bullet: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginRight: 6,
    marginTop: 1,
  },
  workflowName: fontSize => ({
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    flex: 1,
  }),
  buttons: {
    flexDirection: FlexProps.DIRECTIONROW,
    flexWrap: 'wrap',
    rowGap: 8,
    justifyContent: 'space-between',
    marginTop: 10,
  },
  btn: {
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: Colors.gray4,
  },
});

export default BulkDeletePreviewModal;
