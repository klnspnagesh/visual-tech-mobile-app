import { StyleSheet } from 'react-native';
import Colors from '../../utils/Colors';
import { theme } from '../../theme';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 2,
    borderBottomColor: Colors.blue7,
    backgroundColor: Colors.white,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSpacer: {
    width: 38,
  },
  pressed: {
    opacity: 0.5,
  },
  headerTitle: {
    flex: 1,
    fontSize: theme.fontSize.xl,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 12,
    paddingTop: 4,
    paddingBottom: 8,
  },
  fieldErrorText: {
    color: Colors.red,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
  fieldCheckingText: {
    color: Colors.gray2,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
  fieldValidText: {
    color: Colors.successText,
    fontSize: theme.fontSize.px13,
    marginTop: 2,
    marginLeft: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionTitle: {
    flexShrink: 1,
    fontSize: theme.fontSize.px17,
    fontFamily: theme.fontFamily.bold,
    color: Colors.black,
    marginLeft: 8,
  },
  equipmentEmptyCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 28,
    paddingHorizontal: 20,
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    marginBottom: 4,
  },
  equipmentEmptyTitle: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
    textAlign: 'center',
    marginTop: 12,
  },
  equipmentEmptySubtitle: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
    textAlign: 'center',
    marginTop: 4,
  },
  equipCardContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.gray5,
    borderRadius: 8,
    marginBottom: 4,
    overflow: 'hidden',
  },
  equipCardInfo: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  equipCardTitle: {
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.medium,
    color: Colors.black,
  },
  equipCardDetail: {
    fontSize: theme.fontSize.xs,
    fontFamily: theme.fontFamily.regular,
    color: Colors.gray6,
    marginTop: 2,
  },
  equipCardRemove: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dimWrapper: {
    position: 'relative',
  },
  dimOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,.2)',
    borderRadius: 8,
  },
  laborCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.gray4,
    borderRadius: 8,
    backgroundColor: Colors.white,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: 6,
  },
  laborIconCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: Colors.gray4,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.white,
  },
  laborInterfaceNumber: {
    flex: 1,
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  laborValuesCol: {
    alignItems: 'flex-end',
  },
  laborAmount: {
    fontFamily: theme.fontFamily.medium,
    fontSize: theme.fontSize.sm,
    color: Colors.black3,
  },
  laborHours: {
    fontFamily: theme.fontFamily.regular,
    fontSize: theme.fontSize.px11,
    color: Colors.gray6,
    marginTop: 2,
  },
  laborDeleteButton: {
    borderWidth: 1.5,
    borderColor: Colors.blue7,
    borderRadius: 10,
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
});

export default styles;
