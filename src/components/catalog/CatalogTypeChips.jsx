import React from 'react';
import {Pressable, ScrollView, StyleSheet, Text} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import {moderateScale, scale} from '../../utils/Responsive';
import {formTextStyles} from '../form/form.styles';
import {catalogColors} from './catalog.styles';

/**
 * Figma "Catalog filter / Buttons": one chip per catalog, the open one filled.
 * catalogs: [{ type, label }]
 */
const CatalogTypeChips = ({catalogs, selectedType, onSelect, testID}) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
    {catalogs.map(catalog => {
      const isSelected = catalog.type === selectedType;
      return (
        <Pressable
          key={catalog.type}
          testID={testID ? `${testID}_${catalog.type}` : undefined}
          accessible={true}
          accessibilityLabel={testID ? `${testID}_${catalog.type}` : catalog.label}
          accessibilityRole="button"
          accessibilityState={{selected: isSelected}}
          onPress={() => !isSelected && onSelect(catalog.type)}
          style={[styles.chip, isSelected ? styles.chipSelected : styles.chipIdle]}>
          <Text style={[styles.label, isSelected && styles.labelSelected]} numberOfLines={1}>
            {catalog.label}
          </Text>
        </Pressable>
      );
    })}
  </ScrollView>
);

export default React.memo(CatalogTypeChips);

const styles = StyleSheet.create({
  row: {
    gap: scale(theme.spacing.sm),
  },
  chip: {
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.xs),
    borderRadius: moderateScale(24),
  },
  chipIdle: {
    borderWidth: 1,
    borderColor: catalogColors.border,
  },
  chipSelected: {
    backgroundColor: catalogColors.accent,
  },
  label: {
    ...formTextStyles.sub,
    color: Colors.black2,
  },
  labelSelected: {
    color: Colors.white,
  },
});
