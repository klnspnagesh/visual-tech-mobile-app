import {Dimensions, StyleSheet} from 'react-native';
import {FontsFamily} from '../../../utils/Values';
import Colors from '../../../utils/Colors';

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

export const CommunicationRenderItemStyle = StyleSheet.create({
  openchatText: {
    fontSize: 16,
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
    fontSize: 12,
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPROMEDIUM,
  },
  margView: {marginTop: 2},
  secRowAlign: {flexDirection: 'row', alignItems: 'center'},
  convDateText: {
    fontSize: 14,
    color: Colors.details,
    fontFamily: FontsFamily.SOFIAPROBOLD,
  },
  conversationName: {
    fontSize: 14,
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
  },
  coversationCardView: {
    marginBottom: 10,
    height: (windowHeight * 5) / 100,
    alignSelf: 'center',
    paddingHorizontal: 10,
    justifyContent: 'center',
    width: (windowWidth * 95) / 100,
  },
  userIconStyle: {width: 35, height: 35},
  smallIconStyle: {width: 8, height: 10},
});
