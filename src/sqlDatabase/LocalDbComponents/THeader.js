import {
  StyleSheet,
  Text,
  View,
  Pressable,
  Modal,
  Animated,
  ScrollView,
  Dimensions,
  useWindowDimensions,
} from 'react-native';
import React, {useState, useRef, useEffect} from 'react';
import Colors from '../../utils/Colors';
import Icon from 'react-native-vector-icons/Ionicons';
import {theme} from '../../theme';
import {
  alignProps,
  FlexProps,
  JustifyContentProps,
} from '../../utils/Values';
import Strings from '../../utils/Strings';
import {dropdownOptions, NETWORKLOGS, ALL_LOGS} from '../../utils/constants';
import {useFontSize} from '../../components/FontSizeContext';
import { local_db_test_ids } from '../../utils/AutomationTestId';
import {useRolePermission} from '../../utils/rolePermissions';
import {ALL_LOGS_PERMISSION} from '../../screens/logs/AllLogsScreen';
import useIsConnected from '../../components/atoms/useIsConnected';

const DROPDOWN_WIDTH = 175;

// All Logs opens its own screen, like Network Logs. It is added here rather than
// to dropdownOptions, which DbTransaction reads by index.
const ALL_LOGS_OPTION = {key: 'all_logs', value: Strings.ALLLOGS};

