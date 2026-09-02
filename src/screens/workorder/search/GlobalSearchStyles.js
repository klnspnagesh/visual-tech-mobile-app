import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {
  FlexProps,
  FontWeight,
  FontsValues,
  FontsFamily,
  paddingValues,
  increaseFontSize,
} from '../../../utils/Values';

export const GlobalSearchStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  headerWrapper: {
    backgroundColor: Colors.white,
  },
  headerRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: paddingValues.PADDING_10,
    paddingVertical: 10,
  },
  backButton: {
    width: 44,
  },
  headerTitleWrapper: {
    flex: 1,
    alignItems: 'center',
  },
  headerTitle: fontSize => ({
    textAlign: 'center',
    color: Colors.black3,
    fontSize: increaseFontSize(FontsValues.SEMILARGE, fontSize),
    fontWeight: FontWeight.BOLD,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  }),
  filterButton: {
    width: 44,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  divider: {
    height: 2,
    width: '100%',
    backgroundColor: Colors.blue7,
  },
  searchCenter: {
    paddingTop: 12,
  },
  emptyIllustration: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchTop: {
    paddingTop: 12,
  },
  searchInput: {
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
    height: 42,
    lineHeight: 20,
    paddingVertical: 0,
    textAlignVertical: 'center',
    marginLeft: 2,
  },
  recentSection: {
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.gray5,
  },
  recentSectionExpanded: {
    flex: 1,
  },
  recentScrollContent: {
    flex: 1,
  },
  recentHeaderRow: {
    flexDirection: FlexProps.DIRECTIONROW,
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: paddingValues.PADDING_10,
    marginBottom: 8,
  },
  recentTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
  },
  recentChipRow: {
    paddingHorizontal: paddingValues.PADDING_10,
    gap: 8,
  },
  recentOpenedSection: {
    marginTop: 12,
  },
  recentOpenedTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    paddingHorizontal: paddingValues.PADDING_10,
  },
  loadMoreIndicator: {
    marginVertical: 16,
  },
  recentChip: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  recentChipText: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.blue7,
  },
  scrollView: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  resultsContainer: {
    paddingBottom: 20,
    paddingTop: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingTop: 4,
    paddingBottom: 2,
    backgroundColor: Colors.white,
    marginTop: 0,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    fontSize: FontsValues.SEMIMEDIUM,
    textDecorationLine: 'underline',
  },
  sectionCount: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray3,
    fontSize: FontsValues.SEMISMALL,
  },
  resultCard: {
    marginHorizontal: 14,
    marginTop: 8,
    borderRadius: 10,
    backgroundColor: Colors.white,
    borderWidth: 2,
    borderColor: Colors.gray5,
    shadowColor: Colors.black3,
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.08,
    shadowRadius: 4,
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  resultContent: {
    flex: 1,
  },
  downloadBtn: {
    paddingLeft: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resultTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 2,
  },
  resultTitle: {
    fontFamily: FontsFamily.SOFIAPROBOLD,
    color: Colors.black3,
    fontSize: FontsValues.SMALL,
  },
  resultDetail: {
    fontFamily: FontsFamily.SOFIAPROREGULAR,
    color: Colors.gray3,
    fontSize: FontsValues.SMALL,
    marginTop: 2,
  },
  emptyMsg: {
    textAlign: 'center',
    color: Colors.searchColor,
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  highlight: {
    backgroundColor: '#FFE066',
    color: Colors.black3,
  },
});
