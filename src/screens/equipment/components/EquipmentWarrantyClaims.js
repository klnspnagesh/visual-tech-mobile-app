import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import moment from 'moment';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  FlexProps,
  JustifyContentProps,
  alignProps,
  scaleIconBox,
} from '../../../utils/Values';
import WarrantyIcon from '../../../assets/Images/ShieldCheckBlack.svg';
import EmptyListView from '../../../components/molecules/EmptyListView';
import Strings from '../../../utils/Strings';
import {useRenamedText} from '../../../Hooks/usePageNames';
import {equipment_test_ids} from '../../../utils/AutomationTestId';
import {parseWarrantyDetails} from '../../warranty/utils/WarrantyPayloads';

const formatClaimDate = date => {
  if (!date) return '';
  const parsed = moment(date);
  return parsed.isValid() ? parsed.format('MM/DD/YYYY') : '';
};

const getClaimStatus = claim =>
  parseWarrantyDetails(claim)?.status || (claim?.is_submitted ? 'Submitted' : 'Draft');

const CLAIM_DETAIL_ROWS = [
  // [
  //   {label: 'Model', getValue: claim => claim?.model_number},
  //   {label: 'Serial', getValue: claim => claim?.serial_number},
  // ],
  [{label: 'Vendor', getValue: claim => parseWarrantyDetails(claim)?.vendor || claim?.warranty_type}],
  [
    {
      label: 'Invoice',
      getValue: claim => parseWarrantyDetails(claim)?.submitter?.invoiceNumber,
    },
    {
      label: 'Authorization',
      getValue: claim => parseWarrantyDetails(claim)?.authorizationNumber,
    },
  ],
  [{label: 'Claim Type', getValue: claim => parseWarrantyDetails(claim)?.claimType}],
  [{label: 'Date', getValue: claim => formatClaimDate(claim?.created_date)}],
];

const getStatusPillColors = status => {
  const value = String(status || '').toUpperCase();
  if (value.includes('APPROVED') || value.includes('PAID') || value.includes('COMPLETE') || value.includes('SUBMITTED')) {
    return {background: Colors.cmptdStatusbg, text: Colors.cmptdStatustxt};
  }
  if (value.includes('DENIED') || value.includes('REJECTED')) {
    return {background: '#FDE3E3', text: Colors.red2};
  }
  if (value.includes('AWAITING') || value.includes('PENDING') || value.includes('PROCESSING') || value.includes('DRAFT')) {
    return {background: Colors.inprgsStatusbg, text: Colors.inprgsStatustxt};
  }
  return {background: Colors.searchbgColor, text: Colors.gray6};
};

