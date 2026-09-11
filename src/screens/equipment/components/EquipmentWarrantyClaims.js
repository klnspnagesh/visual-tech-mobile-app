import React from 'react';
import {ActivityIndicator, Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import WarrantyIcon from '../../../assets/Images/ShieldCheckBlack.svg';

const CLAIM_DETAIL_FIELDS = [
  {label: 'Serial Number', getValue: claim => claim?.claim?.serialNumber},
  {label: 'Vendor', getValue: claim => claim?.vendor},
  {label: 'Submitter Account', getValue: claim => claim?.claim?.submitterAccount},
  {label: 'Claim Type', getValue: claim => claim?.claim?.claimType},
  {label: 'Invoice Number', getValue: claim => claim?.claim?.invoiceNumber},
];

const getStatusPillColors = status => {
  const value = String(status || '').toUpperCase();
  if (value.includes('APPROVED') || value.includes('PAID') || value.includes('COMPLETE')) {
    return {borderWidth:1,borderColor:Colors.blue7,borderRadius:12, text: Colors.cmptdStatustxt};
  }
  if (value.includes('DENIED') || value.includes('REJECTED')) {
    return {borderWidth:1,borderColor:Colors.blue7,borderRadius:12, text: Colors.red2};
  }
  if (value.includes('AWAITING') || value.includes('PENDING') || value.includes('PROCESSING')) {
    return { borderWidth:1,borderColor:Colors.blue7,borderRadius:12,text: Colors.black};
  }
  return { borderWidth:1,borderColor:Colors.blue7,borderRadius:12,text: Colors.gray6};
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
}) => {
  if (!isLoading && !claimsList?.length && !claimsNotFound) return null;

  const isCollapsed = !hideHeader && collapseStates?.warranty;

  return (
    <View style={{marginTop: 8}}>
      {!hideHeader && (
        <Pressable
          onPress={() => {
            setCollapseState('warranty', !collapseStates.warranty);
          }}>
          <View
            style={{
              flexDirection: FlexProps.DIRECTIONROW,
              justifyContent: JustifyContentProps.SPACEBETWEEN,
            }}>
            <View style={styles.addViewStyle}>
              <WarrantyIcon width={iconSizeValue} height={iconSizeValue} />
              <Text style={styles.addTextStyles(fontSize)}>
                {/* {`Warranty (${claimsList.length})`} */}
                {`Warranty`}
              </Text>
            </View>
            <View style={{width: iconSizeValue, marginRight: 10, marginTop: 10}} />
          </View>
        </Pressable>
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
                Fetching warranty claims, this may take a moment...
              </Text>

            </View>
          ) : claimsList.length ? (
            claimsList.map((claim, index) => {
              const status = claim?.claim?.status;
              const statusColors = getStatusPillColors(status);
              return (
                <View key={index} style={styles.claimResultCard}>
                  <View style={styles.claimHeaderRow}>

                    {!!status && (
                      <View style={[styles.statusPill, {borderWidth: statusColors.borderWidth, borderColor: statusColors.borderColor, borderRadius: statusColors.borderRadius}]}>
                        <Text style={styles.statusPillText(fontSize, statusColors.text)}>{status}</Text>
                      </View>
                    )}
                  </View>

                  <Text style={styles.claimTitle(fontSize)} numberOfLines={1}>
                    {claim?.claim?.claimNumber}
                  </Text>
                  {CLAIM_DETAIL_FIELDS.map(({label, getValue}) => (
                    <Text key={label} style={styles.claimDetailLine(fontSize)}>
                      {label}: {String(getValue(claim) ?? '')}
                    </Text>
                  ))}
                </View>
              );
            })
          ) : (
            <Text style={styles.emptyText(fontSize)}>Claims not found</Text>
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
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray6,
    textAlign: 'center',
    marginTop: 4,
  }),
  addViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    marginTop: 8,
    width: '42%',
    alignItems: alignProps.ITEMSCENTER,
    justifyContent: JustifyContentProps.FLEXSTART,
    marginLeft: 2,
  },
  addTextStyles: fontSize => ({
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    letterSpacing: 0.18,
    color: Colors.black,
    marginLeft: 4,
  }),
  claimResultCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
  },
  claimHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 6,
  },
  claimTitle: fontSize => ({
    flex: 1,
    marginRight: 8,
    fontSize: increaseFontSize(FontsValues.MEDIUM, fontSize),
    fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
    color: Colors.black,
  }),
  statusPill: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusPillText: (fontSize, color) => ({
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color,
  }),
  claimDetailLine: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.black,
    paddingVertical: 3,
  }),
  loadingContainer: {
    alignItems: alignProps.ITEMSCENTER,
  },
});
