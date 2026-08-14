import React from 'react';
import {Pressable, StyleSheet, Text, View} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontsFamily,
  FontsValues,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
} from '../../../utils/Values';
import WarrantyIcon from '../../../assets/Images/AddWarranty.svg';

const formatClaimLabel = key =>
  String(key)
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/^./, c => c.toUpperCase());

const flattenClaimEntries = source => {
  const entries = [];
  const visit = obj => {
    Object.entries(obj || {}).forEach(([key, value]) => {
      if (value === null || value === undefined) return;
      if (Array.isArray(value)) return;
      if (typeof value === 'object') {
        visit(value);
      } else {
        entries.push([key, value]);
      }
    });
  };
  visit(source);
  return entries;
};

const EquipmentWarrantyClaims = ({
  claimsList,
  claimsNotFound,
  collapseStates,
  setCollapseState,
  iconSizeValue,
  fontSize,
}) => {
  if (!claimsList?.length && !claimsNotFound) return null;

  return (
    <View style={{paddingHorizontal: 5, marginTop: 8}}>
      <Pressable
        onPress={() => {
          setCollapseState('warranty', !collapseStates.warranty);
        }}>
        <View style={styles.addViewStyle}>
          <WarrantyIcon width={iconSizeValue} height={iconSizeValue} />
          <Text style={styles.addTextStyles(fontSize)}>
            {`Warranty (${claimsList.length})`}
          </Text>
        </View>
      </Pressable>
      {!collapseStates.warranty && (
        claimsList.length ? (
          claimsList.map((claim, index) => (
            <View key={index} style={styles.claimResultCard}>
              {flattenClaimEntries(claim).map(([key, value]) => (
                <View key={key} style={styles.claimResultRow}>
                  <Text style={styles.claimResultLabel(fontSize)}>{formatClaimLabel(key)}</Text>
                  <Text style={styles.claimResultValue(fontSize)}>{String(value)}</Text>
                </View>
              ))}
            </View>
          ))
        ) : (
          <Text style={styles.emptyText(fontSize)}>Claims not found</Text>
        )
      )}
    </View>
  );
};

export default EquipmentWarrantyClaims;

const styles = StyleSheet.create({
  emptyText: fontSize => ({
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    color: Colors.gray6,
    textAlign: 'center',
    marginTop: 8,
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
  claimResultRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  claimResultLabel: fontSize => ({
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPRO,
    color: Colors.gray6,
    marginRight: 12,
    flexShrink: 0,
  }),
  claimResultValue: fontSize => ({
    flex: 1,
    fontSize: increaseFontSize(FontsValues.SMALLSEMI, fontSize),
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    color: Colors.black,
    textAlign: 'right',
    flexWrap: 'wrap',
  }),
});
