import React from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {theme} from '../../../../theme';
import {scale} from '../../../../utils/Responsive';
import textStyles from '../../details/estimateDetails.styles';
import {formatMoney} from '../proposalTotals';

/**
 * One line item type inside a section: "Parts (2)   Subtotal $1,300" and its
 * lines (passed as children). Same grouping as the invoice (InvoiceCardData).
 */
const ProposalItemGroup = ({Icon, label, count, subtotal, children}) => (
  <View>
    <View style={styles.header}>
      <View style={styles.title}>
        {Icon ? <Icon width={theme.iconSize.sm} height={theme.iconSize.sm} /> : null}
        <Text style={[textStyles.sectionalBold, styles.titleText]}>{`${label} (${count})`}</Text>
      </View>
      <Text style={[textStyles.secondaryText, styles.subtotal]}>
        {`Subtotal ${formatMoney(subtotal)}`}
      </Text>
    </View>
    {children}
  </View>
);

export default React.memo(ProposalItemGroup);

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: scale(theme.spacing.sm),
    paddingHorizontal: scale(theme.spacing.xs),
  },
  title: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    gap: scale(theme.spacing.xs),
  },
  titleText: {
    flexShrink: 1,
  },
  // Wraps under the title at large text, still right-aligned.
  subtotal: {
    marginLeft: 'auto',
  },
});
