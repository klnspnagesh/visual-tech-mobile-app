import React from 'react';
import {View, TouchableOpacity, Image, StyleSheet} from 'react-native';
import FastImage from 'react-native-fast-image';
import {FlexProps, IconSizes, increaseIconSize} from '../../../utils/Values';
import Workorderstyles from './WorkorderStyles';
import {PICK_MEDIA} from '../../../utils/constants';
import FileViewer from 'react-native-file-viewer';
import {useFontSize} from '../../../components/FontSizeContext';

const WoListAttachments = ({data}) => {
  console.log(data,'dfkjdferwe8runvmc')
  const {fontSize, iconSize} = useFontSize();

  const showPdfFun = async data => {
    FileViewer.open(data.original_file_path)
      .then(() => {})
      .catch(error => {});
  };
  return (
    <View>
      
      <View style={styles.mainView}>
        {data?.file_type?.includes(PICK_MEDIA.APPLICATION) ? (
          <View>
            {data?.file_type?.includes(PICK_MEDIA.PDF) && (
              <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
                <Image
                  source={require('../../../assets/Images/pdfimg.jpg')}
                  style={styles.pdfwordIcon(iconSize)}
                />
              </TouchableOpacity>
            )}
            {data?.file_type?.includes(PICK_MEDIA.MSWORD) && (
              <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
                <Image
                  source={require('../../../assets/Images/word.png')}
                  style={styles.pdfwordIcon(iconSize)}
                />
              </TouchableOpacity>
            )}

            {data?.file_type?.includes(PICK_MEDIA.EXCEL) && (
              <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
                <Image
                  source={require('../../../assets/Images/excel.png')}
                  style={styles.excelandText(iconSize)}
                />
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.mainView}>
            {data?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
              <Image
                source={require('../../../assets/Images/videoimage.png')}
                style={styles.pdfwordIcon(iconSize)}
              />
            ) : data?.file_type?.includes(PICK_MEDIA.AUDIO) ? (
              // <TouchableOpacity key={data.ID}>
              <Image
                source={require('../../../assets/Images/audio.png')}
                style={styles.audioImg(iconSize)}
              />
            ) : (
              // </TouchableOpacity>
              <View>
                {data?.file_type?.includes(PICK_MEDIA.TEXT) ? (
                  <TouchableOpacity key={data.ID}>
                    <Image
                      source={require('../../../assets/Images/Notes.png')}
                      style={styles.excelandText(iconSize)}
                    />
                  </TouchableOpacity>
                ) : (
                  <FastImage
                    key={data?.id}
                    source={{
                      uri: data?.file_path.includes('storage')
                        ? `file://${data?.file_path}`
                        : data?.file_path,
                      priority: FastImage.priority.normal,
                    }}
                    style={[
                      Workorderstyles.imageStyle(iconSize),
                      {
                        transform: [
                          {
                            rotate:
                              data?.attachment_name?.includes('undefined') ||
                              data?.attachment_name?.includes('Screenshot')
                                ? '0deg'
                                : '0deg',
                          },
                        ], // Rotate the image 90 degrees to the right
                      },
                    ]}
                  />
                )}
              </View>
            )}
          </View>
        )}
      </View>
    </View>
  );
};

export default WoListAttachments;
const styles = StyleSheet.create({
  mainView: {flexDirection: FlexProps.DIRECTIONROW},
  pdfwordIcon: iconSize => ({
    marginLeft: 3,
    height: increaseIconSize(IconSizes.SIZE48, iconSize),
    width: increaseIconSize(IconSizes.SIZE48, iconSize),
  }),
  excelandText: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE45, iconSize),
    width: increaseIconSize(IconSizes.SIZE45, iconSize),
    marginTop: 3,
    marginLeft: 3,
    borderRadius: 5,
  }),
  audioImg: iconSize => ({
    height: increaseIconSize(IconSizes.SIZE38, iconSize),
    width: increaseIconSize(IconSizes.SIZE38, iconSize),
  }),
});

// import React, { useEffect, useState } from 'react';
// import { View, TouchableOpacity, Image, StyleSheet } from 'react-native';
// import FastImage from 'react-native-fast-image';
// import { FlexProps, IconSizes, increaseIconSize } from '../../../utils/Values';
// import Workorderstyles from './WorkorderStyles';
// import { PICK_MEDIA } from '../../../utils/constants';
// import FileViewer from 'react-native-file-viewer';
// import { useFontSize } from '../../../components/FontSizeContext';
// import { getExif } from 'react-native-exif';

// const WoListAttachments = ({ data }) => {

//   const [imageRotation, setImageRotation] = useState('0deg');
//   const { fontSize, iconSize } = useFontSize();

