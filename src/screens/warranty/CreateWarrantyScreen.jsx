import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import ArrowIcon from '../../assets/Images/arrow.svg';
import Colors from '../../utils/Colors';
import { FontsFamily } from '../../utils/Values';
import { dynamic_screen_header_test_ids } from '../../utils/AutomationTestId';

const CreateWarrantyScreen = ({ route, navigation }) => {
  const { sono, workorder_step_id } = route?.params ?? {};

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 20, bottom: 20, left: 20, right: 20 }}
          style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}
          testID={dynamic_screen_header_test_ids.back_button}
          accessible={true}
          accessibilityLabel={dynamic_screen_header_test_ids.back_button}
        >
          <ArrowIcon width={28} height={28} />
        </Pressable>
        <Text style={styles.headerTitle}>Create Warranty</Text>
        <View style={styles.headerRight} />
      </View>

      <View>
        <Text>akjhsdkjashsakjdh kjashkjdh</Text>
      </View>
    </View>

  );
};

export default CreateWarrantyScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  backButton: {
    padding: 5,
    marginLeft: 5,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  headerRight: {
    width: 38,
  },
});
