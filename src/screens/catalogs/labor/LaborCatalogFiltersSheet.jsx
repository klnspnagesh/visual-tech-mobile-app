import React, {useEffect, useMemo, useState} from 'react';
import {Modal, Pressable, ScrollView, StyleSheet, Text, View} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {FormTextInput, formColors, formTextStyles} from '../../../components/form';
import {CatalogTypeChips} from '../../../components/catalog';
import ModalHeader from '../../../components/molecules/ModalHeader';
import {theme} from '../../../theme';
import Colors from '../../../utils/Colors';
import {moderateScale, scale} from '../../../utils/Responsive';
import {labor_catalog_test_ids} from '../../../utils/AutomationTestId';
import {useRolePermission} from '../../../utils/rolePermissions';
import {CATALOG_TYPE, CATALOG_TYPES} from '../catalogTypes';
// import CloseIcon from '../../../assets/Images/HeaderClose.svg';
import SearchIcon from '../../../assets/Images/SearchMain.svg';

// const HIT_SLOP = {top: 12, bottom: 12, left: 12, right: 12};



/** typeFilterLabel: label of the service category field ("Labor Type" / "Type"). */
const fieldsOf = typeFilterLabel => [
  {key: 'search', label: 'Search'},
  {key: 'name', label: 'Name'},
  {key: 'description', label: 'Description'},
  {key: 'laborType', label: typeFilterLabel},
];

/**
 * Figma "Labors Catalog / Filters Sheet": switch catalog (Sort by) and the
 * search fields. Edits a local copy; `onApply` gets it on Search.
 * catalogType: the open catalog (selected chip) - labor or miscellaneous.
 */