const EquipmentWarrantyClaims = ({
  claimsList,
  claimsNotFound,
  isLoading = false,
  collapseStates,
  setCollapseState,
  iconSizeValue,
  fontSize,
  hideHeader = false,
  canAddClaim = false,
  onAddClaim,
  // (claim) => opens the claim; only claims saved with view_data can be opened.
  onPressClaim,
}) => {
  const claims = claimsList ?? [];
  const rt = useRenamedText();

  if (!isLoading && !claims.length && !claimsNotFound) return null;

  const isCollapsed = !hideHeader && collapseStates?.warranty;

  return (
    // OLD: <View style={{marginTop: 8}}> - with the header's own gap that doubled
    // the space above Warranty; kept for the header-less (workflow step) use.
    <View style={{marginTop: hideHeader ? 8 : 0}}>
      {!hideHeader && (
        <View
          style={{
            flexDirection: FlexProps.DIRECTIONROW,
            justifyContent: JustifyContentProps.SPACEBETWEEN,
            alignItems: alignProps.ITEMSCENTER,
          }}>
          <Pressable
            testID={equipment_test_ids.equipment_warranty_section_toggle}
            accessible={true}
            accessibilityLabel={equipment_test_ids.equipment_warranty_section_toggle}
            style={styles.addViewStyle}
            onPress={() => {
              setCollapseState('warranty', !collapseStates.warranty);
            }}>
            <WarrantyIcon width={iconSizeValue} height={iconSizeValue} />
            <Text style={styles.addTextStyles(fontSize)}>
              {/* {`Warranty (${claimsList.length})`} */}
              {rt('Warranty')}
            </Text>
          </Pressable>
          {canAddClaim ? (
            <Pressable
              testID={equipment_test_ids.equipment_warranty_add}
              accessible={true}
              accessibilityLabel={equipment_test_ids.equipment_warranty_add}
              hitSlop={10}
              onPress={onAddClaim}
              style={styles.addWarrantyButton}>
              <Icon name={Strings.ADDPLUS} size={iconSizeValue} color={Colors.black} />
            </Pressable>
          ) : (
            <View style={{width: scaleIconBox(iconSizeValue), marginRight: 10, marginTop: 6}} />
          )}
        </View>
      )}
      {!isCollapsed && (
        <View style={{paddingHorizontal: 5}}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator
                size="small"
                color={Colors.blue7}
              />

              <Text style={styles.emptyText(fontSize)}>
                {rt('Fetching warranty claims, this may take a moment...')}
              </Text>

            </View>
          ) : claims.length ? (
            claims.map((claim, index) => {
              const status = getClaimStatus(claim);
              const statusColors = getStatusPillColors(status);
              const canOpen = Boolean(onPressClaim && parseWarrantyDetails(claim)?.view_data);
              return (
                <Pressable
                  key={claim?.warranty_id ?? claim?.claim_id ?? index}
                  style={styles.claimResultCard}
                  disabled={!canOpen}
                  onPress={() => onPressClaim(claim)}
                  testID={equipment_test_ids.equipment_warranty_claim_card(index)}
                  accessible={true}
                  accessibilityLabel={equipment_test_ids.equipment_warranty_claim_card(index)}>
                  <View style={styles.claimHeaderRow}>
                    <Text style={styles.claimIdText(fontSize)} numberOfLines={1}>
                      {claim?.claim_id ? claim.claim_id : 'Pending'}
                    </Text>
                    {!!status && (
                      <View style={[styles.statusPill, {backgroundColor: statusColors.background}]}>
                        <Text style={styles.statusPillText(fontSize, statusColors.text)}>
                          {status.charAt(0).toUpperCase() + status.slice(1)}
                        </Text>
                      </View>
                    )}
                  </View>

                  {CLAIM_DETAIL_ROWS.map(row => row.filter(({getValue}) => !!getValue(claim)))
                    .filter(row => row.length)
                    .map(row => (
                      <View key={row[0].label} style={styles.claimDetailRow}>
                        {row.map(({label, getValue}) => (
                          <View key={label} style={styles.claimDetailPair}>
                            <Text>
                              <Text style={styles.claimDetailLabel(fontSize)}>{label} : </Text>
                              <Text style={styles.claimDetailValue(fontSize)}>
                                {String(getValue(claim))}
                              </Text>
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}
                </Pressable>
              );
            })
          ) : (
            <EmptyListView message={Strings.CLAIMS_NOT_FOUND}  />
          )}
        </View>
      )}
    </View>
  );
};

export default EquipmentWarrantyClaims;

const styles = StyleSheet.create({
  loadingIndicator: {
    marginTop: 8,
  },
  emptyText: fontSize => ({
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
    textAlign: 'center',
    marginTop: 4,
  }),
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    // OLD: marginTop: 8
    marginTop: 4,
    flexShrink: 1,
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXSTART,
    marginLeft: 2,
  },
  addWarrantyButton: {
    marginRight: 10,
  },
  addTextStyles: fontSize => ({
    fontFamily: theme.fontFamily.black,
    fontSize: theme.fontSize.lg,
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
    flexShrink: 1,
  }),
  claimResultCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    backgroundColor: Colors.white,
    shadowColor: Colors.black,
    shadowOffset: {width: 0, height: 1},
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  claimHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  claimIdText: fontSize => ({
    flexShrink: 1,
    marginRight: 8,
    fontSize: theme.fontSize.md,
    fontFamily: theme.fontFamily.black,
    color: Colors.black,
  }),
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusPillText: (fontSize, color) => ({
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.bold,
    letterSpacing: 0.2,
    color,
  }),
  loadingContainer: {
    alignItems: alignProps.ITEMSCENTER,
  },
  claimDetailRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingVertical: 3,
  },
  // Half width each at 1x; a pair whose label outgrows that at large text
  // wraps onto its own line instead of squeezing its neighbour. Label and
  // value share one Text so a long value wraps under the label without
  // reserving an empty second line.
  claimDetailPair: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 'auto',
    minWidth: '45%',
  },
  claimDetailLabel: fontSize => ({
    fontSize: theme.fontSize.md,
    color: Colors.black3,
    fontFamily: theme.fontFamily.regular,
    letterSpacing: 0.14,
  }),
  claimDetailValue: fontSize => ({
    fontSize: theme.fontSize.sm,
    color: Colors.black2,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: 0.14,
  }),
});
