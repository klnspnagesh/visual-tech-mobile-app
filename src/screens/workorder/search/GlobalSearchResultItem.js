import React from 'react';
import {theme} from '../../../theme';
import {View, Text, Pressable, ActivityIndicator} from 'react-native';
import Colors from '../../../utils/Colors';
import DownloadIcon from '../../../assets/Images/download.svg';
import HighlightText from './HighlightText';
import {SECTIONS} from './GlobalSearchConstants';
import {GlobalSearchStyles as styles} from './GlobalSearchStyles';
import {global_search_test_ids} from '../../../utils/AutomationTestId';
import WoAssignmentsRow from '../../../components/WoAssignmentsRow';

// Renders one row of the global search results list — either a section
// header (Work Orders / Contacts / Customers / Equipment) or a result row.
// All data fetching, download, and navigation logic stays in GlobalSearch.js;
// this component only decides what to display and forwards taps via props.
const GlobalSearchResultItem = React.memo(
  ({item, highlightQuery, isInDb, isDownloading, onPress, onDownloadPress, onToggleSection}) => {
    if (item._type === 'section_header') {
      return (
        <Pressable
          testID={global_search_test_ids.global_search_section_header(item._sectionKey)}
          accessible={true}
          accessibilityLabel={`${item.label} section, ${item.isCollapsed ? 'collapsed' : 'expanded'}`}
          style={styles.sectionHeader}
          onPress={onToggleSection}>
          <Text style={styles.sectionLabel}>{item.label}</Text>
          <Text style={styles.sectionCount}>{item.count} results</Text>
        </Pressable>
      );
    }

    const section = SECTIONS.find(s => s.key === item._type);
    const ItemIcon = section?.Icon;
    let title = '';
    const lines = [];
    if (item._type === 'work_orders') {
      title = item.name;
      if (item.description) lines.push(item.description);
      if (item.status) lines.push(`Status: ${item.status}`);
      if (item.address) lines.push(item.address);
      if (item.interface_number) lines.push(item.interface_number);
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
      <View style={styles.resultCard}>
        <Pressable
          testID={global_search_test_ids.global_search_result_item(item?._key)}
          accessible={true}
          accessibilityLabel={global_search_test_ids.global_search_result_item(item?._key)}
          style={styles.resultRow}
          disabled={isDownloading}
          onPress={onPress}>
          <View style={styles.resultContent}>
            <View style={styles.resultTitleRow}>
              {ItemIcon && <ItemIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />}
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

export default GlobalSearchResultItem;
