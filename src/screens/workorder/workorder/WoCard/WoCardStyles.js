import { StyleSheet } from "react-native";
import { scale } from "../../../../utils/Responsive";
import Colors from "../../../../utils/Colors";
import {theme} from '../../../../theme';

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: "#fff",
    borderRadius: 8,
    padding: 15,
    marginBottom: 10,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3
  },
  addressRow: {
    marginTop: 10
  },
  addressText: {
    fontSize: theme.fontSize.sm,
    color: "#555"
  },
  scheduleRow: {
    marginTop: 10
  },
  scheduleText: {
    fontSize: theme.fontSize.sm,
    color: "#555"
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 15
  },
    touchWrapper: {
      paddingHorizontal: scale(4),
      justifyContent: 'center',
      alignItems: 'center',

      // paddingVertical:scale(1)
    },

  /**
   * The Workflows / Equipment / Media row under a work order card.
   *
   * Each item takes an equal third of the row rather than being spaced by its
   * own content, so the three stay aligned whatever the labels and counts are,
   * and on any screen width.
   */
  statsRow: {
    marginTop: scale(4),
  },
  statsGroup: {
    flexDirection: 'row',
    alignItems: 'center',
        justifyContent: 'space-between',
        marginHorizontal: scale(2),
    // At a large text size the three links do not fit on one line.
    flexWrap: 'wrap',
    columnGap: scale(8),
    rowGap: 4,
  },
  statItem: {
    // flex: 1,
    flexDirection: 'row',
    // alignItems: 'center',
    // justifyContent: 'center',
    // gap: scale(2),
    // paddingVertical: scale(2),
    // paddingHorizontal: scale(2),
  },
  statText: {
    textDecorationLine: 'underline',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.LibText,
    // Lets a long label ellipsize inside its third instead of pushing the
    // other two items out of alignment.
    // flexShrink: 1,
  },
    startCount: {
    textDecorationLine: 'underline',
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.LibText,
  },
  statTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default styles;  