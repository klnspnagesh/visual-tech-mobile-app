import React, {useCallback, useContext, useMemo, useRef, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import AnchoredPopover, {useAnchor} from '../molecules/AnchoredPopover';
import InputPlaceholder, {showsPlaceholderOverlay} from '../atoms/InputPlaceholder';
import {FormScrollContext} from './useFormFieldScroll';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import Strings from '../../utils/Strings';
import {moderateScale, scale} from '../../utils/Responsive';
import formStyles, {formColors, formTextStyles} from './form.styles';
import ChevronDownIcon from '../../assets/Images/ChevronDown.svg';

// Room left above the field when it is scrolled to the top, so its label stays visible.
const LABEL_CLEARANCE = scale(32);
// Below this much room under the field, the list opens above it instead.
const LIST_MIN_HEIGHT = moderateScale(160);
const CHEVRON_HIT_SLOP = {top: 10, bottom: 10, left: 10, right: 10};

const matches = (option, query) =>
  `${option.label ?? ''} ${option.description ?? ''}`.toLowerCase().includes(query);

/** Closed field value: "label - description", description de-emphasised. */
const InlineOptionLabel = ({option, style}) => (
  <Text style={style} numberOfLines={1}>
    {option.label}
    {option.description ? (
      <Text style={styles.inlineDescription}>{` - ${option.description}`}</Text>
    ) : null}
  </Text>
);

const Chevron = ({up = false}) => (
  <View style={up && styles.chevronUp}>
    <ChevronDownIcon width={theme.iconSize.sm} height={theme.iconSize.sm} />
  </View>
);

/**
 * Single-select dropdown (Figma "Drop Down"), behaving like CreateWorkOrderUi's
 * dropdowns: on open the form scrolls the field to the top, the rest of the
 * screen dims, the field turns into the search box (when searchable) and the
 * list fills the space below it.
 *
 * options: [{ value, label, description? }]   value: the selected option's `value`
 */
const FormSelect = ({
  value,
  options = [],
  onChange,
  placeholder,
  searchable = false,
  searchPlaceholder = 'Search',
  isLoading = false,
  disabled = false,
  hasError = false,
  testID,
  // inside a statusBarTranslucent Modal (see AnchoredPopover)
  statusBarTranslucent = false,
}) => {
  const formScroll = useContext(FormScrollContext);
  const {anchorRef, anchor, open, close} = useAnchor();
  const [query, setQuery] = useState('');
  const isOpeningRef = useRef(false);

  const selected = useMemo(
    () => options.find(option => option.value === value),
    [options, value],
  );

  const visibleOptions = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return trimmed ? options.filter(option => matches(option, trimmed)) : options;
  }, [options, query]);

  const handleOpen = useCallback(async () => {
    if (isOpeningRef.current) {
      return;
    }
    isOpeningRef.current = true;
    try {
      await formScroll?.scrollNodeToTop(anchorRef.current, LABEL_CLEARANCE);
      open();
    } finally {
      isOpeningRef.current = false;
    }
  }, [formScroll, anchorRef, open]);

  const handleClose = useCallback(() => {
    close();
    setQuery('');
  }, [close]);

  const handleSelect = useCallback(
    option => {
      handleClose();
      onChange?.(option.value, option);
    },
    [handleClose, onChange],
  );

  const renderOption = useCallback(
    ({item}) => {
      const isSelected = item.value === value;
      const optionTestID = testID ? `${testID}_option_${item.value}` : undefined;
      return (
        <Pressable
          testID={optionTestID}
          accessible={true}
          accessibilityLabel={optionTestID}
          accessibilityRole="menuitem"
          accessibilityState={{selected: isSelected}}
          onPress={() => handleSelect(item)}
          style={({pressed}) => [
            styles.option,
            isSelected && styles.optionSelected,
            pressed && styles.optionPressed,
          ]}>
          <Text style={[styles.optionLabel, isSelected && styles.optionLabelSelected]}>
            {item.label}
          </Text>
          {item.description ? (
            <Text style={styles.optionDescription}>{item.description}</Text>
          ) : null}
        </Pressable>
      );
    },
    [value, handleSelect, testID],
  );

  const isDisabled = disabled || isLoading;
  const boxStyle = [
    formStyles.fieldBox,
    hasError && formStyles.fieldBoxError,
    disabled && formStyles.fieldBoxDisabled,
  ];

  // See atoms/InputPlaceholder: Android wraps and clips a long placeholder at large text.
  const searchPlaceholderText = selected?.label ?? searchPlaceholder;
  const searchPlaceholderColor = selected ? formColors.value : formColors.placeholder;
  const showSearchOverlay = showsPlaceholderOverlay({
    placeholder: searchPlaceholderText,
    isEmpty: query === '',
    multiline: false,
  });
  const searchInputStyle = [formStyles.valueText, formStyles.inputInWrap, styles.searchInput];

  // The field as it looks while the list is open, drawn over the dimmed screen.
  const openField = (
    <View style={[formStyles.fieldBox, styles.openField]}>
      {searchable ? (
        <View style={formStyles.inputWrap}>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder={showSearchOverlay ? undefined : searchPlaceholderText}
            placeholderTextColor={searchPlaceholderColor}
            autoCorrect={false}
            testID={testID ? `${testID}_search` : undefined}
            accessible={true}
            accessibilityLabel={testID ? `${testID}_search` : undefined}
            style={searchInputStyle}
          />
          {showSearchOverlay ? (
            <View pointerEvents="none" style={formStyles.placeholderFrame}>
              <InputPlaceholder
                text={searchPlaceholderText}
                style={searchInputStyle}
                color={searchPlaceholderColor}
              />
            </View>
          ) : null}
        </View>
      ) : selected ? (
        <InlineOptionLabel option={selected} style={formStyles.valueText} />
      ) : (
        <Text numberOfLines={1} style={[formStyles.valueText, formStyles.placeholderText]}>
          {placeholder}
        </Text>
      )}
      <Pressable
        testID={testID ? `${testID}_close` : undefined}
        accessible={true}
        accessibilityLabel={testID ? `${testID}_close` : undefined}
        hitSlop={CHEVRON_HIT_SLOP}
        onPress={handleClose}
        accessibilityRole="button">
        <Chevron up />
      </Pressable>
    </View>
  );

  return (
    <>
      <Pressable
        ref={anchorRef}
        testID={testID}
        accessible={true}
        accessibilityLabel={testID}
        accessibilityRole="combobox"
        accessibilityState={{disabled: isDisabled, expanded: !!anchor}}
        disabled={isDisabled}
        onPress={handleOpen}
        style={boxStyle}>
        {selected ? (
          <InlineOptionLabel option={selected} style={formStyles.valueText} />
        ) : (
          <Text numberOfLines={1} style={[formStyles.valueText, formStyles.placeholderText]}>
            {placeholder}
          </Text>
        )}
        {isLoading ? <ActivityIndicator size="small" color={Colors.blue7} /> : <Chevron />}
      </Pressable>

      <AnchoredPopover
        testID={testID}
        anchor={anchor}
        onClose={handleClose}
        align="stretch"
        minHeight={LIST_MIN_HEIGHT}
        statusBarTranslucent={statusBarTranslucent}
        dimmed
        anchorContent={openField}>
        <FlatList
          data={visibleOptions}
          keyExtractor={item => String(item.value)}
          renderItem={renderOption}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={<Text style={styles.empty}>{Strings.NO_MATCH_FOUND}</Text>}
        />
      </AnchoredPopover>
    </>
  );
};

export default FormSelect;

const styles = StyleSheet.create({
  openField: {
    // The anchor slot can be taller than one line; keep the box to its content.
    alignSelf: 'stretch',
  },
  searchInput: {
    padding: 0,
    margin: 0,
    includeFontPadding: false,
  },
  chevronUp: {
    transform: [{rotate: '180deg'}],
  },
  inlineDescription: {
    color: formColors.placeholder,
    fontFamily: theme.fontFamily.regular,
  },
  option: {
    paddingHorizontal: scale(theme.spacing.md),
    paddingVertical: scale(theme.spacing.sm),
    borderRadius: moderateScale(theme.radius.base),
  },
  optionSelected: {
    backgroundColor: Colors.gray6_5,
  },
  optionPressed: {
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  optionLabel: {
    ...formTextStyles.sub,
    color: Colors.black3,
  },
  optionLabelSelected: {
    fontFamily: theme.fontFamily.bold,
  },
  optionDescription: {
    ...formTextStyles.sub,
    fontSize: theme.fontSize.xs,
    lineHeight: 16,
    color: formColors.placeholder,
  },
  empty: {
    ...formTextStyles.sub,
    color: formColors.placeholder,
    padding: scale(theme.spacing.sm),
  },
});
