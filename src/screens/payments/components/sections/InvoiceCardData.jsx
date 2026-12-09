import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput } from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import { getRegistryDataAync } from '../../../../services/PartsService';
import { getCompanyLogoSource } from '../../../../services/LocalDeviceStorage';
import { NINE_PACK_LOGO } from '../../../../components/atoms/NinePackLogo';
import { getTimeSheetServiceBySponser } from '../../../../services/StatusChangeService';
import PartsCatalogDropdown from './PartsCatalogDropdown';
import { isLaborCharge } from './AdditionalChargesTable';
import InvoicePartRow from './InvoicePartRow';
import SerialCatalogCard from '../../../Parts/SerialCatalogCard';
import PartsOutlineIcon from '../../../../assets/Images/parts_Outline.svg';
import TechnicianIcon from '../../../../assets/Images/Technician.svg';
import MiscOutlineIcon from '../../../../assets/Images/miscoutline.svg';
import { payments_test_ids } from '../../../../utils/AutomationTestId';
import { scaleIconBox } from '../../../../utils/Values';
import { useFontSize } from '../../../../components/FontSizeContext';
import InputPlaceholder, { showsPlaceholderOverlay } from '../../../../components/atoms/InputPlaceholder';
import FormCheckbox from '../../../../components/form/FormCheckbox';
import usePartsStore from '../../../../store/PartsStore';
import { useRolePermission } from '../../../../utils/rolePermissions';
import { partsCostMethod } from '../../../../utils/constants';
import { renameText } from '../../../../Hooks/usePageNames';
import useEstimateCartStore from '../../../estimate/store/useEstimateCartStore';
import { loadEstimateLineItems } from '../../../estimate/data/proposalData';
import { CATALOG_TYPE } from '../../../catalogs/catalogTypes';

// Estimate cart part entries -> the registry part shape InvoicePartRow renders.
const toInvoiceParts = (entries = []) =>
  entries
    .filter(entry => entry.type === CATALOG_TYPE.PARTS && entry.item?.part_number)
    .map(entry => ({
      ...entry.item,
      manufacturer_description: entry.item.description,
      line_item_id: entry.lineItemId,
      line_item_count: entry.quantity,
    }));

export const INVOICE_LINE_KEYS = ['parts', 'labor', 'misc'];

const PARTS_SEARCH_PLACEHOLDER = 'Catalog search';
const LINE_ICON_CIRCLE = 26;

// A serial part's serials on this work order line: the registry marks them matched.
const checkedSerials = part =>
  partsCostMethod.includes(String(part?.cost_method)) && Array.isArray(part?.data)
    ? part.data.filter(s => s?.matched)
    : [];

