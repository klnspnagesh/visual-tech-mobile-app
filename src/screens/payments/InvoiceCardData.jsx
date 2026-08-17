import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../utils/Colors';
import { FontsFamily, FontsValues } from '../../utils/Values';
import { moderateScale } from '../../utils/Responsive';
import { EDIT_PAYMENT } from '../../utils/constants';
import { getRegistryDataAync } from '../../services/PartsService';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import { getTimeSheetServiceBySponser } from '../../services/StatusChangeService';
import PartsCatalogCard from '../Parts/PartsCatalogCard';

const STATIC_LINE_ITEMS = [
  { key: 'labor', label: 'Labor', count: 0, subtotal: '$ 0.00', icon: 'people-outline' },
  { key: 'misc', label: 'Miscellaneous', count: 0, subtotal: '$ 0.00', icon: 'ellipsis-horizontal-circle-outline' },
];

const InvoiceCardData = ({ interfacenumber, sono, type, location, navigation, customerName, custNo, assignmentId }) => {
  const [showDetails, setShowDetails] = useState(false);
  const [checkedLines, setCheckedLines] = useState({ parts: true, labor: true, misc: true });
  const [expandedLines, setExpandedLines] = useState({});
  const [parts, setParts] = useState([]);
  const [partslogo, setPartslogo] = useState(require('../../assets/Images/nlogo.png'));

  useEffect(() => {
    console.log('[InvoiceCardData] interfacenumber:', interfacenumber);
    if (!interfacenumber) return;
    getRegistryDataAync(interfacenumber)
      .then(data => {
        console.log('[InvoiceCardData] registry response:', JSON.stringify(data)?.slice(0, 300));
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setParts(list);
        if (list.length > 0) setExpandedLines(prev => ({ ...prev, parts: true }));
      })
      .catch(err => console.warn('[InvoiceCardData] registry error:', err));
    getUserFromStorageAsync('companyLogo').then(logo => {
      if (logo) setPartslogo({ uri: `file://${logo}` });
    });
    getTimeSheetServiceBySponser(interfacenumber ?? sono)
      .then(data => {
        console.log('[InvoiceCardData] timesheet response:', JSON.stringify(data));
      })
      .catch(err => console.warn('[InvoiceCardData] timesheet error:', err));
  }, [interfacenumber, sono]);

  const partsCount = parts?.length;
  const partsSubtotal = parts.reduce((sum, p) => {
    const qty = p.line_item_count || 0;
    const price = Number(p.net_price ?? p.unit_price ?? 0);
    return sum + qty * price;
  }, 0);

  const LINE_ITEMS = [
    { key: 'parts', label: 'Parts', count: partsCount, subtotal: `$${partsSubtotal.toFixed(2)}`, icon: 'construct-outline' },
    ...STATIC_LINE_ITEMS,
  ];

  const toggleLineCheck = key =>
    setCheckedLines(prev => ({ ...prev, [key]: !prev[key] }));

  const toggleLineExpand = key =>
    setExpandedLines(prev => ({ ...prev, [key]: !prev[key] }));

  return (
    <View style={styles.invoiceCard}>
      {/* Invoice number row */}
      {/* <View style={styles.invoiceHeaderRow}>
        <Pressable style={styles.invoiceCheckRow}>
          <Text style={styles.invoiceNumber}>Info #</Text>
        </Pressable>
        <Pressable onPress={() => setShowDetails(p => !p)}>
          <Text style={styles.detailsLink}>
            {showDetails ? 'Hide Details' : 'Show Details'}
          </Text>
        </Pressable>
      </View> */}

      {/* {showDetails && (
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
        </>
      )} */}

      <View style={styles.woTitleRow}>
        <Text style={styles.woName}>
          Work Order# {interfacenumber ?? sono}
        </Text>
        {/* <Text style={[styles.woName, { marginLeft: 'auto' }]}>
          Total <Text style={styles.pendingTotal}>$1,685.75</Text>
        </Text> */}
      </View>
      {/* Work Order box — always visible */}
      <View style={styles.woBox}>
        {/* <View style={styles.woTitleRow}>
          <Text style={styles.woName}>
            Work Order# {interfacenumber ?? sono}
          </Text>
          <Icon name="chevron-forward" size={14} color={Colors.black3} />
          <Text style={[styles.woName, { marginLeft: 'auto' }]}>
            Total <Text style={styles.pendingTotal}>$1,685.75</Text>
          </Text>
        </View> */}

        {/* <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Text style={styles.woStatus}>Incurred Expensed</Text>
          <Pressable
            style={{ marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4 }}
            onPress={() => navigation.navigate(EDIT_PAYMENT, {
              title: 'Edit Payment',
              customerName,
              custNo,
              sono,
              interfacenumber,
              assignmentId,
              partsTotal: LINE_ITEMS.find(i => i.key === 'parts')?.subtotal,
              laborTotal: LINE_ITEMS.find(i => i.key === 'labor')?.subtotal,
              additionalChargeTotal: LINE_ITEMS.find(i => i.key === 'misc')?.subtotal,
              saleOrderTotal: '$1,685.75',
              taxTotal: '$0',
              totalDeposits: '$0',
            })}
          >
            <Text style={styles.editPaymentText}>Edit Payment</Text>
            <Icon name="pencil" size={14} color={Colors.blue7} />
          </Pressable>
        </View> */}
        {LINE_ITEMS.map(item => (
          <View key={item.key}>
            <View style={styles.lineRow}>
              <Pressable onPress={() => toggleLineCheck(item.key)}>
                {/* <Icon
                  name={checkedLines[item.key] ? 'checkbox' : 'square-outline'}
                  size={25}
                  color={Colors.blue7}
                /> */}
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
            {item.key === 'parts' && expandedLines.parts && parts.length > 0 && (
              <View style={styles.partsExpandedList}>
                {parts.map(p => (
                  <PartsCatalogCard
                    key={p.line_item_id}
                    product={p}
                    value={p.line_item_count || 0}
                    partslogo={partslogo}
                    screenName="Invoice"
                    readOnly
                  />
                ))}
              </View>
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

export default InvoiceCardData;

const styles = StyleSheet.create({
  invoiceCard: {
    // borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 6,
    marginBottom: 10,
    // paddingHorizontal: 10,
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
    // padding: moderateScale(4),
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
  editPaymentText: {
    fontFamily: FontsFamily.SOFIAPRO,
    fontSize: FontsValues.SMALL,
    color: Colors.black,
    textDecorationLine: 'underline',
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
  partsExpandedList: {
    marginTop: 2,
    marginBottom: 4,
  },
});
