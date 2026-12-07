import React from "react";
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
  TouchableWithoutFeedback,
} from "react-native";
import Icon from "react-native-vector-icons/Ionicons";
import Colors from "../../../utils/Colors";
import {theme} from '../../../theme';
import { labor_test_ids } from "../../../utils/AutomationTestId";
import { useRenamedText } from "../../../Hooks/usePageNames";

export const TYPE_OPTIONS = [
  { key: "time", label: "Time" },
  { key: "work_order", label: "Work Order #" },
  { key: "activities", label: "Activities" },
  // { key: "workflow", label: "Work Order Workflow" },
];

const LaborTimeSheetTypesModal = ({ visible, selectedType, anchorLayout, onSelect, onClose }) => {
  const rt = useRenamedText();
  const top = anchorLayout ? anchorLayout.y + anchorLayout.height + 4 : 130;
  const left = anchorLayout ? anchorLayout.x : 12;

  return (
    <Modal
      transparent
      animationType="fade"
      visible={visible}
      supportedOrientations={["portrait", "landscape"]}
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback
        testID={labor_test_ids.labor_types_modal_backdrop}
        accessible={true}
        accessibilityLabel={labor_test_ids.labor_types_modal_backdrop}
        onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.dropdown, { top, left }]}>
              {TYPE_OPTIONS.map((option, index) => {
                const isSelected = selectedType === option.key;
                const isLast = index === TYPE_OPTIONS.length - 1;
                return (
                  <Pressable
                    key={option.key}
                    testID={labor_test_ids.labor_types_modal_item(option.key)}
                    accessible={true}
                    accessibilityLabel={labor_test_ids.labor_types_modal_item(option.key)}
                    onPress={() => {
                      onSelect(option.key);
                      onClose();
                    }}
                    style={styles.optionRow}
                    android_ripple={{ color: "#e8f0fe" }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                      ]}
                    >
                      {rt(option.label)}
                    </Text>
                  
                  </Pressable>
                );
              })}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default LaborTimeSheetTypesModal;

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: Colors.modalbgColor,
  },
  dropdown: {
    position: "absolute",
    minWidth: 150,
    backgroundColor: "#fff",
    borderRadius: 10,
    elevation: 6,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    paddingVertical: 4,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
     paddingVertical: 10,
    paddingHorizontal: 16,
  },
  optionText: {
    fontSize: theme.fontSize.sm,
    color: "#333",
    fontFamily: theme.fontFamily.regular,
  },
  optionTextSelected: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.blue7 || "#1a73e8",
  },
});
