import {Dimensions, StyleSheet} from 'react-native';
import {FontsFamily} from '../../../utils/Values';

const windowWidth = Dimensions.get('window').width;
const windowHeight = Dimensions.get('window').height;

export const CommunicationRenderItemStyle = StyleSheet.create({
  openchatText: {
    fontSize: 16,
    color: '#000',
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
    color: 'grey',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  margView: {marginTop: 2},
  secRowAlign: {flexDirection: 'row', alignItems: 'center'},
  convDateText: {
    fontSize: 14,
    color: 'grey',
    fontFamily: FontsFamily.SOFIAPROREGULAR,
  },
  conversationName: {
    fontSize: 14,
    color: 'black',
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
  covImgView: {
    width: 35,
    height: 35,
    borderRadius: 35 / 2,
    backgroundColor: '#DDDDDD',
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
