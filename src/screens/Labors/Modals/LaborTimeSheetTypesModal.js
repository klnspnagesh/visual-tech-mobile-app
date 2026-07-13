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
import { FontsFamily } from "../../../utils/Values";

export const TYPE_OPTIONS = [
  { key: "time", label: "Time" },
  { key: "work_order", label: "Work Order #" },
  { key: "activities", label: "Activities" },
  // { key: "workflow", label: "Work Order Workflow" },
];

const LaborTimeSheetTypesModal = ({ visible, selectedType, anchorLayout, onSelect, onClose }) => {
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
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.dropdown, { top, left }]}>
              {TYPE_OPTIONS.map((option, index) => {
                const isSelected = selectedType === option.key;
                const isLast = index === TYPE_OPTIONS.length - 1;
                return (
                  <Pressable
                    key={option.key}
                    onPress={() => {
                      onSelect(option.key);
                      onClose();
                    }}
                    style={[styles.optionRow, !isLast && styles.separator]}
                    android_ripple={{ color: "#e8f0fe" }}
                  >
                    <Text
                      style={[
                        styles.optionText,
                        isSelected && styles.optionTextSelected,
                      ]}
                    >
                      {option.label}
                    </Text>
                    {isSelected && (
                      <Icon name="checkmark" size={16} color={Colors.blue7 || "#1a73e8"} />
                    )}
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
  },
  dropdown: {
    position: "absolute",
    width: 210,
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
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  separator: {
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  optionText: {
    fontSize: 14,
    color: "#333",
    fontFamily: FontsFamily.SOFIAPRO,
  },
  optionTextSelected: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.blue7 || "#1a73e8",
  },
});
