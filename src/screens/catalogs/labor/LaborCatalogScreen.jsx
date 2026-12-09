import React, {useCallback, useEffect, useState} from 'react';
import {ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {usePreventRemove} from '@react-navigation/native';
import {FormScreenHeader} from '../../../components/form';
import {
  CATALOG_VIEW_MODE,
  CatalogCartCount,
  CatalogFilterBar,
  catalogTextStyles,
  useCatalogSelection,
} from '../../../components/catalog';
import PartsCancelDiscardModal from '../../Parts/modal/PartsCancelDiscardModal';
import {theme, useThemeColors} from '../../../theme';
import Colors from '../../../utils/Colors';
import {scale} from '../../../utils/Responsive';
import {labor_catalog_test_ids} from '../../../utils/AutomationTestId';
import useLaborCatalog from './useLaborCatalog';
import LaborCatalogCard from './LaborCatalogCard';
import LaborCatalogTable from './LaborCatalogTable';
import LaborCatalogFiltersSheet from './LaborCatalogFiltersSheet';
import {serviceCatalogOfRoute, switchCatalog} from '../catalogTypes';
import Walkthrough from '../../../components/organisms/walkthrough/Walkthrough';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {LABOR_CATALOG_TOUR_ID, LABOR_CATALOG_WALKTHROUGH_STEPS} from './LaborCatalogWalkthrough';
import {renameText} from '../../../Hooks/usePageNames';

const LEAVE = {SAVE: 'save', DISCARD: 'discard'};

/**
 * Labor catalog (Figma "Labor Catalog / Row View" + "Table View"), also the
 * Miscellaneous Catalog: which one comes from the route name (SERVICE_CATALOGS).
 *
 * route.params.returnTo: screen to hand the picked items back to. On save it
 * receives params.catalogSelection = { type: CATALOG_TYPE.LABOR | MISC, id, items: [{ ...item, quantity }] }
 * (`id` changes on every save so the receiver can tell new picks apart).
 * Without returnTo, save just closes.
 */
const LaborCatalogScreen = ({navigation, route}) => {
  const themeColors = useThemeColors();
  const serviceCatalog = serviceCatalogOfRoute(route?.name);
  const returnTo = route?.params?.returnTo;
  const [viewMode, setViewMode] = useState(CATALOG_VIEW_MODE.ROW);
  // Blocked close/back action waiting on the discard modal.
  const [blockedAction, setBlockedAction] = useState(null);
  // Why the screen is closing: null, LEAVE.SAVE or LEAVE.DISCARD.
  const [leaveReason, setLeaveReason] = useState(null);

  const [isFiltersVisible, setIsFiltersVisible] = useState(false);

  // Page tour: header, cart count and filter bar; the card steps register in
  // LaborCatalogCard.
  const headerTourRef = useWalkthroughTarget(LABOR_CATALOG_TOUR_ID, 'header');
  const cartTourRef = useWalkthroughTarget(LABOR_CATALOG_TOUR_ID, 'cart');
  const filtersTourRef = useWalkthroughTarget(LABOR_CATALOG_TOUR_ID, 'filters');

  const catalog = useLaborCatalog(serviceCatalog);
  const {setFilters} = catalog;
  const {selectedItems, totalQuantity, quantityOf, add, increment, remove} = useCatalogSelection();

  // Unsaved picks: confirm before close / back / swipe discards them.
  usePreventRemove(selectedItems.length > 0 && !leaveReason, ({data}) =>
    setBlockedAction(data.action),
  );

  const handleSave = useCallback(() => setLeaveReason(LEAVE.SAVE), []);

  // Navigate only after preventRemove has switched off, so it is not intercepted.
  useEffect(() => {
    if (leaveReason === LEAVE.DISCARD) {
      navigation.dispatch(blockedAction);
      return;
    }
    if (leaveReason !== LEAVE.SAVE) {
      return;
    }
    if (!returnTo) {
      navigation.goBack();
      return;
    }
    navigation.popTo(
      returnTo,
      {
        catalogSelection: {
          type: serviceCatalog.type,
          id: Date.now(),
          items: selectedItems.map(({item, quantity}) => ({...item, quantity})),
        },
      },
      {merge: true},
    );
  }, [leaveReason, blockedAction, returnTo, navigation, selectedItems, serviceCatalog.type]);

  const applyFilters = useCallback(
    filters => {
      setFilters(filters);
      setIsFiltersVisible(false);
    },
    [setFilters],
  );

  // "Sort by" in the filters sheet: open another catalog for the same caller.
  const openOtherCatalog = useCallback(
    type => {
      setIsFiltersVisible(false);
      switchCatalog(navigation, type, route?.params);
    },
    [navigation, route?.params],
  );

  const openDetails = useCallback(
    item => navigation.navigate(serviceCatalog.detailsRoute, item),
    [navigation, serviceCatalog.detailsRoute],
  );

  const renderCard = useCallback(
    ({item}) => (
      <LaborCatalogCard
        item={item}
        quantity={quantityOf(item.id)}
        fields={serviceCatalog.fields}
        onAdd={add}
        onIncrement={increment}
        onRemove={remove}
        onOpenDetails={openDetails}
      />
    ),
    [quantityOf, add, increment, remove, openDetails, serviceCatalog.fields],
  );

  const emptyState = catalog.isLoading ? (
    <ActivityIndicator style={styles.loading} size="large" color={Colors.blue7} />
  ) : (
    <View style={styles.centered}>
      <Text style={catalogTextStyles.body}>{catalog.error || renameText(serviceCatalog.emptyText)}</Text>
      {catalog.error ? (
        <Pressable
          onPress={catalog.refresh}
          hitSlop={8}
          testID={labor_catalog_test_ids.retry_button}
          accessible={true}
          accessibilityLabel={labor_catalog_test_ids.retry_button}>
          <Text style={catalogTextStyles.link}>Retry</Text>
        </Pressable>
      ) : null}
    </View>
  );

  const endOfList =
    !catalog.hasMore && catalog.items.length > 0 ? (
      <Text style={[catalogTextStyles.body, styles.endOfList]}>End of list</Text>
    ) : null;

  return (
    // SafeAreaView is not a body-colour wrapper: painted here, or a dark body
    // leaves the screen white under body-coloured text.
    <SafeAreaView style={[styles.screen, {backgroundColor: themeColors.body}]} edges={['bottom']}>
      <View ref={headerTourRef} collapsable={false}>
        <FormScreenHeader
          title={serviceCatalog.title}
          onClose={() => navigation.goBack()}
          onSave={handleSave}
          saveDisabled={selectedItems.length === 0}
          actions={
            <View ref={cartTourRef} collapsable={false}>
              <CatalogCartCount count={totalQuantity} testID={labor_catalog_test_ids.cart_count} />
            </View>
          }
          closeTestID={labor_catalog_test_ids.close_button}
          saveTestID={labor_catalog_test_ids.save_button}
        />
      </View>

      <View style={styles.content}>
        <View ref={filtersTourRef} collapsable={false}>
          <CatalogFilterBar
            viewMode={viewMode}
            onViewModeChange={setViewMode}
            searchValue={catalog.filters.search}
            onSearchChange={catalog.setSearch}
            onFilterPress={() => setIsFiltersVisible(true)}
            testIDs={{
              rowView: labor_catalog_test_ids.row_view,
              tableView: labor_catalog_test_ids.table_view,
              search: labor_catalog_test_ids.search,
              filter: labor_catalog_test_ids.filter,
            }}
          />
        </View>

        {viewMode === CATALOG_VIEW_MODE.TABLE ? (
          <LaborCatalogTable
            items={catalog.items}
            fields={serviceCatalog.fields}
            nameLabel={renameText(serviceCatalog.nameLabel)}
            quantityOf={quantityOf}
            onAdd={add}
            onIncrement={increment}
            onRemove={remove}
            onOpenDetails={openDetails}
            onEndReached={catalog.loadMore}
            isLoadingMore={catalog.isLoadingMore}
            ListEmptyComponent={emptyState}
            ListFooterComponent={endOfList}
          />
        ) : (
          <FlatList
            data={catalog.items}
            keyExtractor={item => item.id}
            renderItem={renderCard}
            extraData={totalQuantity}
            onEndReached={catalog.loadMore}
            onEndReachedThreshold={0.4}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.list}
            ListEmptyComponent={emptyState}
            ListFooterComponent={
              catalog.isLoadingMore ? (
                <ActivityIndicator style={styles.loadingMore} color={Colors.blue7} />
              ) : (
                endOfList
              )
            }
          />
        )}
      </View>

      <LaborCatalogFiltersSheet
        visible={isFiltersVisible}
        filters={catalog.filters}
        catalogType={serviceCatalog.type}
        typeFilterLabel={serviceCatalog.typeFilterLabel}
        onApply={applyFilters}
        onCatalogSelect={openOtherCatalog}
        onClose={() => setIsFiltersVisible(false)}
      />

      {blockedAction && !leaveReason ? (
        <PartsCancelDiscardModal
          visible={true}
          onCancel={() => setBlockedAction(null)}
          onDiscard={() => setLeaveReason(LEAVE.DISCARD)}
        />
      ) : null}

      <Walkthrough
        tourId={LABOR_CATALOG_TOUR_ID}
        steps={LABOR_CATALOG_WALKTHROUGH_STEPS}
        ready={!catalog.isLoading}
      />
    </SafeAreaView>
  );
};

export default LaborCatalogScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
    paddingTop: scale(theme.spacing.md),
  },
  content: {
    flex: 1,
    paddingHorizontal: scale(theme.spacing.xs),
  },
  list: {
    flexGrow: 1,
    gap: scale(10),
    paddingBottom: scale(theme.spacing.xxl),
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    gap: scale(theme.spacing.sm),
    paddingTop: scale(theme.spacing.xl),
  },
  loading: {
    marginTop: scale(theme.spacing.xl),
  },
  loadingMore: {
    marginVertical: scale(theme.spacing.md),
  },
  endOfList: {
    textAlign: 'center',
    opacity: 0.8,
    paddingTop: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.xxl),
  },
});
