import { StyleSheet } from "react-native";
import { moderateScale, scale } from "../../../../utils/Responsive";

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
    fontSize: 14,
    color: "#555"
  },
  scheduleRow: {
    marginTop: 10
  },
  scheduleText: {
    fontSize: 14,
    color: "#555"
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 15
  },
    touchWrapper: {
      paddingHorizontal: scale(4),
      borderRadius: moderateScale(8),
      justifyContent: 'center',
      alignItems: 'center',
      // paddingVertical:scale(2)
    },
});

export default styles;  