import React from 'react';
import {Linking, Pressable, StyleSheet, Text, View} from 'react-native';
import {FormSection} from '../../../../components/form';
import {openMapWithDestination} from '../../../../components/molecules/MapUtil';
import {theme, useThemeColors} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import textStyles from '../estimateDetails.styles';
import ListIcon from '../../../../assets/Images/list.svg';
import {useEstimateChildren} from '../../data/estimateChildren';
import {useRolePermission} from '../../../../utils/rolePermissions';
import EstimateTagRow from '../../components/EstimateTagRow';
import EstimateMemoryBoardButton from '../../components/EstimateMemoryBoardButton';
import {useWalkthroughTarget} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {ESTIMATE_DETAILS_TOUR_ID} from '../EstimateDetailsWalkthrough';

/** One contact column: name, address (map), phone (dial), email (mail). */
const ContactColumn = ({contact, align, testPrefix}) => {
  const textAlign = align === 'right' ? styles.right : null;
  const themeColors = useThemeColors();
  const linkStyle = [textStyles.link, {color: themeColors.link}, textAlign];
  return (
    <View style={[styles.column, align === 'right' && styles.columnRight]}>
      <Text style={[textStyles.text, textAlign]} numberOfLines={1}>
        {contact.customerName}
      </Text>
      {contact.address ? (
        <Pressable
          testID={`${testPrefix}_address`}
          accessible={true}
          accessibilityLabel={`${testPrefix}_address`}
          onPress={() => openMapWithDestination(contact.address)}>
          <Text style={linkStyle} numberOfLines={2}>
            {contact.address}
          </Text>
        </Pressable>
      ) : null}
      {contact.telephone ? (
        <Pressable
          testID={`${testPrefix}_phone`}
          accessible={true}
          accessibilityLabel={`${testPrefix}_phone`}
          onPress={() => Linking.openURL(`tel:${contact.telephone}`)}>
          <Text style={linkStyle} numberOfLines={1}>
            {contact.telephone}
          </Text>
        </Pressable>
      ) : null}
      {contact.email ? (
        <Pressable
          testID={`${testPrefix}_email`}
          accessible={true}
          accessibilityLabel={`${testPrefix}_email`}
          onPress={() => Linking.openURL(`mailto:${contact.email}`)}>
          <Text style={linkStyle} numberOfLines={1}>
            {contact.email}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );
};

/**
 * Figma "Info Drop Down" (Estimate / Details): site contact on the left,
 * billing on the right, then call type, status, tags and description.
 * The "M" icon is the estimate's memory board; tags are added / long-press deleted
 * with estimates.details.tags.create / .delete.
 */
const EstimateDetailInfoSection = ({row, details, navigation}) => {
  const canCreateTag = useRolePermission('estimates.details.tags.create');
  const canDeleteTag = useRolePermission('estimates.details.tags.delete');
  // Tags on the estimate (reference_type 110), from the cache the card filled
  const {tags} = useEstimateChildren(details.id);
  // Page tour (EstimateDetailsWalkthrough) targets.
  const infoTourRef = useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, 'info');
  const memoryBoardTourRef = useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, 'memoryBoard');
  const tagsTourRef = useWalkthroughTarget(ESTIMATE_DETAILS_TOUR_ID, 'tags');

  return (
    <FormSection
      title="Info"
      Icon={ListIcon}
      testID={estimate_details_test_ids.info_section}
      bodyStyle={styles.body}
      rightAccessory={
        <EstimateMemoryBoardButton
          row={row}
          navigation={navigation}
          testID={estimate_details_test_ids.memory_board}
          tourRef={memoryBoardTourRef}
        />
      }>
      <View ref={infoTourRef} collapsable={false} style={styles.columns}>
        <View style={styles.column}>
          <ContactColumn contact={details.site} testPrefix={estimate_details_test_ids.site} />
          <View style={{flex:1}}>
          {details.callType ? <Text style={textStyles.text}>{details.callType}</Text> : null}
          {details.status ? <Text style={textStyles.text}>{details.status}</Text> : null}
          </View>
        </View>
        <ContactColumn
          contact={details.billing}
          align="right"
          testPrefix={estimate_details_test_ids.billing}
        />
      </View>

      <View ref={tagsTourRef} collapsable={false}>
        <EstimateTagRow
          estimateId={details.id}
          tags={tags}
          navigation={navigation}
          canCreate={canCreateTag}
          canDelete={canDeleteTag}
          addTagTestID={estimate_details_test_ids.add_tag}
          instanceId={`estimate-details-${details.id}`}
        />
      </View>

      {details.description ? (
        <Text style={textStyles.text}>
          <Text style={textStyles.boldText}>Description: </Text>
          {details.description}
        </Text>
      ) : null}
    </FormSection>
  );
};

export default React.memo(EstimateDetailInfoSection);

const styles = StyleSheet.create({
  body: {
    paddingLeft: scale(theme.spacing.sm),
    paddingRight: scale(theme.spacing.xs),
  },
  columns: {
    flexDirection: 'row',
    gap: scale(theme.spacing.sm),
  },
  column: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    gap: scale(theme.spacing.xs),
  },
  columnRight: {
    alignItems: 'flex-end',
  },
  right: {
    textAlign: 'right',
  },
});
