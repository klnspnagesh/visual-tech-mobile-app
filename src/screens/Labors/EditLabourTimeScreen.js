import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  TextInput,
  ScrollView,
} from "react-native";
import DateTimePickerModal from "react-native-modal-datetime-picker";
import moment from "moment";
import Icon from "react-native-vector-icons/Ionicons";
import MaterialIcon from "react-native-vector-icons/MaterialIcons";

import Colors from "../../utils/Colors";
import {theme} from '../../theme';
import { labor_test_ids } from "../../utils/AutomationTestId";

export default function EditLabourTimeScreen({ route, navigation }) {
  const { item } = route?.params ?? {};

  const parseTime = (isoString) => {
    if (!isoString) return null;
    const date = new Date(isoString);
    const local = new Date();
    local.setHours(date.getUTCHours());
    local.setMinutes(date.getUTCMinutes());
    local.setSeconds(0);
    return local;
  };

  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [selectedActivity, setSelectedActivity] = useState(null);
  const [startTime, setStartTime] = useState(parseTime(item?.start_time));
  const [endTime, setEndTime] = useState(parseTime(item?.end_time));
  const [reason, setReason] = useState("");

  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null);

  const openPicker = useCallback((target) => {
    setPickerTarget(target);
    setPickerVisible(true);
  }, []);

  const handleConfirm = useCallback(
    (date) => {
      if (pickerTarget === "start") setStartTime(date);
      else setEndTime(date);
      setPickerVisible(false);
    },
    [pickerTarget]
  );

  const resetTime = useCallback((target) => {
    if (target === "start") setStartTime(parseTime(item?.start_time));
    else setEndTime(parseTime(item?.end_time));
  }, [item]);

  const formatTime = (date) =>
    date ? moment(date).format("h:mm A") : "-- : --";

  const pickerDate =
    pickerTarget === "start"
      ? startTime ?? new Date()
      : endTime ?? new Date();

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          testID={labor_test_ids.labor_edit_time_back}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_edit_time_back}
          onPress={navigation.goBack}
          style={styles.headerSide}>
          <Icon name="close" size={theme.iconSize.base} color={Colors.black} />
        </Pressable>

        <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>Edit Time Log</Text>

        <Pressable
          testID={labor_test_ids.labor_edit_time_save}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_edit_time_save}
          style={styles.headerSide}>
          <MaterialIcon name="save" size={theme.iconSize.px26} color={Colors.black} />
        </Pressable>
      </View>

      <View style={styles.divider} />

      <ScrollView
        contentContainerStyle={styles.body}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Workflow Dropdown */}
        <Pressable
          testID={labor_test_ids.labor_edit_time_workflow_dropdown}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_edit_time_workflow_dropdown}
          style={styles.dropdown}>
          <Text style={styles.dropdownText}>
            {selectedWorkflow ?? "Select a workflow"}
          </Text>
          <Icon name="chevron-down" size={theme.iconSize.sm} color="#555" />
        </Pressable>

        {/* Activity Dropdown */}
        <Pressable
          testID={labor_test_ids.labor_edit_time_activity_dropdown}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_edit_time_activity_dropdown}
          style={[styles.dropdown, { marginTop: 12 }]}>
          <Text style={styles.dropdownText}>
            {selectedActivity ?? "Select an activity"}
          </Text>
          <Icon name="chevron-down" size={theme.iconSize.sm} color="#555" />
        </Pressable>

        {/* Start / End Time Row */}
        <View style={styles.timeRow}>
          {/* Start Time */}
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Start Time</Text>
            <Pressable
              testID={labor_test_ids.labor_edit_time_start_box}
              accessible={true}
              accessibilityLabel={labor_test_ids.labor_edit_time_start_box}
              style={styles.timeBox}
              onPress={() => openPicker("start")}
            >
              <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{formatTime(startTime)}</Text>
              <Pressable
                testID={labor_test_ids.labor_edit_time_reset_start}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_edit_time_reset_start}
                onPress={() => resetTime("start")}
                hitSlop={8}>
                <Icon name="reload" size={theme.iconSize.px18} color="#555" />
              </Pressable>
            </Pressable>
          </View>

          {/* End Time */}
          <View style={[styles.timeBlock, { marginLeft: 12 }]}>
            <Text style={styles.timeLabel}>End Time</Text>
            <Pressable
              testID={labor_test_ids.labor_edit_time_end_box}
              accessible={true}
              accessibilityLabel={labor_test_ids.labor_edit_time_end_box}
              style={styles.timeBox}
              onPress={() => openPicker("end")}
            >
              <Text style={styles.timeValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>{formatTime(endTime)}</Text>
              <Pressable
                testID={labor_test_ids.labor_edit_time_reset_end}
                accessible={true}
                accessibilityLabel={labor_test_ids.labor_edit_time_reset_end}
                onPress={() => resetTime("end")}
                hitSlop={8}>
                <Icon name="reload" size={theme.iconSize.px18} color="#555" />
              </Pressable>
            </Pressable>
          </View>
        </View>

        {/* Reason Input */}
        <TextInput
          testID={labor_test_ids.labor_edit_time_reason_input}
          accessible={true}
          accessibilityLabel={labor_test_ids.labor_edit_time_reason_input}
          style={styles.reasonInput}
          placeholder="Share why you are making this change (optional)"
          placeholderTextColor="#aaa"
          multiline
          value={reason}
          onChangeText={setReason}
          textAlignVertical="top"
        />

        {/* Change Another Button */}
        <View style={styles.buttonRow}>
          <Pressable
            testID={labor_test_ids.labor_edit_time_change_another}
            accessible={true}
            accessibilityLabel={labor_test_ids.labor_edit_time_change_another}
            style={styles.changeBtn}>
            <Text style={styles.changeBtnText}>Change another</Text>
          </Pressable>
        </View>
      </ScrollView>

      <DateTimePickerModal
        isVisible={pickerVisible}
        mode="time"
        is24Hour={false}
        date={pickerDate}
        onConfirm={handleConfirm}
        onCancel={() => setPickerVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  header: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
  },

  headerSide: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: theme.fontSize.base,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    letterSpacing: 0.4,
  },

  divider: {
    height: 2,
    backgroundColor: Colors.blue7,
    marginBottom: 8,
  },

  body: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 32,
  },

  dropdown: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    backgroundColor: "#fff",
  },

  dropdownText: {
    flexShrink: 1,
    fontSize: theme.fontSize.sm,
    color: "#888",
  },

  timeRow: {
    flexDirection: "row",
    marginTop: 20,
  },

  timeBlock: {
    flex: 1,
  },

  timeLabel: {
    fontSize: theme.fontSize.px13,
    fontWeight: "600",
    color: "#333",
    marginBottom: 6,
  },

  timeBox: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: "#fafafa",
  },

  timeValue: {
    flexShrink: 1,
    fontSize: theme.fontSize.sm,
    color: "#222",
    fontWeight: "500",
  },

  reasonInput: {
    marginTop: 20,
    borderWidth: 1,
    borderColor: "#ccc",
    borderRadius: 8,
    padding: 12,
    minHeight: 80,
    fontSize: theme.fontSize.sm,
    color: "#333",
    backgroundColor: "#fafafa",
  },

  buttonRow: {
    marginTop: 24,
    alignItems: "flex-end",
  },

  changeBtn: {
    backgroundColor: Colors.blue7,
    paddingVertical: 12,
    paddingHorizontal: 28,
    borderRadius: 24,
  },

  changeBtnText: {
    color: "#fff",
    fontSize: theme.fontSize.md,
    fontWeight: "600",
    letterSpacing: 0.3,
  },
});
