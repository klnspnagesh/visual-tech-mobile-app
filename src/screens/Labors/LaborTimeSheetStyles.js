import { StyleSheet } from "react-native";
import { FontsFamily, FontsValues, increaseFontSize } from "../../utils/Values";
import Colors from "../../utils/Colors";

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
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
    paddingLeft: 14,
  }),

  timeHeaderCol: {
    width: 90,
    alignItems: "center",
    justifyContent: "center",
  },

  timeCol: {
    width: 90,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#eee",
    paddingVertical: 2,
    paddingHorizontal: 8,
    borderRadius: 6,
    backgroundColor: "#fafafa",
    justifyContent: "center",
  },

  timeColFlagged: {
    borderColor: Colors.red,
  },

  timeText: { fontSize: increaseFontSize(FontsValues.SMALL, fontSize), color: "#333", textAlign: "center" },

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

  totalColText: { fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize), color: "#555", fontWeight: "600", textAlign: "center" },

  woText: { fontSize: increaseFontSize(FontsValues.SMALL, fontSize), fontWeight: "600", color: Colors.blue7, textDecorationLine: "underline", flex: 1 },
  activityText: { fontSize: increaseFontSize(FontsValues.SMALL, fontSize), color: "#444", fontWeight: "700", textAlign: "center" },
  statusDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: "#444", marginLeft: 4 },

  card: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 12,
    backgroundColor: "#fff",
    overflow: "hidden",
  },

  emptyView: { padding: 20, alignItems: "center" },
  emptyText: { fontSize: increaseFontSize(FontsValues.SMALL, fontSize), color: "#777" },

  /* ── page header ── */
  mainView: {
    height: 30,
    flexDirection: "row",
    paddingHorizontal: 5,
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
    position: "absolute",
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: "center",
    alignItems: "center",
    pointerEvents: "none",
  },

  editButtonView: {
    width: 36,
    alignItems: "center",
    justifyContent: "center",
  },

  headerTextView: {
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
    letterSpacing: 0.5,
    fontFamily: FontsFamily.SOFIAPROBOLD,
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
    width: "60%",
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
    elevation: 5,
  },

  /* ── floating current total bar (unlock mode) — sits to the left of floatingBottom ── */
  floatingCurrentTotal: {
    backgroundColor: "#555",
    marginRight: 8,
  },

  bottomLabel: {
    fontSize: increaseFontSize(FontsValues.SMALLMEDIUM, fontSize),
    letterSpacing: 0.5,
    fontWeight: "600",
    color: "white",
  },

  bottomValue: {
    fontSize: increaseFontSize(FontsValues.SEMIMEDIUM, fontSize),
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
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontWeight: "700",
    color: Colors.blue7,
    textDecorationLine: "underline",
  },

  woHeaderText: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontWeight: "700",
    color: Colors.blue7,
    textDecorationLine: "underline",
    marginBottom: 6,
  },

  woNameText: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
  wfRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
  },

  wfName: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontWeight: "600",
    color: "#222",
    flex: 1,
  },

  totalHrsLabel: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
    color: "#555",
  },

  totalHrsValue: {
    fontSize: increaseFontSize(FontsValues.SMALL, fontSize),
    fontWeight: "700",
    color: "#222",
  },

  /* Date group */
  dateGroup: {
    paddingLeft: 18,
    paddingBottom: 4,
  },

  dateGroupText: {
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
    fontSize: increaseFontSize(FontsValues.FONTSIZE13, fontSize),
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