const THeader = ({navigation, handleDropdownChange, selectedOption}) => {
  const {fontSize} = useFontSize();
  const {width: windowWidth} = useWindowDimensions();
  const dropdownButtonRef = useRef(null);
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [buttonTop, setButtonTop] = useState(0);
  // The button hugs its label at the right of the header, so the menu is
  // anchored to the button's right edge and may grow leftwards past it.
  const [buttonRight, setButtonRight] = useState(0);
  const [buttonWidth, setButtonWidth] = useState(DROPDOWN_WIDTH);
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  // Same key the All Logs screen and VTAPI's /activity-log check.
  const canViewAllLogs = useRolePermission(ALL_LOGS_PERMISSION);
  // All Logs is read from VTAPI only, so offline it is hidden, not shown failing.
  const isConnected = useIsConnected();
  // OLD: const menuOptions = canViewAllLogs ? [ALL_LOGS_OPTION, ...dropdownOptions] : dropdownOptions;
  const menuOptions =
    canViewAllLogs && isConnected ? [ALL_LOGS_OPTION, ...dropdownOptions] : dropdownOptions;

  const handleBackPress = () => {
    navigation.goBack();
  };

  const measureDropdownButton = () => {
    if (!dropdownButtonRef?.current) {
      return;
    }
    dropdownButtonRef.current.measureInWindow((px, py, width, height) => {
      if (!width || !height) {
        return;
      }
      setButtonTop(py + height + 2);
      const screenWidth = Dimensions.get('window').width;
      setButtonRight(Math.max(0, screenWidth - (px + width)));
      setButtonWidth(width);
    });
  };

  useEffect(() => {
    if (!dropdownVisible) {
      Animated.timing(overlayOpacity, {
        toValue: 0,
        duration: 150,
        useNativeDriver: true,
      }).start();
      return;
    }

    measureDropdownButton();

    Animated.timing(overlayOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [dropdownVisible, overlayOpacity]);

  const handleDropdownSelect = (item) => {
    setDropdownVisible(false);
    if (item.key === 'network_logs') {
      navigation.navigate(NETWORKLOGS);
      return;
    }
    if (item.key === ALL_LOGS_OPTION.key) {
      navigation.navigate(ALL_LOGS);
      return;
    }
    handleDropdownChange(item);
  };

  const selectedOptionLabel = selectedOption?.value || 'Select an Option';

  return (
    <View style={styles.container}>
      <View style={styles.container}>
        <View style={styles.headerContainer}>
          <Pressable
            testID={local_db_test_ids.t_header_back}
            accessible={true}
            accessibilityLabel={local_db_test_ids.t_header_back}
            onPress={handleBackPress} style={styles.backButton}>
            <Icon
              name={Strings.ARROWBACK}
              size={theme.iconSize.px25}
              color={Colors.shadow}
            />
          </Pressable>

          <View style={styles.titleContainer}>
            <Text style={styles.title(fontSize)}>Logs</Text>
          </View>

          <Pressable
            ref={dropdownButtonRef}
            testID={local_db_test_ids.t_header_dropdown_toggle}
            accessible={true}
            accessibilityLabel={local_db_test_ids.t_header_dropdown_toggle}
            onPress={() => setDropdownVisible(true)}
            style={styles.dropdown}
          >
            {/* A control label: one line, shrunk to fit the button at a large
                text size (never below its designed size) rather than cut off. */}
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
              style={styles.selectedTextStyle}>
              {selectedOptionLabel || 'Select an Option'}
            </Text>
            <Icon
              name="chevron-down"
              size={theme.iconSize.sm}
              color={Colors.black}
              style={styles.dropdownIcon}
            />
          </Pressable>
        </View>
      </View>

      <Modal
        transparent
        visible={dropdownVisible}
        animationType="none"
        supportedOrientations={['landscape', 'portrait']}
      >
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            styles.overlayStyle,
            {opacity: overlayOpacity},
          ]}
          onLayout={measureDropdownButton}
        >
          <Pressable
            testID={local_db_test_ids.t_header_dropdown_backdrop}
            accessible={true}
            accessibilityLabel={local_db_test_ids.t_header_dropdown_backdrop}
            style={StyleSheet.absoluteFill}
            onPress={() => setDropdownVisible(false)}
          />
          <View
            style={[
              styles.dropdownContainer,
              styles.dropdownPosition,
              {
                top: buttonTop,
                right: buttonRight,
                minWidth: buttonWidth,
                maxWidth: Math.max(buttonWidth, windowWidth - buttonRight - 8),
              },
            ]}
          >
            <ScrollView nestedScrollEnabled>
              {/* OLD: {dropdownOptions.map((item) => ( */}
              {menuOptions.map((item) => (
                <Pressable
                  key={item.key}
                  testID={local_db_test_ids.t_header_dropdown_item(item.key)}
                  accessible={true}
                  accessibilityLabel={local_db_test_ids.t_header_dropdown_item(item.key)}
                  onPress={() => handleDropdownSelect(item)}
                  style={[
                    styles.valueStyle,
                    selectedOption?.key === item.key && styles.selectedItem,
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText(fontSize),
                      selectedOption?.key === item.key && styles.selectedOptionText,
                    ]}
                  >
                    {item.value}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Animated.View>
      </Modal>

      <View style={styles.divider} />
    </View>
  );
};

export default THeader;

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  headerContainer: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    paddingHorizontal: 5,
    // Grows with the title and the dropdown instead of clipping them.
    minHeight: 40,
    columnGap: 8,
    backgroundColor: Colors.white,
  },
  backButton: {
    width: 40,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.FLEXSTART,
  },
  titleContainer: {
    left: 0,
    right: 0,
    alignItems: alignProps.ITEMSCENTER,
  },
  title: fontSize => ({
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: Colors.black,
  }),
  dropdown: {
    flexGrow: 0,
    flexShrink: 1,
    minWidth: 0,
    borderRadius: 7,
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderBottomWidth: 3,
    borderBottomColor: 'gray',
    alignItems: alignProps.SELFCENTER,
    marginTop: 5,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignSelf: alignProps.SELFCENTER,
    flexDirection: 'row',
    paddingHorizontal: 10,
    paddingVertical: 8,
    minHeight: 40,
  },
  dropdownIcon: {
    marginLeft: 8,
  },
  overlayStyle: {
    backgroundColor: 'rgba(0,0,0,0.2)',
  },
  dropdownContainer: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 6,
    padding: 5,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowOffset: {width: 0, height: 2},
    shadowRadius: 4,
    elevation: 6,
  },
  dropdownPosition: {
    position: 'absolute',
  },
  // Each option grows with its label - "Transactions Only" wraps at a large
  // text size instead of being clipped by a fixed 40.
  valueStyle: {
    minHeight: 40,
    paddingVertical: 6,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    paddingHorizontal: 10,
    borderRadius: 5,
    backgroundColor: 'white',
  },
  selectedItem: {
    backgroundColor: Colors.blue7,
  },
  optionText: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.medium,
    textAlign: 'center',
  }),
  selectedOptionText: {
    color: Colors.white,
    fontWeight: 'bold',
  },
  selectedTextStyle: {
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.medium,
    flexShrink: 1,
    textAlign: 'center',
  },
  placeholderStyle: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.medium,
    width: 'auto',
    alignItems: alignProps.ITEMSCENTER,
    marginHorizontal: theme.fontSize.md,
  }),
  inputSearchStyle: fontSize => ({
    height: 40,
    fontSize: theme.fontSize.base,
  }),
  iconStyle: {
    width: 30,
    height: 30,
    marginRight: 5,
  },
  divider: {
    marginTop: 5,
    width: '100%',
    height: 2,
    backgroundColor: Colors.blue7,
  },
});
