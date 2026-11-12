import React, { useState, useEffect, useRef, useCallback } from 'react';
// import { View, Text, StyleSheet, Pressable } from 'react-native';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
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
import FormCheckbox from '../../../../components/form/FormCheckbox';
import usePartsStore from '../../../../store/PartsStore';
import { useRolePermission } from '../../../../utils/rolePermissions';
import { SubNavigation } from '../../../../navigation/SubNavigation';
import { PARTSSCREEN } from '../../../../utils/constants';

export const INVOICE_LINE_KEYS = ['parts', 'labor', 'misc'];

const InvoiceCardData = ({
  interfacenumber,
  sono,
  charges = [],
  hideTitle = false,
  expandedLines: expandedLinesProp,
  onExpandedLinesChange,
  navigation,
  woObject,
  custNo,
  customerName,
  assignmentId,
}) => {
  const [internalExpandedLines, setInternalExpandedLines] = useState({});
  const expandedLines = expandedLinesProp ?? internalExpandedLines;
  const setExpandedLines = onExpandedLinesChange ?? setInternalExpandedLines;
  const [parts, setParts] = useState([]);
  const [timesheets, setTimesheets] = useState([]);
  const [partslogo, setPartslogo] = useState(require('../../../../assets/Images/nlogo.png'));

  const canAddToCart = useRolePermission('parts.cart.add');
  const canViewPartsList = useRolePermission('parts.list.view');
  const canAddParts = canAddToCart && canViewPartsList;

  const loadParts = useCallback(
    () =>
      getRegistryDataAync(interfacenumber)
        .then(data => {
          const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
          setParts(list);
          // if (list.length > 0) setExpandedLines(prev => ({ ...prev, parts: true }));
        })
        .catch(err => console.warn('[InvoiceCardData] registry error:', err)),
    [interfacenumber],
  );

  // Parts saved from the Parts screen (opened by the + below) send this signal; reload the list.
  const partsChangeSignal = usePartsStore(state => state.partsChangeSignal);
  const seenPartsSignal = useRef(partsChangeSignal.nonce);
  useEffect(() => {
    if (partsChangeSignal.nonce === seenPartsSignal.current) return;
    seenPartsSignal.current = partsChangeSignal.nonce;
    if (!interfacenumber || String(partsChangeSignal.sono) !== String(sono)) return;
    loadParts();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs per signal only
  }, [partsChangeSignal]);

  const openPartsScreen = () =>
    SubNavigation({
      to: PARTSSCREEN,
      navigation,
      params: { woObject, sono, custNo, customerName, assignmentId, interfacenumber, fromRegistry: true },
    });

  useEffect(() => {
    if (!interfacenumber) return;
    loadParts();
    getCompanyLogoSource().then(setPartslogo);
    getTimeSheetServiceBySponser(sono)
      .then(data => {
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setTimesheets(list);
        // if (list.length > 0) setExpandedLines(prev => ({ ...prev, labor: true }));
      })
      .catch(err => console.warn('[InvoiceCardData] timesheet error:', err));
  }, [interfacenumber, sono, loadParts]);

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

  // useEffect(() => {
  //   if (miscItems.length > 0) setExpandedLines(prev => ({ ...prev, misc: true }));
  // }, [charges]);

  const laborSubtotal = timesheets.reduce((sum, t) => sum + (Number(t.charge_amount) || 0), 0);

  const LINE_ITEMS = [
    { key: 'parts', label: 'Parts', count: partsCount, subtotal: `$${partsSubtotal.toFixed(2)}`, SvgIcon: PartsOutlineIcon },
    // { key: 'labor', label: 'Labor', count: timesheets.length, subtotal: `$${laborSubtotal.toFixed(2)}`, SvgIcon: TechnicianIcon },
    // { key: 'misc', label: 'Miscellaneous', count: miscItems.length, subtotal: `$${miscSubtotal.toFixed(2)}`, SvgIcon: MiscOutlineIcon },
    { key: 'labor', label: 'Labors', count: timesheets.length, subtotal: `$${laborSubtotal.toFixed(2)}`, SvgIcon: TechnicianIcon },
    { key: 'misc', label: 'Additional', count: miscItems.length, subtotal: `$${miscSubtotal.toFixed(2)}`, SvgIcon: MiscOutlineIcon },
  ];

  // Checkbox selection, all checked by default. Keys: '<line>' for a line with no items,
  // '<line>:<itemId>' for an item. A line is checked when all of its items are.
  const [unchecked, setUnchecked] = useState({});
  const lineItemIds = {
    parts: parts.map(p => p?.line_item_id),
    labor: timesheets.map(t => t?.work_order_timesheet_id),
    misc: miscItems.map(c => c?.id),
  };
  const isItemChecked = (line, id) => !unchecked[`${line}:${id}`];
  const isLineChecked = line =>
    lineItemIds[line].length > 0
      ? lineItemIds[line].every(id => isItemChecked(line, id))
      : !unchecked[line];
  const toggleItem = (line, id) =>
    setUnchecked(prev => ({ ...prev, [`${line}:${id}`]: !prev[`${line}:${id}`] }));
  const toggleLine = line => {
    const uncheck = isLineChecked(line);
    setUnchecked(prev =>
      lineItemIds[line].reduce((acc, id) => ({ ...acc, [`${line}:${id}`]: uncheck }), { ...prev, [line]: uncheck }),
    );
  };
  const woRef = interfacenumber ?? sono;

  // Parts search: filters the parts already on this work order (name, part number, manufacturer).
  const [partsQuery, setPartsQuery] = useState('');
  const query = partsQuery.trim().toLowerCase();
  const filteredParts = query
    ? parts.filter(p =>
        [p?.description, p?.part_number, p?.manufacturer_description]
          .some(v => String(v ?? '').toLowerCase().includes(query)),
      )
    : parts;
  const closeParts = () => {
    setPartsQuery('');
    setExpandedLines(prev => ({ ...prev, parts: false }));
  };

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
          // <View key={item?.key}>
          <View key={item?.key} style={styles.lineGroup}>
            {/* <View style={styles.lineRow}>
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
            </View> */}
            <View style={styles.lineRow}>
              <FormCheckbox
                checked={isLineChecked(item?.key)}
                onChange={() => toggleLine(item?.key)}
                testID={payments_test_ids.invoice_card_line_checkbox(woRef, item?.key)}
              />
              <Pressable
                style={styles.lineTypePressable}
                onPress={() => toggleLineExpand(item?.key)}
                testID={payments_test_ids.invoice_card_line_toggle(interfacenumber ?? sono, item?.key)}
                accessible={true}
                accessibilityLabel={payments_test_ids.invoice_card_line_toggle(interfacenumber ?? sono, item?.key)}
              >
                <item.SvgIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
                <Text style={styles.lineType} numberOfLines={1}>
                  {item?.label} ({item.count}){'  '}
                  <Text style={styles.lineSubtotal}>Subtotal {item?.subtotal}</Text>
                </Text>
              </Pressable>
              <Pressable
                onPress={() => toggleLineExpand(item?.key)}
                hitSlop={8}
                testID={payments_test_ids.invoice_card_line_icon_toggle(interfacenumber ?? sono, item?.key)}
                accessible={true}
                accessibilityLabel={payments_test_ids.invoice_card_line_icon_toggle(interfacenumber ?? sono, item?.key)}
              >
                <Icon
                  name={expandedLines[item?.key] ? 'remove' : 'add'}
                  size={theme.iconSize.sm}
                  color={Colors.black3}
                />
              </Pressable>
              {item.key === 'parts' && expandedLines.parts && canAddParts && (
                <Pressable
                  onPress={openPartsScreen}
                  hitSlop={8}
                  testID={payments_test_ids.invoice_card_parts_add_button(woRef)}
                  accessible={true}
                  accessibilityLabel={payments_test_ids.invoice_card_parts_add_button(woRef)}
                >
                  <Icon name="add" size={theme.iconSize.sm} color={Colors.black3} />
                </Pressable>
              )}
            </View>
            {item.key === 'parts' && expandedLines.parts && parts?.length > 0 && (
              <View style={styles.partsExpandedList}>
                {/* {parts?.map(p => (
                  <PartsCatalogCard
                    key={p?.line_item_id}
                    product={p}
                    value={p?.line_item_count || 0}
                    partslogo={partslogo}
                    screenName="Invoice"
                    readOnly
                  />
                ))} */}
                <View style={styles.searchRow}>
                  <View style={styles.searchBox}>
                    <Icon name="search-outline" size={theme.iconSize.xs} color={Colors.gray6} />
                    <TextInput
                      testID={payments_test_ids.invoice_card_parts_search_input}
                      accessible={true}
                      accessibilityLabel={payments_test_ids.invoice_card_parts_search_input}
                      style={styles.searchInput}
                      value={partsQuery}
                      onChangeText={setPartsQuery}
                      placeholder="Catalog search"
                      placeholderTextColor={Colors.gray6}
                      returnKeyType="search"
                    />
                  </View>
                  <Pressable
                    onPress={closeParts}
                    hitSlop={8}
                    testID={payments_test_ids.invoice_card_parts_search_close}
                    accessible={true}
                    accessibilityLabel={payments_test_ids.invoice_card_parts_search_close}
                  >
                    <Text style={styles.closeText}>Close</Text>
                  </Pressable>
                </View>
                {filteredParts.length === 0 && <Text style={styles.noResults}>No parts found</Text>}
                {/* {parts?.map(p => ( */}
                {filteredParts.map(p => (
                  <View key={p?.line_item_id} style={styles.itemRow}>
                    <FormCheckbox
                      checked={isItemChecked('parts', p?.line_item_id)}
                      onChange={() => toggleItem('parts', p?.line_item_id)}
                      testID={payments_test_ids.invoice_card_item_checkbox(woRef, 'parts', p?.line_item_id)}
                    />
                    <View style={styles.itemBody}>
                      <PartsCatalogCard
                        product={p}
                        value={p?.line_item_count || 0}
                        partslogo={partslogo}
                        screenName="Invoice"
                        readOnly
                      />
                    </View>
                  </View>
                ))}
              </View>
            )}
            {item.key === 'labor' && expandedLines.labor && timesheets.length > 0 && (
              <View style={styles.partsExpandedList}>
                {timesheets.map(t => (
                  <View key={t.work_order_timesheet_id} style={styles.laborCard}>
                    <FormCheckbox
                      checked={isItemChecked('labor', t.work_order_timesheet_id)}
                      onChange={() => toggleItem('labor', t.work_order_timesheet_id)}
                      testID={payments_test_ids.invoice_card_item_checkbox(woRef, 'labor', t.work_order_timesheet_id)}
                    />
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
                    <FormCheckbox
                      checked={isItemChecked('misc', c.id)}
                      onChange={() => toggleItem('misc', c.id)}
                      testID={payments_test_ids.invoice_card_item_checkbox(woRef, 'misc', c.id)}
                    />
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
    // marginBottom: 10,
    // paddingTop: 8,
    paddingTop: 6,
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
  // lineRow: {
  //   flexDirection: 'row',
  //   alignItems: 'center',
  //   marginBottom: 6,
  //   gap: 6,
  // },
  // One border around a line and its expanded items, so the items sit inside their section.
  lineGroup: {
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    backgroundColor: Colors.white,
    paddingHorizontal: 8,
    marginBottom: 6,
  },
  lineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    // borderWidth: 1,
    // borderColor: Colors.gray4,
    // borderRadius: 6,
    // backgroundColor: Colors.white,
    // paddingHorizontal: 8,
    paddingVertical: 8,
    // marginBottom: 6,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  lineType: {
    flexShrink: 1,
    // fontFamily: theme.fontFamily.medium,
    fontFamily: theme.fontFamily.bold,
    // fontSize: theme.fontSize.base,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  lineSubtotal: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px13,
    color: Colors.black3,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  searchInput: {
    flex: 1,
    minWidth: 0,
    padding: 0,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  closeText: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    textDecorationLine: 'underline',
  },
  noResults: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.gray6,
    paddingVertical: 6,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  itemBody: {
    flex: 1,
    minWidth: 0,
  },
  partsExpandedList: {
    marginTop: 2,
    // marginBottom: 4,
    marginBottom: 8,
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
