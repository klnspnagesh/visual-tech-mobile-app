import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { getRegistryDataAync } from '../../../../services/PartsService';
import { getCompanyLogoSource } from '../../../../services/LocalDeviceStorage';
import { getTimeSheetServiceBySponser } from '../../../../services/StatusChangeService';
import PartsCatalogCard from '../../../Parts/PartsCatalogCard';
import PartsOutlineIcon from '../../../../assets/Images/parts_Outline.svg';
import TechnicianIcon from '../../../../assets/Images/Technician.svg';
import MiscOutlineIcon from '../../../../assets/Images/miscoutline.svg';
import { payments_test_ids } from '../../../../utils/AutomationTestId';

export const INVOICE_LINE_KEYS = ['parts', 'labor', 'misc'];

const InvoiceCardData = ({
  interfacenumber,
  sono,
  charges = [],
  hideTitle = false,
  expandedLines: expandedLinesProp,
  onExpandedLinesChange,
}) => {
  const [internalExpandedLines, setInternalExpandedLines] = useState({});
  const expandedLines = expandedLinesProp ?? internalExpandedLines;
  const setExpandedLines = onExpandedLinesChange ?? setInternalExpandedLines;
  const [parts, setParts] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [partslogo, setPartslogo] = useState(require('../../../../assets/Images/nlogo.png'));

  useEffect(() => {
    if (!interfacenumber) return;
    getRegistryDataAync(interfacenumber)
      .then(data => {
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setParts(list);
        if (list.length > 0) setExpandedLines(prev => ({ ...prev, parts: true }));
      })
      .catch(err => console.warn('[InvoiceCardData] registry error:', err));
    getCompanyLogoSource().then(setPartslogo);
    getTimeSheetServiceBySponser(sono)
      .then(data => {
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setTimesheets(list);
        if (list.length > 0) setExpandedLines(prev => ({ ...prev, labor: true }));
      })
      .catch(err => console.warn('[InvoiceCardData] timesheet error:', err));
  }, [interfacenumber, sono]);

  const partsCount = parts?.length;
  const partsSubtotal = parts?.reduce((sum, p) => {
    const qty = p.line_item_count || 0;
    const price = Number(p.net_price ?? p.unit_price ?? 0);
    return sum + qty * price;
  }, 0);

  const miscItems = charges.filter(
    c => c.label && c.label !== 'Total Labor' && (parseFloat(c.amount) || 0) !== 0,
  );
  const miscSubtotal = miscItems.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

  useEffect(() => {
    if (miscItems.length > 0) setExpandedLines(prev => ({ ...prev, misc: true }));
  }, [charges]);

  const laborSubtotal = timesheets.reduce((sum, t) => sum + (Number(t.charge_amount) || 0), 0);

  const LINE_ITEMS = [
    { key: 'parts', label: 'Parts', count: partsCount, subtotal: `$${partsSubtotal.toFixed(2)}`, SvgIcon: PartsOutlineIcon },
    { key: 'labor', label: 'Labor', count: timesheets.length, subtotal: `$${laborSubtotal.toFixed(2)}`, SvgIcon: TechnicianIcon },
    { key: 'misc', label: 'Miscellaneous', count: miscItems.length, subtotal: `$${miscSubtotal.toFixed(2)}`, SvgIcon: MiscOutlineIcon },
  ];

  const toggleLineExpand = key =>
    setExpandedLines(prev => ({ ...prev, [key]: !prev[key] }));

  const allLinesExpanded = LINE_ITEMS.every(item => expandedLines[item.key]);

  const toggleAllLines = () =>
    setExpandedLines(prev => {
      const next = !allLinesExpanded;
      return LINE_ITEMS.reduce((acc, item) => ({ ...acc, [item.key]: next }), { ...prev });
    });

  return (
    <View style={styles.invoiceCard}>

      {!hideTitle && (
        <Pressable
          style={styles.woTitleRow}
          onPress={toggleAllLines}
          testID={payments_test_ids.invoice_card_title_toggle(interfacenumber ?? sono)}
          accessible={true}
          accessibilityLabel={payments_test_ids.invoice_card_title_toggle(interfacenumber ?? sono)}
        >
          <Text style={styles.woName}>
            Work Order# {interfacenumber ?? sono}
          </Text>
          <Icon
            name={allLinesExpanded ? 'chevron-up' : 'chevron-down'}
            size={theme.iconSize.xs}
            color={Colors.black3}
          />
        </Pressable>
      )}

      <View style={styles.woBox}>
       
        {LINE_ITEMS?.map(item => (
          <View key={item?.key}>
            <View style={styles.lineRow}>
              <Pressable
                style={styles.lineIconCircle}
                onPress={() => toggleLineExpand(item?.key)}
                testID={payments_test_ids.invoice_card_line_icon_toggle(interfacenumber ?? sono, item?.key)}
                accessible={true}
                accessibilityLabel={payments_test_ids.invoice_card_line_icon_toggle(interfacenumber ?? sono, item?.key)}
              >
                <item.SvgIcon width={theme.iconSize.px14} height={theme.iconSize.px14} />
              </Pressable>
              <Pressable
                style={styles.lineTypePressable}
                onPress={() => toggleLineExpand(item?.key)}
                testID={payments_test_ids.invoice_card_line_toggle(interfacenumber ?? sono, item?.key)}
                accessible={true}
                accessibilityLabel={payments_test_ids.invoice_card_line_toggle(interfacenumber ?? sono, item?.key)}
              >
                <Text style={styles.lineType}>
                  {item?.label} ({item.count}){'  '}
                  <Text style={styles.lineSubtotal}>Subtotal {item?.subtotal}</Text>
                </Text>
              </Pressable>
            </View>
            {item.key === 'parts' && expandedLines.parts && parts?.length > 0 && (
              <View style={styles.partsExpandedList}>
                {parts?.map(p => (
                  <PartsCatalogCard
                    key={p?.line_item_id}
                    product={p}
                    value={p?.line_item_count || 0}
                    partslogo={partslogo}
                    screenName="Invoice"
                    readOnly
                  />
                ))}
              </View>
            )}
            {item.key === 'labor' && expandedLines.labor && timesheets.length > 0 && (
              <View style={styles.partsExpandedList}>
                {timesheets.map(t => (
                  <View key={t.work_order_timesheet_id} style={styles.laborCard}>
                    <View style={styles.lineIconCircle}>
                      <Icon name="time-outline" size={theme.iconSize.px14} color={Colors.black3} />
                    </View>
                    <Text style={styles.laborInterfaceNumber} numberOfLines={1}>
                      {t.interface_number}
                    </Text>
                    <View style={styles.laborValuesCol}>
                      <Text style={styles.miscItemAmount}>$ {Number(t.charge_amount || 0).toFixed(2)}</Text>
                      <Text style={styles.laborHours}>{Number(t.work_hours || 0).toFixed(2)} hrs</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
            {item?.key === 'misc' && expandedLines?.misc && miscItems?.length > 0 && (
              <View style={styles.partsExpandedList}>
                {miscItems?.map(c => (
                  <View key={c.id} style={styles.miscCard}>
                    <View style={styles.lineIconCircle}>
                      <Icon name="pricetag-outline" size={theme.iconSize.px14} color={Colors.black3} />
                    </View>
                    <Text style={styles.miscItemLabel} numberOfLines={1}>{c.label}</Text>
                    <Text style={styles.miscItemAmount}>$ {parseFloat(c.amount).toFixed(2)}</Text>
                  </View>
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
    borderColor: Colors.gray5,
    borderRadius: 6,
    marginBottom: 10,
    paddingTop: 8,
    // paddingBottom: 6,
    backgroundColor: Colors.white,
  },
  woBox: {
    borderRadius: 4,
    // paddingHorizontal: 10,
    // paddingVertical: 8,
  },
  woTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    gap: 4,
  },
  woName: {
    flexShrink: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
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
  lineTypePressable: {
    flex: 1,
  },
  lineType: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.base,
    color: Colors.black3,
  },
  lineSubtotal: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px13,
    color: Colors.black3,
  },
  partsExpandedList: {
    marginTop: 2,
    marginBottom: 4,
  },
  miscCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  miscItemLabel: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  miscItemAmount: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  laborCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  laborInterfaceNumber: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  laborValuesCol: {
    alignItems: 'flex-end',
  },
  laborHours: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px11,
    color: Colors.gray6,
    marginTop: 2,
  },
});
