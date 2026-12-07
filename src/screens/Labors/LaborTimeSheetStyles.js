import { StyleSheet } from "react-native";
import {theme} from '../../theme';
import Colors from "../../utils/Colors";

/** Narrowest a header side gets: the back button's column. */
export const HEADER_SIDE_MIN = 40;

export const getStyles = (fontSize = 0, iconSize = 0) => StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  tableWrapper: { paddingHorizontal: 12 },

  /* ── header row (flat view) ── */
  headerRow: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    paddingVertical: 10,
    borderRadius: 6,
    paddingHorizontal: 6,
  },

  headerText: {
    fontSize: theme.fontSize.px13,
    fontWeight: "bold",
    color: "#333",
    textAlign: "center",
  },

  /* ── flat list row ── */
  row: {
    flexDirection: "column",
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: "#ddd",
  },

  rowLine2: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 4,
  },

  separator: { height: 1, backgroundColor: "#ddd" },

  colWO: (orientation) => ({
    flex: orientation === "landscape" ? 1.8 : 1,
    paddingLeft: 8,
  }),

  colActivity: (orientation) => ({
    flex: orientation === "landscape" ? 3.2 : 2,
     paddingLeft: 4,
  }),

  timeHeaderCol: {
    width: 90,
    alignItems: "center",
    justifyContent: "center",
  },

  timeCol: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 4,
    borderRadius: 6,
    backgroundColor: "#fafafa",
    justifyContent: "center",
    width: 86,
  },

  timeColFlagged: {
    borderColor: Colors.red,
  },

  timeText: { fontSize: theme.fontSize.px13, color: "#333", textAlign: "center" },

  totalCol: {
    width: 60,
    marginLeft: "auto",
    alignItems: "center",
    justifyContent: "center",
  },

  totalColEditable: {
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
  },

  totalColText: { fontSize: theme.fontSize.px13, color: "#555", fontWeight: "600", textAlign: "center" },

  woText: { fontSize: theme.fontSize.sm, fontWeight: "600", color: Colors.blue7, textDecorationLine: "underline", flex: 1 },
  activityText: { fontSize: theme.fontSize.sm, color: "#444", fontWeight: "700", textAlign: "center" },
  statusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#444", marginLeft: 4 },

  card: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },

  /* ── page header ── */
  mainView: {
    minHeight: 30,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 5,
  },

  // Both header sides; the left one is given the right one's measured width.
  headerSide: {
    flexDirection: "row",
    alignItems: "center",
  },

  headerRight: {
    minWidth: HEADER_SIDE_MIN,
    justifyContent: "flex-end",
  },

  backButtonView: {
    width: 40,
    alignItems: "center",
    justifyContent: "center",
  },

  headerSpacer: {
    flex: 1,
  },

  headerView: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },

  editButtonView: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTextView: {
    fontSize: theme.fontSize.base,
    letterSpacing: 0.5,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
  },

  borderLine: {
    width: "100%",
    height: 2,
    backgroundColor: Colors.blue7,
    marginVertical: 5,
  },

  /* ── floating total bar(s) ── */
  floatingRow: {
    position: "absolute",
    bottom: 12,
    left: 12,
    right: 12,
    flexDirection: "row",
    justifyContent: "flex-end",
    alignItems: "center",
  },

  floatingBottom: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: Colors.blue7,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#ccc",
    flexDirection: "row",
    justifyContent: "flex-start",
    alignItems: "center",
    gap: 10,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 4,
    // elevation: 5,
  },

  // Lets the Total Hours bar and its label give way at a large text size.
  shrink: {
    flexShrink: 1,
  },

  /* ── floating current total bar (unlock mode) — sits to the left of floatingBottom ── */
  floatingCurrentTotal: {
    backgroundColor: "#555",
    marginRight: 8,
  },

  bottomLabel: {
    fontSize: theme.fontSize.px17,
    letterSpacing: 0.5,
    fontWeight: "600",
    color: "white",
  },

  bottomValue: {
    fontSize: theme.fontSize.base,
    fontWeight: "bold",
    color: "#fff",
  },

  /* ── activity cards (activities view) ── */
  woCard: {
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
    marginBottom: 12,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.08,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },

  woCardHeader: {
    backgroundColor: Colors.blue7,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },

  woCardHeaderText: {
    fontSize: theme.fontSize.px13,
    fontWeight: "700",
    color: "#fff",
  },

  woCardColHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    paddingVertical: 8,
    paddingHorizontal: 6,
  },

  /* ── NEW hierarchical time-log view ── */
  timeLogHeader: {
    flexDirection: "row",
    backgroundColor: "#f1f1f1",
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 6,
    marginBottom: 2,
    alignItems: "center",
  },

  timeLogWOCol: {
    // width: 80,
    paddingRight: 6,
  },

  timeLogActCol: {
    flex: 1,
  },

  timeLogRow: {
    flexDirection: "column",
    paddingVertical: 10,
    paddingHorizontal: 6,
  },

  timeLogRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: "#e0e0e0",
  },

  /* WO link text */
  woLinkText: {
    fontSize: theme.fontSize.sm,
    fontWeight: "700",
    color: Colors.blue7,
    textDecorationLine: "underline",
  },

  woHeaderText: {
    fontSize: theme.fontSize.sm,
    fontWeight: "700",
    color: Colors.blue7,
    textDecorationLine: "underline",
    marginBottom: 6,
  },

  woNameText: {
    fontSize: theme.fontSize.px13,
    fontWeight: "bold",
    color: Colors.blue7,
    marginTop: 2,
    flexWrap: "wrap",
  },

  /* Workflow container */
  wfContainer: {
    paddingBottom: 4,
    backgroundColor: "#f5f5f5",
    borderRadius: 6,
    paddingHorizontal: 6,
  },

  wfContainerBorder: {
    marginTop: 6,
  },

  /* Workflow toggle row */
  // The total drops below the name when a large text size leaves no room.
  wfRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    paddingVertical: 5,
  },

  wfName: {
    fontSize: theme.fontSize.sm,
    fontWeight: "600",
    color: "#222",
    flex: 1,
    minWidth: "40%",
  },

  totalHrsLabel: {
    fontSize: theme.fontSize.px13,
    color: "#555",
  },

  totalHrsValue: {
    fontSize: theme.fontSize.sm,
    fontWeight: "700",
    color: "#222",
  },

  /* Date group */
  dateGroup: {
    paddingLeft: 18,
    paddingBottom: 4,
  },

  dateGroupText: {
    fontSize: theme.fontSize.px13,
    color: "#666",
    fontWeight: "600",
    marginBottom: 2,
    marginTop: 2,
  },

  /* Time entry row */
  timeEntryRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingLeft: 4,
  },

  entryStatusCol: {
    flex: 1.2,
    fontSize: theme.fontSize.px13,
    color: "#333",
  },

  entryTimeCol: {
    alignItems: "center",
  },

  entryTimeBtn: {
    width: 90,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
  },

  entryTimeBtnFlagged: {
    borderColor: Colors.red,
  },

  entryTimeDash: {
    width: 90,
    fontSize: theme.fontSize.px13,
    color: "#aaa",
    textAlign: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
  },

  entryTime: {
    flexShrink: 1,
    fontSize: theme.fontSize.px13,
    color: "#333",
    textAlign: "center",
  },
  /* picker styles */
  pickerStyleIOS: { alignSelf: "center" },

  pickerContainerStyleIOS: () => ({
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 10,
  }),

  modalPropsIOS: {
    supportedOrientations: ["portrait", "landscape"],
    presentationStyle: "pageSheet",
  },
});

export const styles = getStyles(0, 0);
