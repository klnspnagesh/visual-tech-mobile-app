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
import {ScaleLimit, ScaleLimitReset} from '../../theme/ScaleLimit';
import {useAppScaleStore} from '../../theme/scaleStore';
import {textManagerModalValues} from '../../utils/constants';
import Strings from '../../utils/Strings';
import {isTablet, moderateScale, scale} from '../../utils/Responsive';

// import CloseIcon from '../../assets/Images/CloseOverlay.svg';
import CloseMainIcon from '../../assets/Images/CloseMain.svg';
import SaveIcon from '../../assets/Images/save.svg';
import ArrowUpIcon from '../../assets/Images/ArrowUp.svg';
import ArrowDownIcon from '../../assets/Images/ArrowDown.svg';
import LogoIcon from '../../assets/Images/9PackLogo.svg';
import DynamicButton from '../DynamicButton';
import ModalHeader from '../molecules/ModalHeader';
import {settings_modal_test_ids} from '../../utils/AutomationTestId';

/**
 * Adjust Icon/Text - the app-wide size setting.
 *
 * The device's own text size is the starting point; this moves the app up or
 * down from it, whatever the device is set to. Each press moves the reference
 * size by STEP_PX - half a pixel on a phone, a whole one on a tablet - up to
 * STEP_RANGE_PX either way, and everything else in the app moves by the same
 * ratio, so the layout keeps its proportions (src/theme/scaleConfig.js).
 *
 * Each section shows the size actually drawn as a percentage of the default,
 * device included, and says why: that it starts from the device setting, or
 * that it is at the ceiling the app supports (MAX_TEXT_SCALE /
 * MAX_ICON_SCALE), where "Larger" is disabled rather than doing nothing.
 *
 * The change applies live and is written to storage immediately, so it
 * survives a restart or a crash; Cancel puts back whatever was set when the
 * modal opened. Note that this modal's own text and icons are scaled by the
 * same global wrappers as the rest of the app, which is what makes the "A"
 * and the logo below an accurate preview rather than a mock-up. The rest of
 * the modal holds still at the device size (ScaleLimit exact), so the buttons
 * do not move under a finger while the setting changes - only the questions,
 * the previews and the at-the-largest note follow it.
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
    deviceIconPercent,
    textAtMax,
    iconAtMax,
  } = useFontSize();

  // The device's own sizes: the modal is drawn at these whatever the in-app
  // step, so it holds still while the user presses Larger / Smaller.
  const deviceTextScale = useAppScaleStore(state => state.osTextScale);
  const deviceIconScale = useAppScaleStore(state => state.osIconScale);

  const sizeNote = devicePercent =>
    devicePercent !== 100
      ? textManagerModalValues.DeviceSizeNote(devicePercent)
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
    labelTestID,
    valuePercent,
    valueTestID,
    note,
    noteTestID,
    noteFollowsSize,
    preview,
    previewTestID,
    onIncrease,
    onDecrease,
    canIncrease,
    canDecrease,
    increaseTestID,
    decreaseTestID,
  }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        {/* The question shows the text size live, like the previews. */}
        <View style={styles.sectionLabelBox}>
          <ScaleLimitReset>
            <Text testID={labelTestID} style={styles.sectionLabel}>
              {label}
            </Text>
          </ScaleLimitReset>
        </View>
        {/* testID without a matching accessibilityLabel on these display
            texts: a screen reader should read the value, not the id. */}
        <Text testID={valueTestID} style={styles.valueText}>
          {`${valuePercent}%`}
        </Text>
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

        <View testID={previewTestID} style={styles.previewBox}>
          <ScaleLimitReset>{preview}</ScaleLimitReset>
        </View>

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
      {!!note &&
        (noteFollowsSize ? (
          <ScaleLimitReset>
            <Text testID={noteTestID} style={styles.noteText}>
              {note}
            </Text>
          </ScaleLimitReset>
        ) : (
          <Text testID={noteTestID} style={styles.noteText}>
            {note}
          </Text>
        ))}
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
        <ScaleLimit text={deviceTextScale} icon={deviceIconScale} exact>
        <Pressable
          testID={settings_modal_test_ids.text_manager_modal_card}
          // Not accessible itself: it only swallows taps inside the card so
          // they do not dismiss the modal. Accessible, it grouped the whole
          // card into one screen-reader element and hid the controls inside
          // from iOS automation.
          accessible={false}
          onPress={() => {}}
          style={[styles.card, {width: containerWidth}]}>
          <ModalHeader
            title={textManagerModalValues.HeaderText}
            titleTestID={settings_modal_test_ids.text_manager_title}
            onClose={handleCancel}
            closeTestID={settings_modal_test_ids.text_manager_modal_close}
            inset={{top: scale(12), horizontal: scale(14)}}
            radius={moderateScale(10)}
          />
          {/* <View style={styles.headerView}> */}
          {/*   <Text */}
          {/*     testID={settings_modal_test_ids.text_manager_title} */}
          {/*     style={styles.headerText}> */}
          {/*     {textManagerModalValues.HeaderText} */}
          {/*   </Text> */}
          {/*   <Pressable */}
          {/*     testID={settings_modal_test_ids.text_manager_modal_close} */}
          {/*     accessible={true} */}
          {/*     accessibilityLabel={settings_modal_test_ids.text_manager_modal_close} */}
          {/*     accessibilityRole="button" */}
          {/*     onPress={handleCancel} */}
          {/*     hitSlop={styles.hitSlop}> */}
          {/*     <CloseIcon width={theme.iconSize.sm} height={theme.iconSize.sm} /> */}
          {/*   </Pressable> */}
          {/* </View> */}

          <ScrollView
            contentContainerStyle={styles.scrollContent}
            // Visible, so a section scrolled out of view reads as more to see.
            showsVerticalScrollIndicator={true}
            persistentScrollbar={true}
            bounces={false}>
            {renderStepper({
              label: textManagerModalValues.SubTextHeader,
              labelTestID: settings_modal_test_ids.text_manager_text_label,
              valuePercent: textPercent,
              valueTestID: settings_modal_test_ids.text_manager_text_value,
              noteTestID: settings_modal_test_ids.text_manager_text_note,
              previewTestID: settings_modal_test_ids.text_manager_text_preview,
              note: textAtMax
                ? textManagerModalValues.TextAtMaxNote
                : sizeNote(deviceTextPercent),
              noteFollowsSize: textAtMax,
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
              labelTestID: settings_modal_test_ids.text_manager_icon_label,
              valuePercent: iconPercent,
              valueTestID: settings_modal_test_ids.text_manager_icon_value,
              noteTestID: settings_modal_test_ids.text_manager_icon_note,
              previewTestID: settings_modal_test_ids.text_manager_icon_preview,
              note: iconAtMax
                ? textManagerModalValues.IconAtMaxNote
                : deviceIconPercent !== 100
                ? textManagerModalValues.DeviceIconSizeNote(deviceIconPercent)
                : null,
              noteFollowsSize: iconAtMax,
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

          </ScrollView>

          {/* Outside the scroll view: at a large device text size the sections
              above fill the card, and a Reset at the end of the scroll was out
              of sight. */}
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
        </ScaleLimit>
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
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the card padding so the red bar runs edge to edge.
    marginTop: -scale(12),
    marginHorizontal: -scale(14),
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
    borderTopLeftRadius: moderateScale(10),
    borderTopRightRadius: moderateScale(10),
  },
  headerText: {
    flex: 1,
    letterSpacing: theme.letterSpacing.wide,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    // color: Colors.modalHeaderText,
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
  sectionLabelBox: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  sectionLabel: {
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
