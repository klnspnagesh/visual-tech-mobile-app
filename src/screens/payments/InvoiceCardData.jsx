import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import { moderateScale } from '../../utils/Responsive';

const LINE_ITEMS = [
  { key: 'parts', label: 'Parts', count: 3, subtotal: '$785.75', icon: 'construct-outline' },
  { key: 'labor', label: 'Labor', count: 2, subtotal: '$600.00', icon: 'people-outline' },
  { key: 'misc', label: 'Miscellaneous', count: 1, subtotal: '$300.00', icon: 'ellipsis-horizontal-circle-outline' },
];

const InvoiceCardData = ({ interfacenumber, sono, type, location }) => {
  const [showDetails, setShowDetails] = useState(true);
  const [checkedLines, setCheckedLines] = useState({ parts: true, labor: true, misc: true });
  const [expandedLines, setExpandedLines] = useState({});

  const toggleLineCheck = key =>
    setCheckedLines(prev => ({ ...prev, [key]: !prev[key] }));

  const toggleLineExpand = key =>
    setExpandedLines(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <View style={styles.invoiceCard}>
      {/* Invoice number row */}
      <View style={styles.invoiceHeaderRow}>
        <Pressable style={styles.invoiceCheckRow}>
          <Icon name="checkbox" size={20} color={Colors.blue7} />
          <Text style={styles.invoiceNumber}>Invoice #</Text>
        </Pressable>
        <Pressable onPress={() => setShowDetails(p => !p)}>
          <Text style={styles.detailsLink}>
            {showDetails ? 'Hide Details' : 'Show Details'}
          </Text>
        </Pressable>
      </View>

      {showDetails && (
        <>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>WO # {interfacenumber ?? sono}</Text>
            <Text style={styles.infoText}>13/12/2026</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>Due Date : 13/08/2026</Text>
            <Text style={styles.infoText}>{type ?? ''}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>
              Location :{' '}
              {[location?.city, location?.state].filter(Boolean).join(', ') ||
                location?.street_1 ||
                ''}
            </Text>
            <Text style={styles.infoText}>Invoice Total: $ 6768.78</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoText}>Balance : $3500.73</Text>
            <Text style={styles.infoText}>Amount Applied: $1300.98</Text>
          </View>

          {/* Work Order box */}
          <View style={styles.woBox}>
            <View style={styles.woTitleRow}>
              <Text style={styles.woName}>
                Work Order# {interfacenumber ?? sono}
              </Text>
              <Icon name="chevron-forward" size={14} color={Colors.black3} />
              <Text style={[styles.woName, { marginLeft: 'auto' }]}>
                Total <Text style={styles.pendingTotal}>$1,685.75</Text>
              </Text>
            </View>
            <Text style={styles.woStatus}>Incurred Expensed</Text>

            {LINE_ITEMS.map(item => (
              <View key={item.key} style={styles.lineRow}>
                <Pressable onPress={() => toggleLineCheck(item.key)}>
                  <Icon
                    name={checkedLines[item.key] ? 'checkbox' : 'square-outline'}
                    size={25}
                    color={Colors.blue7}
                  />
                </Pressable>
                <View style={styles.lineIconCircle}>
                  <Icon name={item.icon} size={14} color={Colors.black3} />
                </View>
                <Text style={styles.lineType}>
                  {item.label} ({item.count}){'  '}
                  <Text style={styles.lineSubtotal}>Subtotal {item.subtotal}</Text>
                </Text>
                <Pressable onPress={() => toggleLineExpand(item.key)}>
                  <Icon
                    name={expandedLines[item.key] ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={Colors.black3}
                  />
                </Pressable>
              </View>
            ))}
          </View>
        </>
      )}
    </View>
  );
};

export default InvoiceCardData;

const styles = StyleSheet.create({
  invoiceCard: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    marginBottom: 10,
    paddingHorizontal: 10,
    paddingTop: 8,
    paddingBottom: 6,
    backgroundColor: Colors.white,
  },
  invoiceHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    marginBottom: 6,
  },
  invoiceCheckRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  invoiceNumber: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 14,
    color: Colors.black3,
  },
  detailsLink: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: 13,
    color: Colors.blue7,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: moderateScale(4),
  },
  infoText: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    flexShrink: 1,
  },
  woBox: {
    backgroundColor: Colors.gray6_5,
    borderRadius: 4,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  woTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 4,
  },
  woName: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black3,
  },
  woStatus: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.gray6,
  },
  pendingTotal: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: 13,
    color: Colors.black3,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 6,
  },
  lineIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.gray4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  lineType: {
    flex: 1,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black3,
  },
  lineSubtotal: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: 13,
    color: Colors.black3,
  },
});
