import React, {useMemo} from 'react';
import {Pressable, Text, TouchableHighlight, View} from 'react-native';
import useEstimateStore from '../../store/useEstimateStore';
import {toEstimateCardModel} from './estimateCardModel';
import {useEstimateChildren} from '../../data/estimateChildren';
import {useRolePermission} from '../../../../utils/rolePermissions';
import styles, {ICON_HIT_SLOP} from './EstimateCard.styles';
import WoCardStatsIconsRow from '../../../workorder/workorder/WoCard/WoCardStatsIconsRow';
import Workorderstyles from '../../../workorder/workorder/WorkorderStyles';
import EstimateTagRow from '../../components/EstimateTagRow';
import EstimateMemoryBoardButton from '../../components/EstimateMemoryBoardButton';
import {openMapWithDestination} from '../../../../components/molecules/MapUtil';
import {estimate_card_test_ids} from '../../../../utils/AutomationTestId';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import Strings from '../../../../utils/Strings';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import UserIcon from '../../../../assets/Images/user.svg';
import LocationIcon from '../../../../assets/Images/location.svg';
import ShareIcon from '../../../../assets/Images/share.svg';
import CalendarIcon from '../../../../assets/Images/calendarFilled.svg';
import ChevronDownIcon from '../../../../assets/Images/ChevronDown.svg';

const ICON_SIZE = theme.iconSize.base;
const SMALL_ICON_SIZE = theme.iconSize.sm;

/**
 * Estimate list card, laid out like WoCard. Reads its row from
 * useEstimateStore by id so one estimate changing re-renders only its card.
 *
 * Tags and the workflow / equipment / media counts come from the estimate's
 * cache (data/estimateChildren), filled when the card first shows and shared
 * with Estimate Details; the memory board "M" and tags work as on WoCard
 * (EstimateMemoryBoardButton / EstimateTagRow). Contact, share and
 * assignments are display only until their data exists (ESTIMATE_CARD_PLACEHOLDERS).
 */
