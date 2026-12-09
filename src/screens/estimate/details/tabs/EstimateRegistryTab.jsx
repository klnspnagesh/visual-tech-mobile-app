import React, {useCallback, useEffect, useRef, useState} from 'react';
import {ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {theme} from '../../../../theme';
import Colors from '../../../../utils/Colors';
import {scale} from '../../../../utils/Responsive';
import Strings from '../../../../utils/Strings';
import {APPLY_COLLECT_PAYMENTS, PARTSSCREEN, PDFCOMVIEW} from '../../../../utils/constants';
import CollectPaymentIcon from '../../../../assets/Images/InvoiceFilled.svg';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import {useRolePermission} from '../../../../utils/rolePermissions';
import {SubNavigation} from '../../../../navigation/SubNavigation';
import {
  getPartsLogoAsync,
  openCatalogItemDetails,
} from '../../../catalogs/catalogItemDetails';
import {NINE_PACK_LOGO} from '../../../../components/atoms/NinePackLogo';
import useEstimateStore from '../../store/useEstimateStore';
import useProposalStore, {toId as toProposalStoreId} from '../../store/useProposalStore';
import useEstimateCartStore from '../../store/useEstimateCartStore';
import {addCatalogSelectionToCart, loadProposals} from '../../data/proposalData';
import {generateEstimateProposalsPdf} from '../../proposals/EstimateProposalsPdf';
import {estimate_details_test_ids} from '../../../../utils/AutomationTestId';
import EstimateDetailProposalsSection from '../sections/EstimateDetailProposalsSection';
import EstimateDetailCartSection from '../sections/EstimateDetailCartSection';
import Walkthrough from '../../../../components/organisms/walkthrough/Walkthrough';
import {
  useWalkthroughScroller,
  useWalkthroughTarget,
} from '../../../../components/organisms/walkthrough/walkthroughRegistry';
import {
  ESTIMATE_REGISTRY_TOUR_ID,
  ESTIMATE_REGISTRY_WALKTHROUGH_STEPS,
} from '../EstimateRegistryWalkthrough';

const EMPTY_LIST = [];

/**
 * "Registry" tab of Estimate Details (Figma "Estimate Registry"): Proposals
 * and the Cart. The cart lists every line item of the estimate (each
 * proposal's plus its own). The cart's catalogs hand their picks back to
 * Estimate Details as route.params.catalogSelection; they are saved on the
 * estimate itself (outside any proposal) and the cart reloads.
 *
 * isActive: this tab is the open one; its page tour only runs then.
 */
const EstimateRegistryTab = ({estimateId, catalogSelection, navigation, isActive = false}) => {
  const sections = useProposalStore(
    state => state.proposalsByEstimateId[toProposalStoreId(estimateId)]?.sections ?? EMPTY_LIST,
  );
  const loadedCart = useEstimateCartStore(state => state.cartByEstimateId[String(estimateId)]);
  const cartEntries = loadedCart ?? EMPTY_LIST;
  const [loading, setLoading] = useState(false);
  // Parts search is priced for the estimate's customer.
  const estimate = useEstimateStore(state => state.estimatesById[String(estimateId)]);
  const customerId = estimate?.customer_id;
  const isConnected = useIsConnected();
  // const [partsLogo, setPartsLogo] = useState(DEFAULT_PART_IMAGE);
  const [partsLogo, setPartsLogo] = useState(NINE_PACK_LOGO);

  useEffect(() => {
    getPartsLogoAsync().then(setPartsLogo);
  }, []);

  // Once per estimate: local proposals at once, then the server's proposals and line
  // items together. Usually already running - Estimate Details starts it on open.
  useEffect(() => {
    let active = true;
    setLoading(true);
    loadProposals(estimateId).finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [estimateId]);

  // Take the hand-back once, then clear it so a remount cannot add it again.
  useEffect(() => {
    if (!catalogSelection) {
      return;
    }
    navigation.setParams({catalogSelection: undefined});
    addCatalogSelectionToCart(estimateId, catalogSelection).then(result => {
      if (!result.success) {
        Alert.alert('Cart not saved', result.message);
      }
    });
  }, [catalogSelection, estimateId, navigation]);

  const openNewSection = useCallback(
    () => navigation.navigate(Strings.ESTIMATE_EDIT_SECTIONS, {estimateId}),
    [navigation, estimateId],
  );

  const openSection = useCallback(
    sectionKey => navigation.navigate(Strings.ESTIMATE_EDIT_SECTIONS, {estimateId, sectionKey}),
    [navigation, estimateId],
  );

  // Figma "PDF" action on the Registry proposal card: that section alone as a PDF.
  const generateSectionPdf = useCallback(
    async sectionKey => {
      const section = sections.find(candidate => candidate.key === sectionKey);
      if (!section) {
        return;
      }
      const result = await generateEstimateProposalsPdf({estimateId, sections: [section]});
      if (!result?.success) {
        Alert.alert('Error', result?.reason || 'Failed to generate the proposal PDF.');
        return;
      }
      SubNavigation({
        to: PDFCOMVIEW,
        navigation,
        params: {
          fileName: result.data.name,
          filePath: result.data.path,
          title: section.name,
          action: 'view',
          estimateId,
        },
      });
    },
    [sections, estimateId, navigation],
  );

  // Opens on parts; the catalog's filters switch to labor. Without the parts
  // permission PartsScreen closes itself, so it opens on labor instead.
  const canViewParts = useRolePermission('parts.list.view');
  const canCreateProposalSection = useRolePermission('estimates.proposals.create');
  const openCatalog = useCallback(
    () =>
      navigation.navigate(canViewParts ? PARTSSCREEN : Strings.LABOR_CATALOG_SCREEN, {
        returnTo: Strings.ESTIMATE_DETAILS,
        custNo: customerId,
      }),
    [navigation, customerId, canViewParts],
  );

  // Same screen as the work order Registry's collect-payment button, with the
  // estimate standing in for the work order (no work order is linked to an
  // estimate yet).
  const openCollectPayment = useCallback(() => {
    const estimateNumber = estimate?.interface_number || estimate?.estimate_id || estimateId;
    navigation.navigate(APPLY_COLLECT_PAYMENTS, {
      woObject: {
        ...estimate,
        id: estimateNumber,
        interfacenumber: estimate?.interface_number,
      },
      customerName: estimate?.customer_name,
      custNo: estimate?.customer_id,
      interfacenumber: estimate?.interface_number,
      estimateId,
    });
  }, [navigation, estimate, estimateId]);

  const openCartItem = useCallback(
    entry => openCatalogItemDetails(navigation, entry.type, entry.item),
    [navigation],
  );

  // Page tour: this ScrollView, so the tour can scroll to the cart; the
  // proposals section here, the rest register in the sections.
  const scrollRef = useRef(null);
  const tourScrollYRef = useRef(0);
  useWalkthroughScroller(ESTIMATE_REGISTRY_TOUR_ID, scrollRef, tourScrollYRef);
  const proposalsTourRef = useWalkthroughTarget(ESTIMATE_REGISTRY_TOUR_ID, 'proposals');
  const handleScroll = useCallback(event => {
    tourScrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);
  const isFirstLoad = loading && !loadedCart && sections.length === 0;

  return (
    <>
    <ScrollView
      ref={scrollRef}
      onScroll={handleScroll}
      scrollEventThrottle={16}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled">
      {isFirstLoad ? (
        <ActivityIndicator
          style={styles.loader}
          color={Colors.blue7}
          testID={estimate_details_test_ids.registry_loading}
        />
      ) : null}
      {isConnected && (
        <View style={styles.paymentHeader}>
          <Text
            style={styles.paymentTitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}>
            $ Incurred Expenses
          </Text>
          <Pressable
            testID={estimate_details_test_ids.registry_collect_payment}
            accessible={true}
            accessibilityLabel={estimate_details_test_ids.registry_collect_payment}
            onPress={openCollectPayment}
            style={styles.paymentButton}>
            <CollectPaymentIcon width={theme.iconSize.base} height={theme.iconSize.base} />
          </Pressable>
        </View>
      )}
      <View ref={proposalsTourRef} collapsable={false}>
        <EstimateDetailProposalsSection
          sections={sections}
          onAdd={canCreateProposalSection ? openNewSection : undefined}
          onEdit={openSection}
          onGeneratePdf={generateSectionPdf}
        />
      </View>
      <EstimateDetailCartSection
        entries={cartEntries}
        partsLogo={partsLogo}
        onOpenCatalog={openCatalog}
        onOpenItem={openCartItem}
      />
    </ScrollView>
    <Walkthrough
      tourId={ESTIMATE_REGISTRY_TOUR_ID}
      steps={ESTIMATE_REGISTRY_WALKTHROUGH_STEPS}
      ready={!isFirstLoad}
      enabled={isActive}
    />
    </>
  );
};

export default React.memo(EstimateRegistryTab);

const styles = StyleSheet.create({
  content: {
    gap: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.xs),
    paddingBottom: scale(theme.spacing.xxl),
  },
  loader: {
    paddingVertical: scale(theme.spacing.md),
  },
  paymentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: scale(theme.spacing.xs),
    paddingTop: scale(theme.spacing.xs),
  },
  paymentTitle: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.lg,
    color: Colors.black,
  },
  paymentButton: {
    borderWidth: 1,
    borderColor: Colors.TXTINPT,
    borderRadius: theme.radius.sm,
    padding: scale(theme.spacing.xs),
  },
});
