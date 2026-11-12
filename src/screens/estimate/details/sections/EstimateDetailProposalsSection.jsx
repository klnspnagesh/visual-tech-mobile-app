import React from 'react';
import {Image, Pressable, StyleSheet, Text, View} from 'react-native';
import {FormSection, FormSectionAddButton, formColors} from '../../../../components/form';
import {RegistryCategories} from '../../../../utils/Values';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import {theme} from '../../../../theme';
import {moderateScale, scale} from '../../../../utils/Responsive';
import textStyles from '../estimateDetails.styles';
import {formatMoney, sectionTotal} from '../../proposals/proposalTotals';
import {DEFAULT_SECTION_NAME} from '../../proposals/useProposalDraft';
import ProposalIcon from '../../../../assets/Images/ProposalMain.svg';
import PencilIcon from '../../../../assets/Images/PencilMain.svg';
import PdfIcon from '../../../../assets/Images/File.svg';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_REGISTRY_TOUR_ID} from '../EstimateRegistryWalkthrough';

const HIT_SLOP = {top: 8, bottom: 8, left: 8, right: 8};
const THUMBNAIL_SIZE = 28;
// Placeholder until proposals carry their own image (Figma "Thumbnail Image").
const PLACEHOLDER_THUMBNAIL = require('../../../../assets/Images/ProposalThumbnail.png');

/**
 * Figma "Estimate Proposals Mob": Proposals title with "+" (new section) and
 * one card per saved section with its total and an edit pencil.
 */
const EstimateDetailProposalsSection = ({sections = [], onAdd, onEdit, onGeneratePdf}) => {
  const addTourRef = useWalkthroughTarget(ESTIMATE_REGISTRY_TOUR_ID, 'addProposal');

  return (
  <FormSection
    title={RegistryCategories.PROPOSALS}
    Icon={ProposalIcon}
    collapsible={false}
    testID={estimate_details_test_ids.proposals_section}
    rightAccessory={
      onAdd ? (
        <View ref={addTourRef} collapsable={false}>
          <FormSectionAddButton
            onPress={onAdd}
            testID={estimate_details_test_ids.proposals_add_button}
          />
        </View>
      ) : null
    }>
    {sections.map(section => (
      <View key={section.key} style={styles.card}>
        <Image source={PLACEHOLDER_THUMBNAIL} style={styles.thumbnail} resizeMode="cover" />
        <Text style={[textStyles.text, textStyles.boldText, styles.name]} numberOfLines={1}>
          {section.name.trim() || DEFAULT_SECTION_NAME}
        </Text>
        <Text style={textStyles.text}>
          {'Total: '}
          <Text style={textStyles.boldText}>{formatMoney(sectionTotal(section))}</Text>
        </Text>
        <Pressable
          testID={estimate_details_test_ids.proposal_edit(section.key)}
          accessible={true}
          accessibilityLabel={estimate_details_test_ids.proposal_edit(section.key)}
          accessibilityRole="button"
          hitSlop={HIT_SLOP}
          onPress={() => onEdit(section.key)}>
          <PencilIcon width={theme.iconSize.base} height={theme.iconSize.base} />
        </Pressable>
        {/* Figma "PDF" action - generates this section's proposal as a PDF; hidden with nothing to put in it. */}
        {sectionTotal(section) !== 0 && (
          <Pressable
            testID={estimate_details_test_ids.proposal_pdf(section.key)}
            accessible={true}
            accessibilityLabel={estimate_details_test_ids.proposal_pdf(section.key)}
            accessibilityRole="button"
            hitSlop={HIT_SLOP}
            onPress={() => onGeneratePdf(section.key)}>
            <PdfIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          </Pressable>
        )}
      </View>
    ))}
  </FormSection>
  );
};

export default React.memo(EstimateDetailProposalsSection);

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    padding: scale(theme.spacing.sm),
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.base),
  },
  // Figma draws the image mirrored.
  thumbnail: {
    width: scale(THUMBNAIL_SIZE),
    height: scale(THUMBNAIL_SIZE),
    borderRadius: moderateScale(theme.radius.base),
    transform: [{scaleX: -1}],
  },
  // minWidth: at large text the total and pencil wrap below instead of squeezing the name.
  name: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: scale(100),
  },
});
