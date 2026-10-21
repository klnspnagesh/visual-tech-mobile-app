import React, {useEffect, useRef} from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
} from '../../utils/Values';
import {useFontSize} from '../FontSizeContext';
import {textManagerModalValues} from '../../utils/constants';
import Strings from '../../utils/Strings';
import {isTablet, moderateScale, scale} from '../../utils/Responsive';

import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import SaveIcon from '../../assets/Images/save.svg';
import ArrowUpIcon from '../../assets/Images/ArrowUp.svg';
import ArrowDownIcon from '../../assets/Images/ArrowDown.svg';
import LogoIcon from '../../assets/Images/9PackLogo.svg';
import DynamicButton from '../DynamicButton';
import {settings_modal_test_ids} from '../../utils/AutomationTestId';

/**
 * Adjust Icon/Text - the app-wide size setting.
 *
 * The device's own text size sets the big jumps; this fine-tunes on top of
 * it. Each press moves the reference size by STEP_PX - half a pixel on a
 * phone, a whole one on a tablet - and everything else in the app moves by
 * the same ratio, so the layout keeps its proportions (src/theme/scaleConfig.js).
 *
 * Each section shows the size actually drawn as a percentage of the default,
 * device included, and says why: that it includes the device setting, or that
 * it is at the ceiling the app supports (MAX_TEXT_SCALE / MAX_ICON_SCALE),
 * where "Larger" is disabled rather than doing nothing.
 *
 * The change applies live and is written to storage immediately, so it
 * survives a restart or a crash; Cancel puts back whatever was set when the
 * modal opened. Note that this modal's own text and icons are scaled by the
 * same global wrappers as the rest of the app, which is what makes the "A"
 * and the logo below an accurate preview rather than a mock-up.
 */
