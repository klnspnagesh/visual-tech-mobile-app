import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {Alert, ScrollView, StyleSheet, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {usePreventRemove} from '@react-navigation/native';
import {FormScreenHeader} from '../../../components/form';
import ActionMenu, {ACTION_MENU_ENTRY} from '../../../components/molecules/ActionMenu';
import PartsCancelDiscardModal from '../../Parts/modal/PartsCancelDiscardModal';
import {CATALOG_TYPE} from '../../catalogs/catalogTypes';
import {openCatalogItemDetails} from '../../catalogs/catalogItemDetails';
import {theme, useThemeColors} from '../../../theme';
import Colors from '../../../utils/Colors';
import Strings from '../../../utils/Strings';
import {scale} from '../../../utils/Responsive';
import {scaleIconBox} from '../../../utils/Values';
import {useFontSize} from '../../../components/FontSizeContext';
import {estimate_edit_sections_test_ids} from '../../../utils/AutomationTestId';
import useProposalStore, {toId as toProposalStoreId} from '../store/useProposalStore';
import useEstimateStore from '../store/useEstimateStore';
import {LINE_ITEMS_FROM_CATALOG, lineItemsChanged, needsProposalSave} from '../store/proposalModel';
import {
  deleteProposalSection,
  loadEstimateLineItems,
  saveProposalSection,
} from '../data/proposalData';
import {PARTSSCREEN, PDFCOMVIEW} from '../../../utils/constants';
import {SubNavigation} from '../../../navigation/SubNavigation';
import {useRolePermission} from '../../../utils/rolePermissions';
import {generateEstimateProposalsPdf} from './EstimateProposalsPdf';
import useProposalDraft from './useProposalDraft';
import {PROPOSAL_ITEM_TYPE, PROPOSAL_ITEM_TYPES} from './proposalItemTypes';
import {estimateTotal, groupLineItemsByType, sectionTotal, totalsBreakdown} from './proposalTotals';
import ProposalAcceptBar from './components/ProposalAcceptBar';
import ProposalSectionChips from './components/ProposalSectionChips';
import ProposalSectionHeader from './components/ProposalSectionHeader';
import ProposalSectionSummary from './components/ProposalSectionSummary';
import ProposalItemGroup from './components/ProposalItemGroup';
import ProposalLineItemRow from './components/ProposalLineItemRow';
import ProposalTotalsSheet from './components/ProposalTotalsSheet';
import ProposalMediaStrip from './components/ProposalMediaStrip';
import ProposalMediaPicker from './components/ProposalMediaPicker';
import useProposalMedia from './useProposalMedia';
import menuStyles from './components/proposalMenu.styles';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {
  ESTIMATE_EDIT_SECTIONS_TOUR_ID,
  ESTIMATE_EDIT_SECTIONS_WALKTHROUGH_STEPS,
} from './EstimateEditSectionsWalkthrough';
// import AiChipIcon from '../../../assets/Images/AiChip.svg';
import FilterIcon from '../../../assets/Images/FilterAlt.svg';
import PlusIcon from '../../../assets/Images/PlusMain.svg';
import MediaIcon from '../../../assets/Images/BookFilled.svg';
import {renameText} from '../../../Hooks/usePageNames';

/** "Show as" in the chips' filter menu: one list, or grouped by item type. */
const LINE_VIEW = {MIXED: 'mixed', CATEGORIES: 'categories'};
const LEAVE = {SAVE: 'save', DISCARD: 'discard'};

const itemTypeOf = type => PROPOSAL_ITEM_TYPES.find(itemType => itemType.type === type);

/** Line item type -> the catalog it was picked from. */
const CATALOG_OF_ITEM_TYPE = {
  [PROPOSAL_ITEM_TYPE.LABOR]: CATALOG_TYPE.LABOR,
  [PROPOSAL_ITEM_TYPE.PART]: CATALOG_TYPE.PARTS,
  [PROPOSAL_ITEM_TYPE.MISC]: CATALOG_TYPE.MISC,
  [PROPOSAL_ITEM_TYPE.FLAT_RATE]: CATALOG_TYPE.FLAT_RATE,
};

// Add-items entries that are not wired up yet (Quick add flow) - listed so
// the menu matches design.
const NOT_WIRED_UP = () => {};

/**
 * Figma "Estimate Sections / Edit Sections" - create and edit proposal
 * sections (alternatives such as Good / Better / Add On) and their parts,
 * labor and miscellaneous lines.
 *
 * route.params: { estimateId, sectionKey? }
 *   sectionKey: open on that section (edit); without it a new section is added.
 * Save (online only) posts each new / changed section to the proposal API and
 * its line items to the line items API, deletes removed sections (with all their
 * line items), then
 * hands the draft to useProposalStore and reloads the Registry cart. The
 * optional / customer-view flags and Accept in Full stay in memory until the
 * backend stores them.
 */
const EstimateEditSectionsScreen = ({navigation, route}) => {
  const {estimateId, sectionKey, catalogSelection} = route?.params ?? {};
  const {iconSize} = useFontSize();
  const themeColors = useThemeColors();
  const saved = useMemo(
    () => useProposalStore.getState().proposalsByEstimateId[toProposalStoreId(estimateId)],
    [estimateId],
  );
  const {
    draft,
    selectedSection,
    addSection,
    selectSection,
    renameSection,
    removeSection,
    toggleOptional,
    toggleCustomerView,
    setAcceptInFull,
    addLineItems,
    updateLineItem,
    removeLineItem,
    applySavedSection,
  } = useProposalDraft({
    sections: saved?.sections ?? [],
    acceptInFull: saved?.acceptInFull ?? true,
    selectedKey: sectionKey,
    addNewSection: !sectionKey,
  });

  const [lineView, setLineView] = useState(LINE_VIEW.MIXED);
  const [showDetails, setShowDetails] = useState(true);
  const [isTotalsVisible, setIsTotalsVisible] = useState(false);
  const [blockedAction, setBlockedAction] = useState(null);
  const [leaveReason, setLeaveReason] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Page tour: the header here, the rest in components/Proposal* (inside this
  // ScrollView, which the tour scrolls to reach them).
  const scrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(ESTIMATE_EDIT_SECTIONS_TOUR_ID, scrollRef, tourScrollYRef);
  const headerTourRef = useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, 'header');
  const showAsTourRef = useWalkthroughTarget(ESTIMATE_EDIT_SECTIONS_TOUR_ID, 'showAs');
  const handleScroll = useCallback(event => {
    tourScrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);

  // Section that opened a catalog; its picks come back via route params.
  const catalogTargetKeyRef = useRef(null);
  const handledSelectionIdRef = useRef(null);

  // Sections as the server holds them (by key), starting from what this screen
  // opened with: Save sends the difference. Updated as each section saves, so
  // a retry after a failure only sends what is still missing.
  const savedByKeyRef = useRef(null);
  if (savedByKeyRef.current === null) {
    savedByKeyRef.current = new Map((saved?.sections ?? []).map(section => [section.key, section]));
  }

  useEffect(() => {
    if (!catalogSelection || catalogSelection.id === handledSelectionIdRef.current) {
      return;
    }
    handledSelectionIdRef.current = catalogSelection.id;
    const targetKey = catalogTargetKeyRef.current ?? draft.selectedKey;
    const toLineItem = LINE_ITEMS_FROM_CATALOG[catalogSelection.type];
    if (toLineItem && targetKey) {
      addLineItems(targetKey, catalogSelection.items.map(toLineItem));
    }
  }, [catalogSelection, draft.selectedKey, addLineItems]);

  // Parts search is priced for the estimate's customer.
  const customerId = useEstimateStore(state => state.estimatesById[String(estimateId)]?.customer_id);

  /** Opens a catalog that hands its picks back here (see catalogSelection). */
  const openCatalog = useCallback(
    routeName => {
      catalogTargetKeyRef.current = draft.selectedKey;
      navigation.navigate(routeName, {returnTo: Strings.ESTIMATE_EDIT_SECTIONS, custNo: customerId});
    },
    [navigation, draft.selectedKey, customerId],
  );
  const openLaborCatalog = useCallback(() => openCatalog(Strings.LABOR_CATALOG_SCREEN), [openCatalog]);
  const openMiscCatalog = useCallback(() => openCatalog(Strings.MISC_CATALOG_SCREEN), [openCatalog]);
  const openFlatRateCatalog = useCallback(
    () => openCatalog(Strings.FLAT_RATE_CATALOG_SCREEN),
    [openCatalog],
  );
  const openPartsCatalog = useCallback(() => openCatalog(PARTSSCREEN), [openCatalog]);
  // PartsScreen closes itself without this permission, so the entry is hidden
  // (as in the work order AddCartModal).
  const canViewParts = useRolePermission('parts.list.view');
  const canCreateProposalSection = useRolePermission('estimates.proposals.create');
  const canEditProposal = useRolePermission('estimates.proposals.edit');
  const canDeleteProposal = useRolePermission('estimates.proposals.delete');

  // Section media: attachments of the saved proposal (reference_type 111),
  // added through the shared attachment picker (ProposalMediaPicker).
  const proposalMedia = useProposalMedia(selectedSection?.proposalId);
  const [isMediaPickerVisible, setIsMediaPickerVisible] = useState(false);

  // Media hangs off the proposal, so a new section has to be saved first.
  const addMedia = useCallback(() => {
    if (!selectedSection) {
      return;
    }
    if (selectedSection.proposalId == null) {
      Alert.alert('Save the proposal first', 'Save this proposal before adding media to it.');
      return;
    }
    setIsMediaPickerVisible(true);
  }, [selectedSection]);

  // Figma add-items dropdown.
  const addItemsMenu = useMemo(
    () => [
      {key: 'quick', label: 'Quick add', Icon: PlusIcon, onPress: NOT_WIRED_UP},
      {key: 'quick-divider', type: ACTION_MENU_ENTRY.DIVIDER},
      {
        key: 'parts',
        label: renameText('Add part(s)'),
        Icon: itemTypeOf(PROPOSAL_ITEM_TYPE.PART).Icon,
        onPress: openPartsCatalog,
        visible: canViewParts,
      },
      {
        key: 'flat-rate',
        label: 'Add flat rate',
        Icon: itemTypeOf(PROPOSAL_ITEM_TYPE.FLAT_RATE).Icon,
        onPress: openFlatRateCatalog,
      },
      {key: 'labor', label: 'Add labor(s)', Icon: itemTypeOf(PROPOSAL_ITEM_TYPE.LABOR).Icon, onPress: openLaborCatalog},
      {
        key: 'misc',
        label: 'Add miscellaneous',
        Icon: itemTypeOf(PROPOSAL_ITEM_TYPE.MISC).Icon,
        onPress: openMiscCatalog,
      },
      {key: 'media-divider', type: ACTION_MENU_ENTRY.DIVIDER},
      {key: 'media', label: 'Add media', Icon: MediaIcon, onPress: addMedia},
    ],
    [openPartsCatalog, openFlatRateCatalog, openLaborCatalog, openMiscCatalog, canViewParts, addMedia],
  );

  // Figma "Show as" dropdown.
  const viewMenuItems = useMemo(
    () => [
      {key: 'show-as', type: ACTION_MENU_ENTRY.HEADER, label: 'SHOW AS'},
      {
        key: LINE_VIEW.MIXED,
        label: 'Mixed List',
        selected: lineView === LINE_VIEW.MIXED,
        onPress: () => setLineView(LINE_VIEW.MIXED),
      },
      {
        key: LINE_VIEW.CATEGORIES,
        label: 'Categories',
        selected: lineView === LINE_VIEW.CATEGORIES,
        onPress: () => setLineView(LINE_VIEW.CATEGORIES),
      },
      {key: 'details-divider', type: ACTION_MENU_ENTRY.DIVIDER},
      {
        key: 'details',
        label: showDetails ? 'Hide Details' : 'Show Details',
        selected: false,
        onPress: () => setShowDetails(prev => !prev),
      },
    ],
    [lineView, showDetails],
  );

  const confirmRemoveSection = useCallback(() => {
    if (!selectedSection) {
      return;
    }
    Alert.alert('Delete section', 'Remove this section and all its items?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Delete', style: 'destructive', onPress: () => removeSection(selectedSection.key)},
    ]);
  }, [selectedSection, removeSection]);

  // Figma "PDF" action: the full estimate (every proposal section) as a PDF.
  const handleGeneratePdf = useCallback(async () => {
    if (isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      const result = await generateEstimateProposalsPdf({
        estimateId,
        sections: draft.sections,
        groupByCategory: lineView === LINE_VIEW.CATEGORIES,
      });
      if (!result?.success) {
        Alert.alert('Error', result?.reason || renameText('Failed to generate the estimate PDF.'));
        return;
      }
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: result.data.name,
          filePath: result.data.path,
          title: renameText('Estimate Proposals'),
          action: 'view',
          estimateId,
        },
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  }, [isGeneratingPdf, estimateId, draft.sections, lineView, navigation]);

  // Unsaved changes: confirm before close / back / swipe discards them.
  usePreventRemove(draft.isDirty && !leaveReason, ({data}) => setBlockedAction(data.action));

  // One section at a time, in order: header and line items of each new /
  // changed one, then removed sections are deleted with their lines. A failure stops
  // there: what already saved keeps its server ids (savedByKeyRef), so saving
  // again only sends the rest.
  const handleSave = useCallback(async () => {
    const savedByKey = savedByKeyRef.current;
    const sections = [];
    const stop = message => {
      setIsSaving(false);
      Alert.alert('Save failed', message);
    };
    setIsSaving(true);
    for (const section of draft.sections) {
      const savedSection = savedByKey.get(section.key);
      if (!needsProposalSave(section, savedSection) && !lineItemsChanged(section, savedSection)) {
        sections.push(section);
        continue;
      }
      const result = await saveProposalSection(section, estimateId, savedSection);
      if (!result.success) {
        if (result.section) {
          // Part of it saved (e.g. a new header): keep its server id.
          applySavedSection(section.key, result.section);
          savedByKey.set(result.section.key, result.savedSection);
        }
        stop(result.message);
        return;
      }
      applySavedSection(section.key, result.section);
      savedByKey.delete(section.key);
      savedByKey.set(result.section.key, result.section);
      sections.push(result.section);
    }

    const draftKeys = new Set(sections.map(section => section.key));
    for (const removed of [...savedByKey.values()]) {
      if (removed.proposalId == null || draftKeys.has(removed.key)) {
        continue;
      }
      const result = await deleteProposalSection(removed);
      if (!result.success) {
        stop(result.message);
        return;
      }
      savedByKey.delete(removed.key);
    }

    useProposalStore.getState().saveProposal(estimateId, {acceptInFull: draft.acceptInFull, sections});
    // The cart lists every proposal's lines: refresh it in the background.
    loadEstimateLineItems(estimateId);
    setIsSaving(false);
    setLeaveReason(LEAVE.SAVE);
  }, [estimateId, draft.acceptInFull, draft.sections, applySavedSection]);

  // Leave only after preventRemove has switched off.
  useEffect(() => {
    if (leaveReason === LEAVE.DISCARD) {
      navigation.dispatch(blockedAction);
    } else if (leaveReason === LEAVE.SAVE) {
      navigation.goBack();
    }
  }, [leaveReason, blockedAction, navigation]);

  const total = useMemo(() => estimateTotal(draft.sections), [draft.sections]);
  const breakdown = useMemo(() => totalsBreakdown(draft.sections), [draft.sections]);
  // PDF icon: nothing to put in the PDF when Parts, Flat Rate, Labor and
  // Miscellaneous are all zero.
  const hasAnyLineItems = useMemo(
    () => breakdown.byType.some(({total: typeTotal}) => typeTotal !== 0),
    [breakdown],
  );
  const groups = useMemo(
    () => groupLineItemsByType(selectedSection?.lineItems),
    [selectedSection?.lineItems],
  );

  // Line menu "View Details": the catalog's own details page for the item.
  const openLineDetails = useCallback(
    lineItem => openCatalogItemDetails(navigation, CATALOG_OF_ITEM_TYPE[lineItem.type], lineItem.source),
    [navigation],
  );

  const renderLineItem = lineItem => (
    <ProposalLineItemRow
      key={lineItem.key}
      lineItem={lineItem}
      showDetails={showDetails}
      onChange={changes => updateLineItem(selectedSection.key, lineItem.key, changes)}
      onRemove={() => removeLineItem(selectedSection.key, lineItem.key)}
      onViewDetails={lineItem.source ? () => openLineDetails(lineItem) : undefined}
      canEdit={canEditProposal}
      canDelete={canDeleteProposal}
    />
  );

  return (
    // SafeAreaView is not a body-colour wrapper: painted here, or a dark body
    // leaves the screen white under body-coloured text.
    <SafeAreaView style={[styles.screen, {backgroundColor: themeColors.body}]} edges={['bottom']}>
      <View ref={headerTourRef} collapsable={false}>
        <FormScreenHeader
          title="Edit Proposals"
          onClose={() => navigation.goBack()}
          onSave={handleSave}
          saveDisabled={!draft.isDirty || isSaving}
          isSaving={isSaving}
          // Figma "AiChipIcon" - no AI action yet, shown as in the design.
          // leadingActions={<AiChipIcon width={theme.iconSize.base} height={theme.iconSize.base} />}
          actions={
            <View ref={showAsTourRef} collapsable={false}>
              <ActionMenu
                items={viewMenuItems}
                triggerStyle={styles.headerMenuTrigger(iconSize)}
                openTriggerStyle={menuStyles.openTrigger}
                itemLabelStyle={menuStyles.itemLabel}
                itemStyle={menuStyles.item}
                triggerTestID={estimate_edit_sections_test_ids.show_as}>
                <FilterIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
              </ActionMenu>
            </View>
          }
          closeTestID={estimate_edit_sections_test_ids.close_button}
          saveTestID={estimate_edit_sections_test_ids.save_button}
        />
      </View>

      <ScrollView
        ref={scrollRef}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled">
        <ProposalAcceptBar
          acceptInFull={draft.acceptInFull}
          onAcceptInFullChange={setAcceptInFull}
          total={total}
          onTotalPress={() => setIsTotalsVisible(true)}
        />

        <ProposalSectionChips
          sections={draft.sections}
          selectedKey={draft.selectedKey}
          onSelect={selectSection}
          onAdd={canCreateProposalSection ? () => addSection() : undefined}
        />

        {selectedSection ? (
          <View style={styles.section}>
            <ProposalSectionHeader
              name={selectedSection.name}
              onNameChange={name => renameSection(selectedSection.key, name)}
              canEdit={canEditProposal}
              canDelete={canDeleteProposal}
              isCustomerVisible={selectedSection.isCustomerVisible !== false}
              onToggleCustomerView={() => toggleCustomerView(selectedSection.key)}
              addItemsMenu={addItemsMenu}
              onDelete={confirmRemoveSection}
              onGeneratePdf={handleGeneratePdf}
              showPdfAction={hasAnyLineItems}
            />
            <ProposalSectionSummary
              total={sectionTotal(selectedSection)}
              isOptional={selectedSection.isOptional}
              onToggleOptional={() => toggleOptional(selectedSection.key)}
              canEdit={canEditProposal}
            />
            {lineView === LINE_VIEW.CATEGORIES
              ? groups.map(group => (
                  <ProposalItemGroup
                    key={group.type}
                    Icon={group.Icon}
                    label={renameText(group.groupLabel)}
                    count={group.lineItems.length}
                    subtotal={group.subtotal}>
                    {group.lineItems.map(renderLineItem)}
                  </ProposalItemGroup>
                ))
              : selectedSection.lineItems.map(renderLineItem)}
            <ProposalMediaStrip media={proposalMedia.media} navigation={navigation} />
          </View>
        ) : null}
      </ScrollView>

      <ProposalMediaPicker
        visible={isMediaPickerVisible}
        onClose={() => setIsMediaPickerVisible(false)}
        proposalId={selectedSection?.proposalId}
        displayName={selectedSection?.name}
        navigation={navigation}
        onUploaded={proposalMedia.appendUploaded}
      />

      <ProposalTotalsSheet
        visible={isTotalsVisible}
        breakdown={breakdown}
        onClose={() => setIsTotalsVisible(false)}
      />

      {blockedAction && !leaveReason ? (
        <PartsCancelDiscardModal
          visible={true}
          onCancel={() => setBlockedAction(null)}
          onDiscard={() => setLeaveReason(LEAVE.DISCARD)}
        />
      ) : null}

      <Walkthrough
        tourId={ESTIMATE_EDIT_SECTIONS_TOUR_ID}
        steps={ESTIMATE_EDIT_SECTIONS_WALKTHROUGH_STEPS}
      />
    </SafeAreaView>
  );
};

export default EstimateEditSectionsScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingTop: scale(theme.spacing.md),
  },
  content: {
    gap: scale(theme.spacing.md),
    paddingHorizontal: scale(theme.spacing.xs),
    paddingBottom: scale(theme.spacing.xxl),
  },
  section: {
    gap: scale(theme.spacing.xs),
    paddingVertical: scale(theme.spacing.sm),
  },
  // Figma "Estimate Proposals Header / Filter Menu": 20 icon in a 24 round button.
  headerMenuTrigger: iconSize => ({
    width: scaleIconBox(theme.iconSize.base),
    height: scaleIconBox(theme.iconSize.base),
    alignItems: 'center',
    justifyContent: 'center',
  }),
});
