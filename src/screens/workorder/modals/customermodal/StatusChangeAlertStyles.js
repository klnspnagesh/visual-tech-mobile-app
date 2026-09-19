import {StyleSheet} from 'react-native';
import Colors from '../../../../utils/Colors';
import {theme} from '../../../../theme';
import {
  CustModal,
  paddingValues,
  JustifyContentProps,
  FlexProps,
  scaleIconBox,
} from '../../../../utils/Values';

export const StatusChangeAlertStyles = StyleSheet.create({
  mainView: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.modalbgColor,
  },

  viewAlign1: {
    display: 'flex',
    justifyContent: 'center',
    maxWidth: '95%',
  },

  viewAlign2: {
    backgroundColor: '#fff',
    borderRadius: 5,
  },

  viewAlign3: {
    display: 'flex',
    justifyContent: 'space-between',
    flexDirection: 'row',
    width: '90%',
    padding: 10,
  },

  fisrtView: {flexDirection: 'row'},
  modalView: {
    margin: 20,
    backgroundColor: Colors.white,
    marginTop: 10,
    shadowColor: Colors.shadow,
    height: CustModal.HEIGHT,
    width: CustModal.WIDTH,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    borderRadius: 2,
  },
  ImageGalleryView: {
    padding: paddingValues.PADDING_10,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  custdescTxtStyle: {
    letterSpacing: theme.letterSpacing.tight,
    paddingHorizontal: 10,
    color: Colors.black3,
    fontSize: theme.fontSize.sm,
    fontFamily: theme.fontFamily.regular,
    bottom: 10,
    marginBottom: 10,
  },
  ImageGallerytxt: {
    paddingHorizontal: 5,
    color: Colors.black3,
    fontFamily: theme.fontFamily.bold,
    fontSize: theme.fontSize.base,
    marginTop: 10,
    marginLeft: 5,
  },
  closeIcon: {
    height: theme.iconSize.base,
    width: theme.iconSize.base,
    marginTop: 8,
    position: 'absolute',
    right: -40,
  },
  closestepsIcon: iconSize => ({
    height: scaleIconBox(theme.iconSize.base),
    width: scaleIconBox(theme.iconSize.base),
    position: 'absolute',
    right: -40,
  }),
  locationIcon: {
    height: 15,
    width: 15,
  },
  custImage: {
    height: 40,
    width: 40,
    marginTop: 2,
  },
  footerView: {
    width: '100%',
    height: 50,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  callView: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderRightWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  calltxtStyle: {
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.tight,
  },
  chatViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  chatTxtStyle: {
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.tight,
  },
  locationViewStyle: {
    flexDirection: FlexProps.DIRECTIONROW,
    borderColor: Colors.iconColor,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    width: CustModal.CALLCHATLOCWIDTH,
    height: CustModal.CALLCHATLOCHEIGHT,
    alignItems: JustifyContentProps.CONTENTCENTER,
    justifyContent: JustifyContentProps.CONTENTCENTER,
  },
  locationTxtStyle: {
    fontSize: theme.fontSize.xs,
    color: Colors.black3,
    marginLeft: 5,
    lineHeight: 18,
    fontFamily: theme.fontFamily.medium,
    letterSpacing: theme.letterSpacing.tight,
  },
});