//   useEffect(() => {
//     // Check EXIF data for orientation when component mounts
//     if (data?.file_path && data?.file_type && !data?.file_type.includes(PICK_MEDIA.APPLICATION)) {
//       handleImageOrientation(data?.file_path);
//     }
//   }, [data]);

//   const showPdfFun = async (data) => {
//     FileViewer.open(data.original_file_path)
//       .then(() => { })
//       .catch((error) => { });
//   };

//   // Function to handle image orientation based on EXIF data
//   const handleImageOrientation = async (filePath) => {
//     try {
//       const exifData = await getExif(filePath);
//       if (exifData && exifData.Orientation) {
//         // Adjust rotation based on EXIF orientation value
//         switch (exifData.Orientation) {
//           case 6: // Rotate 90 degrees
//             setImageRotation('-90deg');
//             break;
//           case 3: // Rotate 180 degrees
//             setImageRotation('180deg');
//             break;
//           case 8: // Rotate 270 degrees
//             setImageRotation('90deg');
//             break;
//           default:
//             setImageRotation('0deg');
//             break;
//         }
//       }
//     } catch (error) {

//       setImageRotation('0deg'); // Default to no rotation if EXIF data fails
//     }
//   };

//   return (
//     <View>
//       <View style={styles.mainView}>
//         {data?.file_type?.includes(PICK_MEDIA.APPLICATION) ? (
//           <View>
//             {data?.file_type?.includes(PICK_MEDIA.PDF) && (
//               <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
//                 <Image
//                   source={require('../../../assets/Images/pdfimg.jpg')}
//                   style={styles.pdfwordIcon(iconSize)}
//                 />
//               </TouchableOpacity>
//             )}
//             {data?.file_type?.includes(PICK_MEDIA.MSWORD) && (
//               <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
//                 <Image
//                   source={require('../../../assets/Images/word.png')}
//                   style={styles.pdfwordIcon(iconSize)}
//                 />
//               </TouchableOpacity>
//             )}
//             {data?.file_type?.includes(PICK_MEDIA.EXCEL) && (
//               <TouchableOpacity key={data.ID} onPress={() => showPdfFun(data)}>
//                 <Image
//                   source={require('../../../assets/Images/excel.png')}
//                   style={styles.excelandText(iconSize)}
//                 />
//               </TouchableOpacity>
//             )}
//           </View>
//         ) : (
//           <View style={styles.mainView}>
//             {data?.file_type?.includes(PICK_MEDIA.VIDEO) ? (
//               <Image
//                 source={require('../../../assets/Images/videoimage.png')}
//                 style={styles.pdfwordIcon(iconSize)}
//               />
//             ) : data?.file_type?.includes(PICK_MEDIA.AUDIO) ? (
//               <Image
//                 source={require('../../../assets/Images/audio.png')}
//                 style={styles.audioImg(iconSize)}
//               />
//             ) : (
//               <View>
//                 {data?.file_type?.includes(PICK_MEDIA.TEXT) ? (
//                   <TouchableOpacity key={data.ID}>
//                     <Image
//                       source={require('../../../assets/Images/Notes.png')}
//                       style={styles.excelandText(iconSize)}
//                     />
//                   </TouchableOpacity>
//                 ) : (
//                   <FastImage
//                     key={data?.id}
//                     source={{
//                       uri: data?.file_path.includes('storage')
//                         ? `file://${data?.file_path}`
//                         : data?.file_path,
//                       priority: FastImage.priority.normal,
//                     }}
//                     style={[
//                       Workorderstyles.imageStyle(iconSize),
//                       {
//                         transform: [{ rotate: imageRotation }],
//                       },
//                     ]}
//                   />
//                 )}
//               </View>
//             )}
//           </View>
//         )}
//       </View>
//     </View>
//   );
// };

// export default WoListAttachments;

// const styles = StyleSheet.create({
//   mainView: { flexDirection: FlexProps.DIRECTIONROW },
//   pdfwordIcon: (iconSize) => ({
//     marginLeft: 3,
//     height: increaseIconSize(IconSizes.SIZE48, iconSize),
//     width: increaseIconSize(IconSizes.SIZE48, iconSize),
//   }),
//   excelandText: (iconSize) => ({
//     height: increaseIconSize(IconSizes.SIZE45, iconSize),
//     width: increaseIconSize(IconSizes.SIZE45, iconSize),
//     marginTop: 3,
//     marginLeft: 3,
//     borderRadius: 5,
//   }),
//   audioImg: (iconSize) => ({
//     height: increaseIconSize(IconSizes.SIZE38, iconSize),
//     width: increaseIconSize(IconSizes.SIZE38, iconSize),
//   }),
// });