const TextManagerModal = ({handlePswdModal, handleModal}) => {
  const {
    increaseFont,
    decreaseFont,
    increaseIcon,
    decreaseIcon,
    canIncreaseFont,
    canDecreaseFont,
    canIncreaseIcon,
    canDecreaseIcon,
    fontStep,
    iconStep,
    setSteps,
    resetSizes,
    textPercent,
    iconPercent,
    deviceTextPercent,
    textAtMax,
    iconAtMax,
  } = useFontSize();

  const sizeNote = atMax =>
    atMax
      ? null
      : deviceTextPercent !== 100
      ? textManagerModalValues.DeviceSizeNote(deviceTextPercent)
      : null;

  // What to fall back to if the user cancels. Captured on open, not on mount:
  // the modal stays mounted between visits.
  const openedWith = useRef({fontStep, iconStep});
  const wasVisible = useRef(false);

  useEffect(() => {
    if (handleModal && !wasVisible.current) {
      openedWith.current = {fontStep, iconStep};
    }
    wasVisible.current = handleModal;
  }, [handleModal, fontStep, iconStep]);

  const handleCancel = () => {
    setSteps(openedWith.current.fontStep, openedWith.current.iconStep);
    handlePswdModal();
  };

  const handleSaveButton = () => {
    handlePswdModal();
  };

  // useWindowDimensions re-renders on rotation, so the modal re-measures
  // itself in landscape instead of keeping the width it had at launch.
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;
  const tablet = isTablet();

  const containerWidth = tablet
    ? isLandscape
      ? '55%'
      : '70%'
    : isLandscape
    ? '70%'
    : '90%';

  const renderStepper = ({
    label,
    valuePercent,
    note,
    preview,
    onIncrease,
    onDecrease,
    canIncrease,
    canDecrease,
    increaseTestID,
    decreaseTestID,
  }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionLabel}>{label}</Text>
        <Text style={styles.valueText}>{`${valuePercent}%`}</Text>
      </View>

      <View style={styles.stepperRow}>
        <Pressable
          testID={increaseTestID}
          accessible={true}
          accessibilityLabel={increaseTestID}
          accessibilityRole="button"
          accessibilityState={{disabled: !canIncrease}}
          accessibilityHint={textManagerModalValues.IncreaseHint}
          style={[styles.stepButton, !canIncrease && styles.stepButtonDisabled]}
          disabled={!canIncrease}
          onPress={onIncrease}>
          {/* Control labels: one line, shrunk to fit beside the preview at a
              large size (never below their designed size), not broken mid-word. */}
          <Text
            style={styles.stepButtonText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {textManagerModalValues.Increase}
          </Text>
          <ArrowUpIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
        </Pressable>

        <View style={styles.previewBox}>{preview}</View>

        <Pressable
          testID={decreaseTestID}
          accessible={true}
          accessibilityLabel={decreaseTestID}
          accessibilityRole="button"
          accessibilityState={{disabled: !canDecrease}}
          accessibilityHint={textManagerModalValues.DecreaseHint}
          style={[styles.stepButton, !canDecrease && styles.stepButtonDisabled]}
          disabled={!canDecrease}
          onPress={onDecrease}>
          <Text
            style={styles.stepButtonText}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            {textManagerModalValues.Decrease}
          </Text>
          <ArrowDownIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
        </Pressable>
      </View>
      {!!note && <Text style={styles.noteText}>{note}</Text>}
    </View>
  );

  return (
    <Modal
      animationType={textManagerModalValues.Fade}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      onRequestClose={handleCancel}
      visible={handleModal}>
      <Pressable
        testID={settings_modal_test_ids.text_manager_modal_backdrop}
        accessible={true}
        accessibilityLabel={settings_modal_test_ids.text_manager_modal_backdrop}
        onPress={handleCancel}
        style={styles.backdrop}>
        <Pressable
          // Swallows taps inside the card so they do not dismiss the modal.
          onPress={() => {}}
          style={[styles.card, {width: containerWidth}]}>
          <View style={styles.headerView}>
            <Text style={styles.headerText}>
              {textManagerModalValues.HeaderText}
            </Text>
            <Pressable
              testID={settings_modal_test_ids.text_manager_modal_close}
              accessible={true}
              accessibilityLabel={settings_modal_test_ids.text_manager_modal_close}
              accessibilityRole="button"
              onPress={handleCancel}
              hitSlop={styles.hitSlop}>
              <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
            bounces={false}>
            {renderStepper({
              label: textManagerModalValues.SubTextHeader,
              valuePercent: textPercent,
              note: textAtMax
                ? textManagerModalValues.TextAtMaxNote
                : sizeNote(textAtMax),
              preview: <Text style={styles.previewLetter}>A</Text>,
              onIncrease: increaseFont,
              onDecrease: decreaseFont,
              canIncrease: canIncreaseFont,
              canDecrease: canDecreaseFont,
              increaseTestID: settings_modal_test_ids.text_manager_increase_font,
              decreaseTestID: settings_modal_test_ids.text_manager_decrease_font,
            })}

            {renderStepper({
              label: textManagerModalValues.SubIconHeader,
              valuePercent: iconPercent,
              note: iconAtMax
                ? textManagerModalValues.IconAtMaxNote
                : sizeNote(iconAtMax),
              preview: (
                <LogoIcon
                  width={theme.iconSize.base}
                  height={theme.iconSize.base}
                />
              ),
              onIncrease: increaseIcon,
              onDecrease: decreaseIcon,
              canIncrease: canIncreaseIcon,
              canDecrease: canDecreaseIcon,
              increaseTestID: settings_modal_test_ids.text_manager_increase_icon,
              decreaseTestID: settings_modal_test_ids.text_manager_decrease_icon,
            })}

            <Pressable
              testID={settings_modal_test_ids.text_manager_reset}
              accessible={true}
              accessibilityLabel={settings_modal_test_ids.text_manager_reset}
              accessibilityRole="button"
              style={styles.resetView}
              hitSlop={styles.hitSlop}
              onPress={resetSizes}>
              <Text style={styles.resetText}>{textManagerModalValues.Reset}</Text>
            </Pressable>
          </ScrollView>

          <View style={styles.footerView}>
            <DynamicButton
              testID={settings_modal_test_ids.text_manager_cancel_button}
              title={Strings.CANCEL}
              Icon={CloseMainIcon}
              btnSizeValue={theme.iconSize.sm}
              onPress={handleCancel}
            />
            <DynamicButton
              testID={settings_modal_test_ids.text_manager_save_button}
              title={Strings.SAVE}
              Icon={SaveIcon}
              btnSizeValue={theme.iconSize.sm}
              onPress={handleSaveButton}
            />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
};

export default TextManagerModal;

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
  },
  card: {
    backgroundColor: Colors.white,
    borderRadius: moderateScale(10),
    maxHeight: '85%',
    paddingHorizontal: scale(14),
    paddingVertical: scale(12),
  },
  headerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
    marginBottom: moderateScale(6),
  },
  headerText: {
    flex: 1,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.lg,
  },
  scrollContent: {
    paddingBottom: moderateScale(4),
  },
  section: {
    marginTop: moderateScale(10),
  },
  sectionHeader: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    alignItems: alignProps.ITEMSCENTER,
  },
  sectionLabel: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.wide,
    color: Colors.gray9,
    fontSize: theme.fontSize.md,
    paddingRight: scale(8),
  },
  valueText: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    fontSize: theme.fontSize.md,
  },
  noteText: {
    marginTop: moderateScale(6),
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray9,
    fontSize: theme.fontSize.xs,
  },
  stepperRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.SPACEBETWEEN,
    marginTop: moderateScale(8),
  },
  stepButton: {
    // Shrinks (label wraps) rather than pushing the row past the card.
    flexShrink: 1,
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    backgroundColor: Colors.inptContainerColor,
    // minHeight rather than height: the label inside grows with the setting
    // being adjusted, and a fixed box would clip it at the larger steps.
    minHeight: moderateScale(40),
    paddingHorizontal: scale(10),
    paddingVertical: scale(4),
    borderRadius: moderateScale(8),
    borderWidth: 1,
    borderColor: Colors.black,
    gap: moderateScale(6),
  },
  stepButtonDisabled: {
    opacity: 0.4,
  },
  stepButtonText: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: theme.letterSpacing.wider,
    fontSize: theme.fontSize.sm,
  },
  // The live sample of the current size: keeps its own width and the buttons
  // give way. As flex: 1 it only got what the buttons left - nothing once the
  // text was large, so the "A" and the logo shrank to a sliver.
  previewBox: {
    flexGrow: 1,
    flexShrink: 0,
    flexBasis: 'auto',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    paddingHorizontal: scale(6),
  },
  previewLetter: {
    color: Colors.black,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.lg,
  },
  resetView: {
    alignSelf: alignProps.FLEXEND,
    marginTop: moderateScale(12),
  },
  resetText: {
    color: Colors.black,
    textDecorationLine: 'underline',
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.md,
  },
  footerView: {
    flexDirection: FlexProps.DIRECTIONROW,
    justifyContent: JustifyContentProps.SPACEAROUND,
    alignItems: alignProps.ITEMSCENTER,
    marginTop: moderateScale(14),
  },
  hitSlop: {top: 10, bottom: 10, left: 10, right: 10},
});
