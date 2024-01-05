import {Dimensions, StyleSheet} from 'react-native';
import {FontsFamily, FontsValues,CustModal} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {COM_TAB} from '../../../utils/constants';

// const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

export const CommunicationRenderItemStyle = StyleSheet.create({
  openchatText: {
    fontSize: FontsValues.SEMIMEDIUM,
    color: Colors.black,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  openChatButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  authorText: {
    marginLeft: 5,
    fontSize: FontsValues.SEMISMALL,
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  margView: {marginTop: 2},
  secRowAlign: {flexDirection: 'row', alignItems: 'center'},
  convDateText: {
    fontSize: FontsValues.SMALL,
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  conversationName: {
    fontSize: FontsValues.SMALL,
    color: Colors.black3,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  rowAlign: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  rowViewWithSpace: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  covJustCon: {
    width: '98%',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  converstaionAlignVIew: {
    alignSelf: 'center',
    justifyContent: 'center',
    width: '13%',
  },
  conversationInnerView: {
    flexDirection: 'row',
    alignSelf: 'center',
    justifyContent: 'flex-start',
    width: '90%',
  },
  conversationMainView: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    // backgroundColor: 'green',
    borderBottomWidth: 1,
    // padding: 10,

    // borderRadius: 5,
    borderColor: Colors.gray4,
  },
  coversationCardView: page => ({
    marginBottom: 10,
    height: (windowHeight * 5) / 100,
    alignSelf: 'center',
    paddingHorizontal: page === COM_TAB ? 10 : 5,
    justifyContent: 'center',
    width: CustModal.CALLCHATLOCHEIGHT,
    /** below line is useful for another functionality dont remove it */
    // page === COM_TAB ? (windowWidth * 95) / 100 : windowWidth,
  }),
  userIconStyle: {width: 35, height: 35},
  smallIconStyle: {width: 8, height: 10},
});
