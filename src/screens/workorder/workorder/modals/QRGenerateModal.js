// import React, {useEffect, useRef, useState} from 'react';
// import {
//   View,
//   Modal,
//   TouchableOpacity,
//   Text,
//   StyleSheet,
//   Platform,
//   TouchableWithoutFeedback,
//   Image,
// } from 'react-native';
// import RNQRGenerator from 'rn-qr-generator';
// import {captureRef} from 'react-native-view-shot';
// import RNFS from 'react-native-fs';
// import RNFetchBlob from 'rn-fetch-blob';
// import Toast from 'react-native-simple-toast';
// import {CameraRoll} from '@react-native-camera-roll/camera-roll';

// // Adjust these imports based on your project structure
// import Colors from '../../../../utils/Colors';
// import {WINDOWWIDTH} from '../../../../utils/constants';
// import {
//   FontsFamily,
//   FontsValues,
//   increaseIconSize,
// } from '../../../../utils/Values';
// import CustomIcon from '../../../../components/atoms/CustomIcon';
// import {useFontSize} from '../../../../components/FontSizeContext';

// const CloseImg = require('../../../../assets/Images/CloseOverlay.png');

// // Define your static URL for QR code generation
// // const Url =
// // AZURE_SHAREURL +
// // `#/WoDetails/${item.interfacenumber}/${item.Customer.id}/${User}/${encodedPass}/${Company}`;
// const staticURL = 'https://qa-app.9packsoftware.com/#/ImageShare'; // Replace with your actual static URL

// const QRGenerateModal = ({isVisible, requestClose, close, url}) => {
//   const qrRef = useRef(null);
//   const [qrCodeValue, setQRCodeValue] = useState('');
//   const [qrCodeCount, setQRCodeCount] = useState(1); // Initialize count state
//   const uniqueQRName = `staticURLQR_${qrCodeCount}`; // Generate unique name

//   const {fontSize, iconSize} = useFontSize();

//   const downloadQRCode = async () => {
//     try {
//       const uri = await captureRef(qrRef, {
//         format: 'png',
//         quality: 1.0,
//       });

//       const path = `${RNFS.PicturesDirectoryPath}/${uniqueQRName}.png`;

//       // For Android
//       if (Platform.OS === 'android') {
//         await RNFS.moveFile(uri, path);

//         // Trigger the media scanner
//         await RNFetchBlob.fs.scanFile([{path: path, mime: 'image/png'}]);
//         Toast.showWithGravity(
//           'File downloaded successfully.',
//           Toast.LONG,
//           Toast.TOP,
//         );

//         // Increment count after successful download
//         setQRCodeCount(prevCount => prevCount + 1);

//         requestClose();
//         // close();
//       }
//       // For iOS
//       else if (Platform.OS === 'ios') {
//         await CameraRoll.save(uri, {type: 'photo'});
//         Toast.showWithGravity(
//           'File downloaded successfully.',
//           Toast.LONG,
//           Toast.TOP,
//         );

//         // Increment count after successful download
//         setQRCodeCount(prevCount => prevCount + 1);

//         requestClose();
//         // close();
//       }
//     } catch (error) {
//       console.error('Error downloading QR code:', error);
//       Toast.showWithGravity('Download failed.', Toast.LONG, Toast.TOP);
//       requestClose();
//     }
//   };

//   const closeModal = () => {
//     requestClose();
//     // close();
//   };

//   React.useEffect(() => {
//     RNQRGenerator.generate({
//       value: url,
//       height: 200,
//       width: 200,
//     })
//       .then(response => {
//         const {uri, width, height, base64} = response;

//         setQRCodeValue(uri);
//       })
//       .catch(error => console.log('Cannot create QR code', error));
//   }, []);
//   return (
//     <Modal
//       animationType="fade"
//       supportedOrientations={['portrait', 'landscape']}
//       transparent={true}
//       visible={isVisible}
//       onRequestClose={closeModal}>
//       <TouchableOpacity style={styles.maindateView} onPress={closeModal}>
//         <TouchableWithoutFeedback>
//           <View style={styles.mainView}>
//             <View style={styles.modalView}>
//               <View
//                 style={{
//                   flexDirection: 'row',
//                   justifyContent: 'space-between',
//                 }}>
//                 <View>
//                   <Text style={styles.textStyleHeading}>
//                     QR Code Generation
//                   </Text>
//                 </View>

//                 <TouchableOpacity onPress={closeModal}>
//                   <CustomIcon
//                     imageUrl={CloseImg}
//                     imageStyle={styles.closeImg(iconSize)}
//                   />
//                 </TouchableOpacity>
//                 {/* </View> */}
//               </View>
//               <View ref={qrRef} style={styles.qrImageView}>
//                 {/* Display the QR code */}
//                 <Image
//                   source={{uri: qrCodeValue}}
//                   style={{width: 200, height: 200}}
//                   resizeMode="cover"
//                 />
//                 {/* <QRCode value={qrCodeValue} size={200} /> */}
//               </View>
//               <View style={styles.buttonsView}>
//                 <TouchableOpacity style={styles.btnView} onPress={closeModal}>
//                   <Text style={styles.textStyle}>Cancel</Text>
//                 </TouchableOpacity>
//                 <TouchableOpacity
//                   style={styles.btnView}
//                   onPress={downloadQRCode}>
//                   <Text style={styles.textStyle}>Download</Text>
//                 </TouchableOpacity>
//               </View>
//             </View>
//           </View>
//         </TouchableWithoutFeedback>
//       </TouchableOpacity>
//     </Modal>
//   );
// };

// const styles = StyleSheet.create({
//   maindateView: {
//     flex: 1,
//     alignItems: 'center',
//     backgroundColor: Colors.modalbgColor,
//     justifyContent: 'center',
//   },
//   mainView: {
//     width: (WINDOWWIDTH * 90) / 100,
//     height: 290,
//     justifyContent: 'center',
//     alignItems: 'center',
//   },
//   modalView: {
//     width: (WINDOWWIDTH * 90) / 100,
//     height: 290,
//     backgroundColor: Colors.white,
//     borderRadius: 8,
//     padding: 8,
//     justifyContent: 'space-around',
//   },
//   qrImageView: {
//     width: '95%',
//     alignSelf: 'center',
//     alignItems: 'center',
//   },
//   buttonsView: {
//     flexDirection: 'row',
//     width: '95%',
//     alignSelf: 'center',
//     justifyContent: 'space-between',
//   },

//   textStyleHeading: {
//     fontFamily: FontsFamily.SOFIAPROSEMIBOLD,
//     fontSize: FontsValues.SEMIMEDIUM,
//     letterSpacing: 0.5,
//     color: 'black',
//   },
//   btnView: {
//     width: '45%',
//     backgroundColor: '#E9EBEC',
//     // backgroundColor: Colors.blue7,
//     borderWidth: 1,
//     borderColor: 'black',
//     height: 35,
//     justifyContent: 'center',
//     alignItems: 'center',
//     borderRadius: 8,
//   },
//   textStyle: {
//     color: Colors.black,
//     fontFamily: FontsFamily.SOFIAPROMEDIUM,
//   },
//   closeImg: iconSize => ({
//     height: increaseIconSize(20, iconSize),
//     width: increaseIconSize(20, iconSize),
//     marginLeft: 5,
//   }),
// });

// export default QRGenerateModal;

import {View, Text} from 'react-native';
import React from 'react';

const QRGenerateModal = () => {
  return (
    <View>
      <Text>QRGenerateModal</Text>
    </View>
  );
};

export default QRGenerateModal;
