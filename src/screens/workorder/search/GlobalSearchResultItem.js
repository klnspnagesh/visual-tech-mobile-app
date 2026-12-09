import React from 'react';
import moment from 'moment';
import {theme} from '../../../theme';
import {View, Text, Pressable, ActivityIndicator, StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import DownloadIcon from '../../../assets/Images/download.svg';
import HighlightText from './HighlightText';
import {SECTIONS} from './GlobalSearchConstants';
import {GlobalSearchStyles as styles} from './GlobalSearchStyles';
import Workorderstyles from '../workorder/WorkorderStyles';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';
import {useFontSize} from '../../../components/FontSizeContext';
import {useWalkthroughTarget} from '../../../components/organisms/walkthrough/walkthroughRegistry';
import {GLOBAL_SEARCH_TOUR_ID} from './GlobalSearchWalkthrough';

// Renders one row of the global search results list — either a section
// header (Work Orders / Contacts / Customers / Equipment) or a result row.
// All data fetching, download, and navigation logic stays in GlobalSearch.js;
// this component only decides what to display and forwards taps via props.
const GlobalSearchResultItem = React.memo(
  ({item, highlightQuery, isInDb, isDownloading, onPress, onDownloadPress, onToggleSection}) => {
    const {fontSize} = useFontSize();
    const sectionTourRef = useWalkthroughTarget(GLOBAL_SEARCH_TOUR_ID, 'section');
    const resultTourRef = useWalkthroughTarget(GLOBAL_SEARCH_TOUR_ID, 'result');
    const downloadTourRef = useWalkthroughTarget(GLOBAL_SEARCH_TOUR_ID, 'download');

    if (item._type === 'section_header') {
      const HeaderIcon = SECTIONS.find(s => s.key === item._sectionKey)?.Icon;
      return (
        <Pressable
          ref={sectionTourRef}
          testID={global_search_test_ids.global_search_section_header(item._sectionKey)}
          accessible={true}
          accessibilityLabel={`${item.label} section, ${item.isCollapsed ? 'collapsed' : 'expanded'}`}
          style={[styles.sectionHeader, localStyles.sectionHeaderWrap]}
          onPress={onToggleSection}>
          <View style={styles.sectionHeaderLeft}>
            {HeaderIcon && <HeaderIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
            <Text style={styles.sectionLabel}>{item.label}</Text>
          </View>
          <Text style={styles.sectionCount}>{item.count} results</Text>
        </Pressable>
      );
    }

    let title = '';
    const lines = [];
    const isWorkOrder = item._type === 'work_orders';
    let woAddress = '';
    if (isWorkOrder) {
      title = item.name;
      woAddress = [item.address, item.city, item.state, item.country, item.zip_code]
        .filter(Boolean)
        .join(', ');
    } else if (item._type === 'contacts') {
      title = `${item?.first_name ?? ''} ${item?.last_name ?? ''}`.trim();
      if (item?.telephone || item?.telephone_2) {
        lines.push(item?.telephone || item?.telephone_2);
      }
      if (item?.email) lines.push(item?.email);
    } else if (item._type === 'customers') {
      title = item.name;
      if (item.address) {
        const addressParts = [
          item.address,
          item.city,
          item.state,
          item.country,
          item.zip_code,
        ].filter(Boolean);
        lines.push(addressParts.join(', '));
      }
      if (item.telehone) lines.push(item.telehone);
      if (item.email) lines.push(item.email);
    } else if (item._type === 'equipment') {
      title = item?.equipment_type;
      if (item?.manufacturer_code) lines.push(`Manufacturer: ${item?.manufacturer_code}`);
      if (item?.model_number) lines.push(`Model: ${item?.model_number}`);
      if (item?.serial_number) lines.push(`SN: ${item?.serial_number}`);
    }

    return (
      <View ref={resultTourRef} collapsable={false} style={styles.resultCard}>
        <Pressable
          testID={global_search_test_ids.global_search_result_item(item?._key)}
          accessible={true}
          accessibilityLabel={global_search_test_ids.global_search_result_item(item?._key)}
          style={styles.resultRow}
          disabled={isDownloading}
          onPress={onPress}>
          <View style={styles.resultContent}>
            {isWorkOrder ? (
              <>
                <View style={styles.woTitleRow}>
                  <View style={styles.woNameWrap}>
                    <HighlightText
                      style={Workorderstyles.woNameText2(fontSize)}
                      text={title}
                      highlight={highlightQuery}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    />
                  </View>
                  <Text style={[Workorderstyles.woNameTextname(fontSize), localStyles.woNumber]}>
                    #{item.interface_number || item.work_order_id}
                  </Text>
                </View>

                {(!!item.customer_name || !!item.status) && (
                  <View style={styles.woCustomerStatusRow}>
                    {!!item.customer_name && (
                      <View style={[Workorderstyles.addressView(), styles.noHorizontalPadding, styles.woCustomerNameWrap]}>
                        <HighlightText
                          style={Workorderstyles.reqDate(fontSize)}
                          text={item.customer_name}
                          highlight={highlightQuery}
                          numberOfLines={1}
                          ellipsizeMode="tail"
                        />
                      </View>
                    )}
                    {!!item.status && (
                      <View style={styles.woStatusBadge}>
                        <Text style={styles.woStatusBadgeText(fontSize)}>{item.status}</Text>
                      </View>
                    )}
                  </View>
                )}

                {!!woAddress && (
                  <View style={[Workorderstyles.addressView(), styles.noHorizontalPadding]}>
                    <HighlightText
                      style={Workorderstyles.reqDate(fontSize)}
                      text={woAddress}
                      highlight={highlightQuery}
                    />
                  </View>
                )}

                <View style={[Workorderstyles.statusMainView, styles.noHorizontalPadding]}>
                  <HighlightText
                    style={Workorderstyles.reqDate(fontSize)}
                    text={item?.customer_telephone}
                    highlight={highlightQuery}
                  />
                </View>

                {!!item.created_date && (
                  <View style={[Workorderstyles.statusMainView, styles.noHorizontalPadding]}>
                    <Text style={Workorderstyles.reqDate(fontSize)}>
                      {moment(item.created_date).format('MM/DD/YY')}
                    </Text>
                  </View>
                )}

                {(!!item.description || !!item.work_comment || !!item.bill_comment) && (
                  <View style={[Workorderstyles.descriptionView, styles.noHorizontalPadding]}>
                    {!!item.description && (
                      <Text style={[Workorderstyles.reqDate(fontSize), styles.woDetailSize]}>
                        <Text style={Workorderstyles.woCardFieldLabel}>Description : </Text>
                        <HighlightText text={item.description} highlight={highlightQuery} />
                      </Text>
                    )}
                    {!!item.work_comment && (
                      <Text style={[Workorderstyles.reqDate(fontSize), styles.woDetailSize]}>
                        <Text style={Workorderstyles.woCardFieldLabel}>Work Comment : </Text>
                        <HighlightText text={item.work_comment} highlight={highlightQuery} />
                      </Text>
                    )}
                    {!!item.bill_comment && (
                      <Text style={[Workorderstyles.reqDate(fontSize), styles.woDetailSize]}>
                        <Text style={Workorderstyles.woCardFieldLabel}>Bill Comment : </Text>
                        <HighlightText text={item.bill_comment} highlight={highlightQuery} />
                      </Text>
                    )}
                  </View>
                )}
              </>
            ) : (
              <>
                <View style={styles.resultTitleRow}>
                  <HighlightText
                    style={styles.resultTitle}
                    text={title}
                    highlight={highlightQuery}
                  />
                </View>
                {lines.map((line, i) => (
                  <HighlightText
                    key={i}
                    style={styles.resultDetail}
                    text={line}
                    highlight={highlightQuery}
                  />
                ))}
              </>
            )}
          </View>
          {/* Contacts and work orders always hit the API on tap (no persistent
              download icon — work orders always re-fetch rather than checking
              local existence), but still show the same loading spinner in this
              slot while that's in flight, for visual consistency with the
              other result types. */}
          {(item._type === 'contacts' || item._type === 'work_orders' ? isDownloading : !isInDb) &&
            (isDownloading ? (
              <View style={styles.downloadBtn}>
                <ActivityIndicator size="small" color={Colors.blue7} />
              </View>
            ) : (
              <Pressable
                ref={downloadTourRef}
                testID={global_search_test_ids.global_search_result_download(item?._key)}
                accessible={true}
                accessibilityLabel={global_search_test_ids.global_search_result_download(item?._key)}
                style={styles.downloadBtn}
                onPress={onDownloadPress}
                hitSlop={8}>
                <DownloadIcon width={theme.iconSize.px22} height={theme.iconSize.px22} color={Colors.blue7} />
              </Pressable>
            ))}
        </Pressable>

        {item._type === 'work_orders' && <WoAssignmentsRow assignments={item.assignments} />}
      </View>
    );
  },
);

// Large text size: the section count drops below the label rather than
// running off the row, and a long work order number wraps within its share of
// the title row instead of pushing past the card's clipped edge.
const localStyles = StyleSheet.create({
  sectionHeaderWrap: {
    flexWrap: 'wrap',
  },
  woNumber: {
    maxWidth: '60%',
  },
});

export default GlobalSearchResultItem;