const InvoiceCardData = ({
  interfacenumber,
  sono,
  estimateId,
  charges = [],
  hideTitle = false,
  expandedLines: expandedLinesProp,
  onExpandedLinesChange,
  navigation,
  woObject,
  custNo,
  customerName,
  assignmentId,
  onCatalogListTouch,
}) => {
  // Re-renders on an icon size change so the icon circles below grow with their icons.
  useFontSize();
  const lineIconCircleSize = {
    width: scaleIconBox(LINE_ICON_CIRCLE),
    height: scaleIconBox(LINE_ICON_CIRCLE),
    borderRadius: scaleIconBox(LINE_ICON_CIRCLE) / 2,
  };
  const [internalExpandedLines, setInternalExpandedLines] = useState({});
  const expandedLines = expandedLinesProp ?? internalExpandedLines;
  const setExpandedLines = onExpandedLinesChange ?? setInternalExpandedLines;
  const [registryParts, setParts] = useState([]);
  // Opened from an estimate: parts are the estimate cart's, not a work order registry's.
  const estimateCart = useEstimateCartStore(state =>
    estimateId != null ? state.cartByEstimateId[String(estimateId)] : undefined,
  );
  const estimateParts = useMemo(
    () => (estimateId != null ? toInvoiceParts(estimateCart) : null),
    [estimateId, estimateCart],
  );
  const parts = estimateParts ?? registryParts;
  const [timesheets, setTimesheets] = useState([]);
  // const [partslogo, setPartslogo] = useState(require('../../../../assets/Images/nlogo.png'));
  const [partslogo, setPartslogo] = useState(NINE_PACK_LOGO);

  const canAddToCart = useRolePermission('parts.cart.add');
  const canViewPartsList = useRolePermission('parts.list.view');
  const canAddParts = canAddToCart && canViewPartsList;
  const canSaveCart = useRolePermission('parts.cart.save');

  const loadParts = useCallback(
    () =>
      estimateId != null
        ? loadEstimateLineItems(estimateId).catch(err =>
            console.warn('[InvoiceCardData] estimate cart error:', err),
          )
        : getRegistryDataAync(interfacenumber)
        .then(data => {
          const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
          setParts(list);
          // if (list.length > 0) setExpandedLines(prev => ({ ...prev, parts: true }));
        })
        .catch(err => console.warn('[InvoiceCardData] registry error:', err)),
    [interfacenumber, estimateId],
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


  useEffect(() => {
    if (!interfacenumber && estimateId == null) return;
    loadParts();
    getCompanyLogoSource().then(setPartslogo);
    getTimeSheetServiceBySponser(sono)
      .then(data => {
        const list = Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [];
        setTimesheets(list);
        // if (list.length > 0) setExpandedLines(prev => ({ ...prev, labor: true }));
      })
      .catch(err => console.warn('[InvoiceCardData] timesheet error:', err));
  }, [interfacenumber, estimateId, sono, loadParts]);

  const partsCount = parts?.length;
  const partsSubtotal = parts?.reduce((sum, p) => {
    const qty = p.line_item_count || 0;
    const price = Number(p.net_price ?? p.unit_price ?? 0);
    return sum + qty * price;
  }, 0);

  // const miscItems = charges.filter(
  //   c => c.label && c.label !== 'Total Labor' && (parseFloat(c.amount) || 0) !== 0,
  // );
  const nonZeroCharges = charges.filter(c => c.label && (parseFloat(c.amount) || 0) !== 0);
  const miscItems = nonZeroCharges.filter(c => !isLaborCharge(c.label));
  // Labor charge lines; shown under Labors when the work order has no timesheets.
  const laborCharges = nonZeroCharges.filter(c => isLaborCharge(c.label));
  const showLaborCharges = timesheets.length === 0 && laborCharges.length > 0;
  const miscSubtotal = miscItems.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0);

  // useEffect(() => {
  //   if (miscItems.length > 0) setExpandedLines(prev => ({ ...prev, misc: true }));
  // }, [charges]);

  // const laborSubtotal = timesheets.reduce((sum, t) => sum + (Number(t.charge_amount) || 0), 0);
  const laborSubtotal = showLaborCharges
    ? laborCharges.reduce((sum, c) => sum + (parseFloat(c.amount) || 0), 0)
    : timesheets.reduce((sum, t) => sum + (Number(t.charge_amount) || 0), 0);
  const laborCount = showLaborCharges ? laborCharges.length : timesheets.length;

  const LINE_ITEMS = [
    { key: 'parts', label: 'Parts', count: partsCount, subtotal: `$${partsSubtotal.toFixed(2)}`, SvgIcon: PartsOutlineIcon },
    // { key: 'labor', label: 'Labor', count: timesheets.length, subtotal: `$${laborSubtotal.toFixed(2)}`, SvgIcon: TechnicianIcon },
    // { key: 'misc', label: 'Miscellaneous', count: miscItems.length, subtotal: `$${miscSubtotal.toFixed(2)}`, SvgIcon: MiscOutlineIcon },
    { key: 'labor', label: 'Labors', count: laborCount, subtotal: `$${laborSubtotal.toFixed(2)}`, SvgIcon: TechnicianIcon },
    { key: 'misc', label: 'Additional', count: miscItems.length, subtotal: `$${miscSubtotal.toFixed(2)}`, SvgIcon: MiscOutlineIcon },
  ];


  const [unchecked, setUnchecked] = useState({});
  const lineItemIds = {
    parts: parts.map(p => p?.line_item_id),
    // labor: timesheets.map(t => t?.work_order_timesheet_id),
    labor: showLaborCharges
      ? laborCharges.map(c => c?.id)
      : timesheets.map(t => t?.work_order_timesheet_id),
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
  // How far the open catalog dropdown reaches below the top of the search row (0 when closed).
  const [catalogOverlayHeight, setCatalogOverlayHeight] = useState(0);
  const query = partsQuery.trim().toLowerCase();
  // See atoms/InputPlaceholder: Android wraps the placeholder onto a second line the box
  // clips, at a large text size.
  const showPartsSearchPlaceholder = showsPlaceholderOverlay({
    placeholder: PARTS_SEARCH_PLACEHOLDER,
    isEmpty: partsQuery === '',
    multiline: false,
  });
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

  const closePartsLink = (
    <Pressable
      onPress={closeParts}
      hitSlop={8}
      style={styles.closeBtn}
      testID={payments_test_ids.invoice_card_parts_search_close}
      accessible={true}
      accessibilityLabel={payments_test_ids.invoice_card_parts_search_close}
    >
      <Text style={styles.closeText} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
        Close
      </Text>
    </Pressable>
  );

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
       
        {LINE_ITEMS?.map(item => {
          const LineIcon = item.SvgIcon;
          return (
          // <View key={item?.key}>
          <View key={item?.key} style={styles.lineGroup}>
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
                <LineIcon width={theme.iconSize.xs} height={theme.iconSize.xs} />
                {/* Wraps rather than truncating, so the subtotal stays visible at a large text size. */}
                <Text style={styles.lineType}>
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
            </View>
            {/* {item.key === 'parts' && expandedLines.parts && parts?.length > 0 && ( */}
            {/* Opens with no parts too, so the catalog search can add the first one. */}
            {item.key === 'parts' && expandedLines.parts && (
              // At least as tall as the floating catalog dropdown, so it never hangs past the
              // end of the page or under the Labors section when the work order has few parts.
              <View style={[styles.partsExpandedList, { minHeight: catalogOverlayHeight }]}>
                {canAddParts && canSaveCart ? (
                  <PartsCatalogDropdown
                    sono={sono}
                    estimateId={estimateId}
                    custNo={custNo}
                    onListTouch={onCatalogListTouch}
                    onOverlayHeightChange={setCatalogOverlayHeight}
                  />
                ) : (
                <View style={styles.searchRow}>
                  <View style={styles.searchBox}>
                    <Icon name="search-outline" size={theme.iconSize.xs} color={Colors.gray6} />
                    <View style={styles.searchInputWrap}>
                      <TextInput
                        testID={payments_test_ids.invoice_card_parts_search_input}
                        accessible={true}
                        accessibilityLabel={payments_test_ids.invoice_card_parts_search_input}
                        style={styles.searchInput}
                        value={partsQuery}
                        onChangeText={setPartsQuery}
                        placeholder={showPartsSearchPlaceholder ? undefined : PARTS_SEARCH_PLACEHOLDER}
                        placeholderTextColor={Colors.gray6}
                        returnKeyType="search"
                      />
                      {showPartsSearchPlaceholder && (
                        <InputPlaceholder
                          text={PARTS_SEARCH_PLACEHOLDER}
                          style={styles.searchPlaceholder}
                          color={Colors.gray6}
                        />
                      )}
                    </View>
                  </View>
                  {closePartsLink}
                </View>
                )}
                {/* {filteredParts.length === 0 && <Text style={styles.noResults}>No parts found</Text>} */}
                {filteredParts.length === 0 && (
                  <Text style={styles.noResults}>
                    {renameText(parts?.length > 0 ? 'No parts found' : 'No parts added')}
                  </Text>
                )}
                {/* {parts?.map(p => ( */}
                {filteredParts.map(p => (
                      <InvoicePartRow
                        key={p?.line_item_id}
                        part={p}
                        partslogo={partslogo}
                        testID={payments_test_ids.invoice_card_part_row(woRef, p?.line_item_id)}
                        leading={
                          <FormCheckbox
                            checked={isItemChecked('parts', p?.line_item_id)}
                            onChange={() => toggleItem('parts', p?.line_item_id)}
                            testID={payments_test_ids.invoice_card_item_checkbox(woRef, 'parts', p?.line_item_id)}
                          />
                        }
                      >
                      
                      {checkedSerials(p).length > 0 && (
                        <View
                          style={styles.serialContainer}
                          testID={payments_test_ids.invoice_card_part_serials(woRef, p?.line_item_id)}
                        >
                          <View style={styles.serialHeaderBar}>
                            <Text style={styles.serialHeaderText}>{renameText('Serial Parts')}</Text>
                          </View>
                          {checkedSerials(p).map((s, index, list) => (
                            <SerialCatalogCard
                              key={s.serialNo ?? index}
                              serialNo={s.serialNo}
                              isLastItem={index === list.length - 1}
                              checked
                              // Cost method 7 serials show their edited cost / total cost
                              // under the serial, as the Registry does; read-only here.
                              costMethod={String(p?.cost_method)}
                              cost={s?.cost}
                              editCost={s?.edit_cost ?? ''}
                              readOnly
                              titleStyle={styles.serialNoText}
                            />
                          ))}
                        </View>
                      )}
                      </InvoicePartRow>
                  //   </View>
                  // </View>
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
                    <View style={[styles.lineIconCircle, lineIconCircleSize]}>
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
            {item.key === 'labor' && expandedLines.labor && showLaborCharges && (
              <View style={styles.partsExpandedList}>
                {laborCharges.map(c => (
                  <View key={c.id} style={styles.miscCard}>
                    <FormCheckbox
                      checked={isItemChecked('labor', c.id)}
                      onChange={() => toggleItem('labor', c.id)}
                      testID={payments_test_ids.invoice_card_item_checkbox(woRef, 'labor', c.id)}
                    />
                    <View style={[styles.lineIconCircle, lineIconCircleSize]}>
                      <Icon name="time-outline" size={theme.iconSize.px14} color={Colors.black3} />
                    </View>
                    <Text style={styles.miscItemLabel} numberOfLines={1}>{c.label}</Text>
                    <Text style={styles.miscItemAmount}>$ {parseFloat(c.amount).toFixed(2)}</Text>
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
                    <View style={[styles.lineIconCircle, lineIconCircleSize]}>
                      <Icon name="pricetag-outline" size={theme.iconSize.px14} color={Colors.black3} />
                    </View>
                    <Text style={styles.miscItemLabel} numberOfLines={1}>{c.label}</Text>
                    <Text style={styles.miscItemAmount}>$ {parseFloat(c.amount).toFixed(2)}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
        })}
      </View>
    </View>
  );
};

export default InvoiceCardData;

const styles = StyleSheet.create({
  invoiceCard: {
    borderColor: Colors.gray5,
    borderRadius: 6,
    paddingTop: 6,
    // paddingBottom: 6,
    backgroundColor: Colors.white,
  },
  woBox: {
    borderRadius: 4,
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
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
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
  closeBtn: {
    minHeight: theme.control.height.md,
    justifyContent: 'center',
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
    minHeight: theme.control.height.md,
  },
  searchInputWrap: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 0,
    minWidth: 0,
    justifyContent: 'center',
  },
  searchInput: {
    padding: 0,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  // The input has no padding; edge paddings outrank the overlay's own inset.
  searchPlaceholder: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    paddingLeft: 0,
    paddingRight: 0,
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
  // Inside the part's card, under its details.
  serialBox: {
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    // marginBottom: 8,
    marginTop: 6,
    backgroundColor: Colors.white,
  },
  serialHeader: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
    marginBottom: 4,
  },
  serialRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 3,
  },
  serialNo: {
    flex: 1,
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  // Matches the Registry's serial list (PartsCatalogCard serialContainer / serialHeader).
  serialContainer: {
    borderWidth: 0.5,
    borderColor: Colors.TXTINPT,
    borderRadius: 8,
    marginTop: 6,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  serialHeaderBar: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: Colors.gray6_5,
    borderBottomWidth: 0.5,
    borderBottomColor: Colors.TXTINPT,
  },
  serialHeaderText: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
    color: Colors.blue7,
  },
  // Same size as the "Serial Parts" header above it.
  serialNoText: {
    fontSize: theme.fontSize.sm,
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
