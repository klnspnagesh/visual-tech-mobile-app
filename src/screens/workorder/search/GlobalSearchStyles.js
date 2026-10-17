import {StyleSheet} from 'react-native';
import Colors from '../../../utils/Colors';
import {theme} from '../../../theme';
import {
  FlexProps,
  paddingValues,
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
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    fontFamily: theme.fontFamily.regular,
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
    fontFamily: theme.fontFamily.medium,
    height: 42,
    lineHeight: 20,
    paddingVertical: 0,
    textAlignVertical: 'center',
    marginLeft: 2,
  },
  recentSection: {
    paddingTop: 12,
    paddingBottom: 4,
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
    paddingHorizontal: 6,
  },
  recentHeaderRowOpen: {
    marginBottom: 8,
  },
  recentTitle: {
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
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
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.sm,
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
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.xs,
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
    paddingHorizontal: 6,
    paddingTop: 4,
    paddingBottom: 8,
    backgroundColor: Colors.white,
    marginTop: 0,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sectionLabel: {
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.base,
  },
  sectionCount: {
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray3,
    fontSize: theme.fontSize.xs,
  },
  resultCard: {
    borderWidth: 1.5,
    borderColor: "#ccc",
    borderRadius: 8,
    backgroundColor: "#fff",
    marginBottom: 5,
     marginHorizontal: 6,
    overflow: 'hidden',
  },
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
     paddingHorizontal: 6,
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
    fontFamily: theme.fontFamily.bold,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
  },
  resultDetail: {
    fontFamily: theme.fontFamily.regular,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    marginTop: 2,
  },
  // Name and number share one line: the number keeps its width and the name
  // takes everything else, ellipsizing only when it has to.
  woTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  woNameWrap: {
    flexShrink: 1,
  },
  noHorizontalPadding: {
    paddingHorizontal: 0,
  },
  woDetailSize: {
    fontSize: theme.fontSize.xs,
  },
  woStatusColumn: {
    alignItems: 'flex-start',
    marginTop: 4,
  },
  woCustomerStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  woCustomerNameWrap: {
    flex: 1,
  },
  woStatusBadge: {
    minHeight: 20,
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 5,
    backgroundColor: Colors.blue7,
  },
  woStatusBadgeText: fontSize => ({
    color: '#fff',
    fontSize: theme.fontSize.xxs,
    fontFamily: theme.fontFamily.regular,
    fontWeight: 'bold',
  }),
  highlight: {
    backgroundColor: '#FFE066',
    color: Colors.black3,
  },
});