const EstimateCard = ({estimateId, navigation, openModal}) => {
  const row = useEstimateStore(state => state.estimatesById[estimateId]);
  const children = useEstimateChildren(estimateId);
  const card = useMemo(() => toEstimateCardModel(row, children), [row, children]);
  const canCreateTag = useRolePermission('estimates.list.tags.create');
  const canDeleteTag = useRolePermission('estimates.list.tags.delete');
  const canViewWorkflows = useRolePermission('estimates.details.tabs.workflows.view');
  const canViewMedia = useRolePermission('estimates.details.tabs.mediaCenter.view');
  const canViewContacts = useRolePermission('estimates.details.contacts.view');

  if (!row) {
    return null;
  }

  const navigateTo = (screen = Strings.DETAILS) =>
    SubNavigation({
      to: Strings.ESTIMATE_DETAILS,
      params: {estimateId, screen},
      navigation,
    });

  return (
    <View style={styles.card}>
      <TouchableHighlight
        testID={estimate_card_test_ids.card(estimateId)}
        // Not one accessibility element: the card holds its own buttons
        // (memory board, contact, location, tags, stats), which iOS would
        // otherwise hide from Appium.
        accessible={false}
        accessibilityLabel={estimate_card_test_ids.card(estimateId)}
        activeOpacity={0.6}
        underlayColor={Colors.tochableColor}
        // disabled={!onPress}
        onPress={() => navigateTo()}>
        <View style={styles.content}>
          <View style={styles.row}>
            {/* <Text style={styles.title} numberOfLines={1}>
              {card.title}
            </Text> */}
            <View style={styles.titleRow}>
              <Text
                testID={estimate_card_test_ids.name(estimateId)}
                accessible={true}
                accessibilityLabel={estimate_card_test_ids.name(estimateId)}
                style={styles.titleName}
                numberOfLines={1}
                ellipsizeMode="tail">
                {card.titleName}
              </Text>
              <Text
                testID={estimate_card_test_ids.number(estimateId)}
                accessible={true}
                accessibilityLabel={estimate_card_test_ids.number(estimateId)}
                style={styles.titleNumber}
                numberOfLines={1}
                ellipsizeMode="tail">
                {card.titleNumber}
              </Text>
            </View>
            {card.status ? (
              <View style={styles.statusPill}>
                <Text
                  style={styles.statusText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.5}>
                  {card.status}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.row}>
            <Text style={[Workorderstyles.customerText(), styles.flexText]} numberOfLines={2}>
              {card.customerName}
            </Text>
            <View style={styles.iconRow}>
              <EstimateMemoryBoardButton
                row={row}
                navigation={navigation}
                size={ICON_SIZE}
                hitSlop={ICON_HIT_SLOP}
                testID={estimate_card_test_ids.memory_board(estimateId)}
              />
              {/* Customer / primary contact popup, as on the work order card (Work Orders
                  list CustomerModal). No work order context: "See customer" opens the
                  customer on its own. */}
              <Pressable
                testID={estimate_card_test_ids.contact(estimateId)}
                accessible={true}
                accessibilityLabel={estimate_card_test_ids.contact(estimateId)}
                hitSlop={ICON_HIT_SLOP}
                disabled={!openModal || !canViewContacts || !row.customer_id}
                onPress={() =>
                  openModal('CUSTOMER', {
                    id: row.customer_id,
                    name: row.customer_name,
                    status: row.status,
                    interfacenumber: row.interface_number,
                    primaryContact: children.primaryContact ? [children.primaryContact] : [],
                  })
                }>
                <UserIcon
                  width={ICON_SIZE}
                  height={ICON_SIZE}
                  style={{color: canViewContacts && row.customer_id ? Colors.black : Colors.TXTINPT}}
                />
              </Pressable>
              <Pressable
                testID={estimate_card_test_ids.location(estimateId)}
                accessible={true}
                accessibilityLabel={estimate_card_test_ids.location(estimateId)}
                hitSlop={ICON_HIT_SLOP}
                disabled={!card.address}
                onPress={() => openMapWithDestination(card.address)}>
                <LocationIcon width={ICON_SIZE} height={ICON_SIZE} />
              </Pressable>
              <ShareIcon width={ICON_SIZE} height={ICON_SIZE} />
            </View>
          </View>

          {card.date ? (
            <Text style={[Workorderstyles.reqDate(), styles.line]}>
              {`${card.date.time} on ${card.date.day}`}
            </Text>
          ) : null}

          {card.address ? (
            <Text style={[Workorderstyles.reqDate(), styles.line]}>{card.address}</Text>
          ) : null}

          <EstimateTagRow
            estimateId={estimateId}
            tags={card.tags}
            navigation={navigation}
            canCreate={canCreateTag}
            canDelete={canDeleteTag}
            addTagTestID={estimate_card_test_ids.add_tag(estimateId)}
            instanceId={`estimate-${estimateId}`}
          />

          <View
            style={styles.stats}
            testID={estimate_card_test_ids.stats(estimateId)}
            accessibilityLabel={estimate_card_test_ids.stats(estimateId)}>
            <WoCardStatsIconsRow
              workflowCount={card.workflowCount}
              equipmentCount={card.equipmentCount}
              mediaCount={card.mediaCount}
              onWorkflowPress={canViewWorkflows ? () => navigateTo(Strings.WORKFLOW) : undefined}
              onMediaPress={canViewMedia ? () => navigateTo(Strings.MEDIACENTER2) : undefined}
              tabsLabelPrefix="estimates.details.tabs"
            />
          </View>

          {/* <View style={styles.assignmentRow}>
            <CalendarIcon width={SMALL_ICON_SIZE} height={SMALL_ICON_SIZE} />
            <Text style={styles.assignmentText}>{`Assignment (${card.assignmentCount})`}</Text>
            <ChevronDownIcon width={SMALL_ICON_SIZE} height={SMALL_ICON_SIZE} />
          </View> */}

          {card.description ? (
            <Text style={[Workorderstyles.reqDate(), styles.line]}>
              <Text style={Workorderstyles.woCardFieldLabel}>Description : </Text>
              {card.description}
            </Text>
          ) : null}
        </View>
      </TouchableHighlight>
    </View>
  );
};

export default React.memo(EstimateCard);
