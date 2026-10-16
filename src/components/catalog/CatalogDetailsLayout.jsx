import React from 'react';
import {Image, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions} from 'react-native';
import {theme} from '../../theme';
import Colors from '../../utils/Colors';
import ArrowIcon from '../../assets/Images/arrow.svg';

const HIT_SLOP = {top: 20, bottom: 20, left: 20, right: 20};

/**
 * Read-only details page for a catalog item, laid out like Part Details
 * (src/screens/Parts/PartsDetails.jsx): back arrow + title, optional image,
 * then a titled list of label / value rows.
 *
 * fields: [{ label, value }] - empty values show "-".
 */
const CatalogDetailsLayout = ({title, imageSource, sectionTitle, fields, onBack, backTestID}) => {
  const {width, height} = useWindowDimensions();
  const isLandscape = width > height;
  const sectionTitleSize = width < 375 ? 16 : 18;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          testID={backTestID}
          accessible={true}
          accessibilityLabel={backTestID}
          accessibilityRole="button"
          onPress={onBack}
          hitSlop={HIT_SLOP}
          style={({pressed}) => [styles.backButton, pressed && styles.pressed]}>
          <ArrowIcon width={theme.iconSize.lg} height={theme.iconSize.lg} />
        </Pressable>
        <View style={styles.titleWrap}>
          <Text style={styles.headerTitle} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.5}>
            {title}
          </Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {imageSource ? (
          <View style={[styles.imageContainer, isLandscape ? styles.imageLandscape : styles.imagePortrait]}>
            <Image source={imageSource} style={styles.image} resizeMode="contain" />
          </View>
        ) : null}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, {fontSize: sectionTitleSize}]}>{sectionTitle}</Text>
          {fields.map(field => (
            <View key={field.label} style={styles.fieldRow}>
              <Text style={styles.label}>{field.label}:</Text>
              <Text style={styles.value}>{field.value === 0 || field.value ? String(field.value) : '-'}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

export default React.memo(CatalogDetailsLayout);

// Same metrics as PartsDetails so both details pages look alike.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.white,
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
  },
  backButton: {
    padding: 5,
    marginRight: 5,
  },
  pressed: {
    opacity: 0.5,
  },
  titleWrap: {
    width: '90%',
    // Gives way to the back arrow once it grows with the icon size.
    flexShrink: 1,
    minWidth: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: 0.5,
    fontSize: theme.fontSize.px17,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  imageContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePortrait: {
    height: 200,
  },
  imageLandscape: {
    height: 120,
  },
  image: {
    width: '70%',
    height: '70%',
  },
  section: {
    paddingHorizontal: 8,
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  fieldRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 4,
  },
  label: {
    width: 160,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
    letterSpacing: 0.5,
  },
  value: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    color: Colors.black,
  },
});