const LaborCatalogFiltersSheet = ({
  visible,
  filters,
  catalogType = CATALOG_TYPE.LABOR,
  typeFilterLabel = 'Labor Type',
  onApply,
  onCatalogSelect,
  onClose,
}) => {
  const [draft, setDraft] = useState(filters);
  const fields = useMemo(() => fieldsOf(typeFilterLabel), [typeFilterLabel]);

  // No Parts chip for roles that can't open the parts catalog.
  const canViewParts = useRolePermission('parts.list.view');
  const catalogs = useMemo(
    () => CATALOG_TYPES.filter(catalog => catalog.type !== CATALOG_TYPE.PARTS || canViewParts),
    [canViewParts],
  );

  // Start from what is applied each time the sheet opens.
  useEffect(() => {
    if (visible) {
      setDraft(filters);
    }
  }, [visible, filters]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
        testID={labor_catalog_test_ids.filters_backdrop}
        accessible={true}
        accessibilityLabel={labor_catalog_test_ids.filters_backdrop}
      />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        {/* Grabber stays above the shared header bar (the bar starts below it). */}
        <View style={styles.grabber} />
        <ModalHeader
          title={
            <Text
              style={[formTextStyles.headerBold, styles.title, styles.modalHeaderTitle]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}>
              Catalog filters
            </Text>
          }
          onClose={onClose}
          closeTestID={labor_catalog_test_ids.filters_close}
          // Dark HeaderClose.svg is hard to see on the header bar; use the default close icon.
          // closeIcon={<CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} />}
          inset={{top: 0, horizontal: 0}}
          radius={0}
          style={styles.modalHeaderBar}
        />
        {/* Red header bar: wraps the grabber and title row so the red runs to
            the sheet's rounded top edge with no white strip above it. */}
        {/* <View style={styles.header}> */}
        {/*   <View style={styles.grabber} /> */}
        {/*   <View style={styles.titleRow}> */}
        {/*     <Text */}
        {/*       // style={[formTextStyles.headerBold, styles.title]} */}
        {/*       style={[formTextStyles.headerBold, styles.title, styles.headerText]} */}
        {/*       numberOfLines={1} */}
        {/*       adjustsFontSizeToFit */}
        {/*       minimumFontScale={0.5}> */}
        {/*       Catalog filters */}
        {/*     </Text> */}
        {/*     <Pressable */}
        {/*       testID={labor_catalog_test_ids.filters_close} */}
        {/*       accessible={true} */}
        {/*       accessibilityLabel={labor_catalog_test_ids.filters_close} */}
        {/*       accessibilityRole="button" */}
        {/*       hitSlop={HIT_SLOP} */}
        {/*       onPress={onClose}> */}
        {/*       <CloseIcon width={theme.iconSize.base} height={theme.iconSize.base} /> */}
        {/*     </Pressable> */}
        {/*   </View> */}
        {/* </View> */}

        <ScrollView keyboardShouldPersistTaps="handled">
          <View style={styles.sortBy}>
            <Text style={styles.sortByLabel}>Sort by</Text>
            <CatalogTypeChips
              catalogs={catalogs}
              selectedType={catalogType}
              onSelect={onCatalogSelect}
              testID={labor_catalog_test_ids.catalog_type}
            />
          </View>

          <View style={styles.fields}>
            {fields.map(field => (
              <View key={field.key} style={styles.field}>
                <Text style={styles.fieldLabel}>{field.label}</Text>
                <FormTextInput
                  value={draft[field.key]}
                  onChangeText={value => setDraft(prev => ({...prev, [field.key]: value}))}
                  placeholder="Input Value"
                  testID={labor_catalog_test_ids.filter_field(field.key)}
                />
              </View>
            ))}
          </View>
        </ScrollView>

        <View style={styles.bottom}>
          <Pressable
            testID={labor_catalog_test_ids.filters_apply}
            accessible={true}
            accessibilityLabel={labor_catalog_test_ids.filters_apply}
            accessibilityRole="button"
            onPress={() => onApply(draft)}
            style={({pressed}) => [styles.searchButton, pressed && styles.pressed]}>
            <Text style={styles.searchButtonText}>Search</Text>
            <SearchIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
          </Pressable>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

export default React.memo(LaborCatalogFiltersSheet);

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  sheet: {
    maxHeight: '85%',
    backgroundColor: Colors.white,
    borderTopLeftRadius: moderateScale(theme.radius.lg),
    borderTopRightRadius: moderateScale(theme.radius.lg),
  },
  grabber: {
    alignSelf: 'center',
    width: scale(36),
    height: scale(5),
    borderRadius: scale(2.5),
    marginTop: scale(theme.spacing.sm),
    backgroundColor: formColors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.sm),
  },
  title: {
    flexShrink: 1,
  },
  // Red header bar (grabber + title row); the sheet has no padding, so it
  // already runs edge to edge. Matches the sheet's top corner radius.
  header: {
    marginBottom: scale(theme.spacing.xs),
    // backgroundColor: Colors.modalHeaderBg,
    borderTopLeftRadius: moderateScale(theme.radius.lg),
    borderTopRightRadius: moderateScale(theme.radius.lg),
  },
  headerText: {
    // color: Colors.modalHeaderText,
  },
  // Shared ModalHeader below the grabber: small gap above, old spacing below.
  modalHeaderBar: {
    marginTop: scale(theme.spacing.xs),
    marginBottom: scale(theme.spacing.xs),
  },
  // The title is passed as a node (keeps adjustsFontSizeToFit), so it needs the
  // header text colour itself.
  modalHeaderTitle: {
    color: Colors.modalHeaderText,
  },
  sortBy: {
    gap: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.sm),
    paddingTop: scale(theme.spacing.xs),
    paddingBottom: scale(theme.spacing.md),
  },
  sortByLabel: {
    ...formTextStyles.sub,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
  },
  fields: {
    gap: scale(theme.spacing.sm),
    paddingHorizontal: scale(theme.spacing.sm),
    paddingBottom: scale(theme.spacing.sm),
  },
  field: {
    gap: scale(theme.spacing.xs),
  },
  fieldLabel: {
    ...formTextStyles.sub,
    color: Colors.black2,
  },
  bottom: {
    paddingHorizontal: scale(theme.spacing.sm),
    paddingTop: scale(theme.spacing.md),
    paddingBottom: scale(theme.spacing.sm),
    borderTopWidth: 1,
    borderTopColor: formColors.border,
  },
  searchButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: scale(theme.spacing.xs),
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.sm),
    borderWidth: 1,
    borderColor: formColors.border,
    borderRadius: moderateScale(theme.radius.base),
    backgroundColor: Colors.white,
  },
  pressed: {
    opacity: 0.6,
  },
  searchButtonText: {
    ...formTextStyles.sub,
    color: Colors.black3,
  },
});
