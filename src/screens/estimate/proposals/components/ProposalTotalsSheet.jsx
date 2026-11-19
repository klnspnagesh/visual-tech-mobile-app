import React from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {formColors, formStyles, formTextStyles} from '../../../../components/form';
import ModalHeader from '../../../../components/molecules/ModalHeader';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {moderateScale, scale} from '../../../../utils/Responsive';
import {estimate_edit_sections_test_ids} from '../../../../utils/AutomationTestId';
import textStyles from '../../details/estimateDetails.styles';
import {formatMoney} from '../proposalTotals';
import {DEFAULT_SECTION_NAME} from '../useProposalDraft';
// import CloseIcon from '../../../../assets/Images/HeaderClose.svg';

// const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};
const LABEL_WIDTH = 120;

const TotalRow = ({label, value, isStrong}) => (
  <View style={styles.totalRow}>
    <Text style={[textStyles.text, styles.label, isStrong && textStyles.boldText]}>{label}</Text>
    <Text style={[textStyles.text, styles.value, isStrong && textStyles.boldText]}>{value}</Text>
  </View>
);

/**
 * Figma "Total Breakdown" bottom sheet.
 * breakdown: totalsBreakdown(sections). Tax and discount codes come from the
 * server once the proposal API exists; until then they are shown as pending.
 */
const ProposalTotalsSheet = ({visible, breakdown, onClose}) => (
  <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
    <Pressable
      style={styles.backdrop}
      onPress={onClose}
      testID={estimate_edit_sections_test_ids.totals_backdrop}
      accessible={true}
      accessibilityLabel={estimate_edit_sections_test_ids.totals_backdrop}
    />
    <SafeAreaView edges={['bottom']} style={styles.sheet}>
      <View style={styles.handle} />
      <ModalHeader
        title={
          <Text
            style={[formTextStyles.headerBold, styles.title, styles.modalHeaderTitle]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            Total Breakdown
          </Text>
        }
        onClose={onClose}
        closeTestID={estimate_edit_sections_test_ids.totals_close}
        // Dark HeaderClose.svg is hard to see on the header bar; use the default close icon.
        // closeIcon={<CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} />}
        inset={{top: 0, horizontal: scale(theme.spacing.md)}}
        radius={0}
      />
      {/* <View style={styles.header}> */}
      {/*   <Text */}
      {/*     style={[formTextStyles.headerBold, styles.title]} */}
      {/*     numberOfLines={1} */}
      {/*     adjustsFontSizeToFit */}
      {/*     minimumFontScale={0.5}> */}
      {/*     Total Breakdown */}
      {/*   </Text> */}
      {/*   <Pressable */}
      {/*     testID={estimate_edit_sections_test_ids.totals_close} */}
      {/*     accessible={true} */}
      {/*     accessibilityLabel={estimate_edit_sections_test_ids.totals_close} */}
      {/*     accessibilityRole="button" */}
      {/*     hitSlop={HIT_SLOP} */}
      {/*     onPress={onClose}> */}
      {/*     <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
      {/*   </Pressable> */}
      {/* </View> */}

      <ScrollView contentContainerStyle={styles.content}>
        <TotalRow label="Total:" value={formatMoney(breakdown.total)} isStrong />
        {breakdown.byType.map(row => (
          <TotalRow key={row.type} label={`${row.label}:`} value={formatMoney(row.total)} />
        ))}
        <TotalRow label="Subtotal:" value={formatMoney(breakdown.subtotal)} />
        <TotalRow label="Tax:" value="—" />

        <View style={styles.discountRow}>
          <Text style={[textStyles.text, styles.label]}>Add Discount Code:</Text>
          <View style={[formStyles.fieldBox, formStyles.fieldBoxDisabled, styles.discountField]}>
            <TextInput
              editable={false}
              placeholder="Input Value"
              placeholderTextColor={formColors.placeholder}
              style={[formStyles.valueText, styles.input]}
              testID={estimate_edit_sections_test_ids.totals_discount_code_input}
              accessible={true}
              accessibilityLabel={estimate_edit_sections_test_ids.totals_discount_code_input}
            />
          </View>
        </View>
        <Text style={[textStyles.secondaryText, styles.note]}>
          Tax and discount codes are applied once the proposal is saved to the server.
        </Text>

        <Text style={[textStyles.secondaryText, styles.perSectionTitle]}>TOTALS PER SECTION</Text>
        {breakdown.perSection.map(section => (
          <View key={section.key} style={styles.sectionRow}>
            <Text style={[textStyles.text, textStyles.boldText, styles.sectionName]} numberOfLines={1}>
              {section.name.trim() || DEFAULT_SECTION_NAME}
            </Text>
            <Text style={textStyles.text}>{`Total: ${formatMoney(section.total)}`}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  </Modal>
);

export default React.memo(ProposalTotalsSheet);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  sheet: {
    maxHeight: '70%',
    backgroundColor: Colors.white,
    borderTopLeftRadius: moderateScale(theme.radius.base * 2),
    borderTopRightRadius: moderateScale(theme.radius.base * 2),
    paddingHorizontal: scale(theme.spacing.md),
  },
  handle: {
    alignSelf: 'center',
    width: scale(36),
    height: scale(4),
    borderRadius: scale(2),
    marginVertical: scale(theme.spacing.sm),
    backgroundColor: formColors.border,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    // paddingBottom: scale(theme.spacing.sm),
    // backgroundColor: Colors.modalHeaderBg,
    // paddingHorizontal: 8,
    // Cancel the sheet padding so the red bar runs edge to edge (stays below the handle).
    marginHorizontal: -scale(theme.spacing.md),
    marginBottom: scale(8),
    paddingHorizontal: scale(12),
    paddingVertical: scale(8),
  },
  title: {
    flex: 1,
    // color: Colors.modalHeaderText,
  },
  // The title is passed to ModalHeader as a node (keeps adjustsFontSizeToFit),
  // so it needs the header text colour itself.
  modalHeaderTitle: {
    color: Colors.modalHeaderText,
  },
  content: {
    gap: scale(theme.spacing.xs),
    paddingBottom: scale(theme.spacing.xl),
  },
  totalRow: {
    flexDirection: 'row',
  },
  label: {
    width: scale(LABEL_WIDTH),
  },
  value: {
    flexShrink: 1,
  },
  discountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: scale(theme.spacing.xs),
  },
  discountField: {
    flex: 1,
  },
  input: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
  note: {
    opacity: 0.8,
  },
  perSectionTitle: {
    paddingTop: scale(theme.spacing.md),
    fontSize: theme.fontSize.xxs,
    letterSpacing: 0.5,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: scale(theme.spacing.xs),
  },
  sectionName: {
    flex: 1,
  },
});
