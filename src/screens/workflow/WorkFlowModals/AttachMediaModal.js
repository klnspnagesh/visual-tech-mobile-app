import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Image,
  Text,
  ScrollView,
} from 'react-native';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import CustomTextInput from '../../../components/molecules/CustomTextInput';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {IconSizes, ModalPositions} from '../../../utils/Values';
import RNFS from 'react-native-fs';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {addWorkFlowNotesAsync} from '../../../services/NotesService';
import {IconNames} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {PostAttachMediaAsync} from '../../../services/WorkFlowService';
import Loader from '../../../utils/Loader';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './AttachPickerModal';
import {MimeTypeEnum, base64Prefix} from '../../../utils/Values';
import {WebView} from 'react-native-webview';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';

const AttachMediaModal = ({
  handleAttachMediaModal,
  handleAttachMediaCloseModal,
  navigation,
  isVisible,
  handleNextPageNavigation,
  handleVideoPageNavigation,
  photoObj,
  videoObj,
  route,
  Item,
  handleAddedNote,
  handleWorkflowAddedNote,
  handlenoteimg,
  action,
}) => {
  console.log(route, 'route');
  console.log(photoObj, 'line40');
  console.log(videoObj, 'line42');
  const {sono, custNo} = route.params;
  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;

  const [base64Data, setBase64Data] = React.useState([]);
  const [title, setTitle] = React.useState('');
  const [mediathumbnail, setmediathumbnail] = React.useState([]);
  const [discription, setDiscription] = React.useState('');
  const webviewRef = React.useRef(null);

  const [loading, setLoading] = React.useState(false);
  const [titleIsValid, setTitleIsValid] = React.useState(true);
  const [descriptionIsValid, setDescriptionIsValid] = React.useState(true);
  const [photoIsValid, setPhotoIsValid] = React.useState(true);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [imageindex, setImageindex] = React.useState(0);
  const [WoImage, SetWoImage] = React.useState('');
  const [workOrderAttachments, setWorkOrderAttachments] = React.useState('');

  const WorkFlowaddNoteFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    const Input = {
      content: discription,
      title: title,
      technician: user,
    };
    try {
      const res = await addWorkFlowNotesAsync(
        sono,
        workordworkFlowId,
        workordStepId,
        user,
        Input,
      );
      if (res?.success) {
        setDiscription('');
        setTitle('');

        handleWorkflowAddedNote(res.data);
        handleAttachMediaModal();
        setBase64Data([]);
        setLoading(false);
      } else {
      }
    } catch (err) {}
  };

  // const handleImageIndex = activeIndex => {
  //   setImageindex(activeIndex);
  //   // SetWoImage(workOrderAttachments[activeIndex]);
  //    setWorkOrderAttachments(it.uri);
  // };
  const handleimgChange = img => {
    console.log(img, 'vijay');
    setmediathumbnail([...mediathumbnail, img.thumbnail]);
    console.log([...mediathumbnail, img.thumbnail][0], 'vijay');

    // const newThumbnail = {
    //   base64: img.thumbnail,
    //   fileType: 'image/jpeg', // Adjust the file type if needed
    //   fileName: 'mediathumbnail.jpg', // Adjust the file name if needed
    // };

    // setBase64Data(prevData => [...prevData, newThumbnail]);
  };

  const PostAttachmentMedia = async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);

    let indexNo = 0;
    base64Data.map(async (item, index) => {
      const inpObj = {
        file_type: item.fileType,
        filename: item.fileName,
        content: item.base64,
        technician: JSON.parse(user),
        customer: custNo,
        workorder: sono,
        equipment: 0,
        workorder_workflow: workordworkFlowId,
        workorder_step: workordStepId,
      };

      const res = await PostAttachMediaAsync(inpObj);
      if (res.success) {
        handlenoteimg(res?.data?.attachment);
        indexNo++;
        if (base64Data.length === indexNo) {
          WorkFlowaddNoteFun();
        }
      }
    });
  };

  const convertToBase64 = React.useCallback(async () => {
    console.log(photoObj, 'line144');
    try {
      if (photoObj?.image) {
        const fileUri = photoObj.image;
        const fileName = fileUri.split('/').pop();
        const base64 = await RNFS.readFile(fileUri, 'base64');
        const mimeType = base64.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
        const imageObj = {
          base64: base64,
          fileType: mimeType,
          fileName: fileName,
        };
        setBase64Data(prevData => [...prevData, imageObj]);
      } else if (photoObj?.video) {
        const fileUri = photoObj.video;
        const fileName = fileUri.split('/').pop();
        // Check if the file exists before reading
        const fileExists = await RNFS.exists(fileUri);
        if (!fileExists) {
          console.error('Edited video file does not exist:', fileUri);
          return;
        }
        const base64 = await RNFS.readFile(fileUri, 'base64');
        const imageObj = {
          base64: base64,
          fileType: 'video/mp4',
          fileName: fileName,
        };
        console.log(imageObj, 'nageshkl');
        setBase64Data(prevData => [...prevData, imageObj]);
      }
    } catch (error) {
      console.log(error, '121line');
    }
  }, [photoObj]);

  // const handleSaveNoteAndAttachment = async () => {
  //   await PostAttachmentMedia();
  // };

  const handleSaveNoteAndAttachment = async () => {
    let isValid = true;

    if (title.length === 0) {
      setTitleIsValid(false);
      isValid = false;
    } else {
      setTitleIsValid(true);
    }

    if (discription.length === 0) {
      setDescriptionIsValid(false);
      isValid = false;
    } else {
      setDescriptionIsValid(true);
    }

    if (base64Data.length === 0) {
      setPhotoIsValid(false);
      isValid = false;
    } else {
      setPhotoIsValid(true);
    }

    if (isValid) {
      await PostAttachmentMedia();
    }
  };

  const combinedImages = [
    console.log(base64Data, 'nageshk'),
    ...base64Data.map(item => ({
      uri:
        item.fileType !== 'video/mp4'
          ? `data:image/jpeg;base64,${item.base64}`
          : `data:video/mp4;base64,${item.base64}`,
      type: item.fileType, // You might want to store the file type
    })),

    ...mediathumbnail.map(item => ({
      uri: item,
      type: 'image/jpeg', // You might need to adjust the type
    })),
  ];
  const navToImg = (it, index) => {
    console.log(it, 'image');
    setImageModalVisible(true);
    setImageindex(index);
    SetWoImage(it);
    setWorkOrderAttachments(it.uri);
  };

  React.useEffect(() => {
    convertToBase64();
  }, [convertToBase64]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <View style={WorkFlowModalStyles.modalfirstaddnote}>
          <View style={WorkFlowModalStyles.centeredViewaddnote}>
            {!loading ? (
              <View style={WorkFlowModalStyles.attachmediamodalView}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertextaddnote}
                    text={Strings.ATTACHMEDIAANDNOTE}
                  />
                  <TouchableOpacity onPress={handleAttachMediaModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote}
                    />
                  </TouchableOpacity>
                </View>

                <View>
                  <View style={WorkFlowModalStyles.photovideoattachIcon}>
                    <TouchableOpacity onPress={handleNextPageNavigation}>
                      <View style={WorkFlowModalStyles.photoVideoAttachView}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={IconSizes.LARGE}
                          style={{color: Colors.black3}}
                        />

                        <Text style={WorkFlowModalStyles.photovideoattachTxt}>
                          {Strings.TAKEPHOTO}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setSelectedDocPickerModalVisible(true, workordStepId);
                      }}>
                      <View style={WorkFlowModalStyles.photoVideoAttachView}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={IconSizes.LARGE}
                          style={{color: Colors.black3}}
                        />

                        <Text style={WorkFlowModalStyles.photovideoattachTxt}>
                          {Strings.ATTACHDOCUMENT}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <View style={WorkFlowModalStyles.photoVideoAttachView}>
                      <TouchableOpacity onPress={handleVideoPageNavigation}>
                        {/* handleVideoPageNavigation */}
                        <Icon
                          name={IconNames.VIDEOCAM}
                          size={25}
                          style={{color: Colors.black3}}
                        />
                        <Text style={WorkFlowModalStyles.recrdTxt}>
                          {Strings.RECORD}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowModalStyles.errMainView}>
                  {!titleIsValid && !descriptionIsValid && !photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.ENTERALLFIELDS}
                    </Text>
                  )}
                  {!titleIsValid && descriptionIsValid && !photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.ENTERTITLEPHOTO}
                    </Text>
                  )}
                  {!titleIsValid && !descriptionIsValid && photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.ENTERTITLEDESC}
                    </Text>
                  )}
                  {!titleIsValid && descriptionIsValid && photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.ENTERTITLE}
                    </Text>
                  )}
                  {titleIsValid && !descriptionIsValid && !photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.ENTERDESCPHOTO}
                    </Text>
                  )}
                  {titleIsValid && !descriptionIsValid && photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.ENTERDESC}
                    </Text>
                  )}
                  {titleIsValid && descriptionIsValid && !photoIsValid && (
                    <Text style={WorkFlowModalStyles.errtxt}>
                      {Strings.TAKEAPHOTO}
                    </Text>
                  )}
                </View>

                <View style={WorkFlowModalStyles.txtinptMainView}>
                  <View style={WorkFlowModalStyles.txtInptSubView}>
                    <CustomTextInput
                      style={WorkFlowModalStyles.customtxtnptTxt}
                      placeholder={Strings.ENTERINPTTITLE}
                      value={title}
                      onChangeText={text => {
                        setTitle(text);
                      }}
                    />
                    <View style={WorkFlowModalStyles.inptDivider} />
                    <CustomTextInput
                      style={WorkFlowModalStyles.customtxtnptTxttitle}
                      multiline={true}
                      value={discription}
                      onChangeText={text => {
                        setDiscription(text);
                      }}
                      placeholder={Strings.ENTERINPDESC}
                    />
                  </View>
                </View>

                <View style={WorkFlowModalStyles.firstView}>
                  {combinedImages.length > 0
                    ? (console.log(combinedImages, 'kkkk'),
                      (
                        <View style={WorkFlowModalStyles.secondView}>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={true}>
                            <View style={WorkFlowModalStyles.imgMainView}>
                              <View style={WorkFlowModalStyles.imgSubView}>
                                {combinedImages.map(
                                  (item, index) =>
                                    item?.uri?.length > 0 && (
                                      <TouchableOpacity>
                                        {/* key={index}//the commented code will be used in further implementation
                                        onPress={() => navToImg(item, index)}> */}
                                        <Image
                                          source={{
                                            uri:
                                              item?.type !== 'video/mp4'
                                                ? item.uri
                                                : 'https://picsum.photos/id/237/200/300',
                                          }}
                                          style={WorkFlowModalStyles.imgStyle}
                                        />
                                      </TouchableOpacity>
                                    ),
                                )}
                              </View>
                            </View>
                          </ScrollView>
                        </View>
                      ))
                    : ''}
                </View>
                {/* <View style={WorkFlowModalStyles.secondView}>
                  <ScrollView horizontal showsHorizontalScrollIndicator={true}>
                    <View style={WorkFlowModalStyles.imgMainView}>
                      <View style={WorkFlowModalStyles.imgSubView}>
                        {combinedImages.map((item, index) => (
                          <TouchableOpacity
                            key={index}
                            onPress={() => navToImg(item, index)}>
                            {item.type === 'image/jpeg' ||
                            item.type === 'image/png' ? (
                              <Image
                                source={{uri: item.uri}}
                                style={WorkFlowModalStyles.imgStyle}
                              />
                            ) : (
                              <Image
                                source={{
                                  uri: `data:image/jpeg;base64,${videoObj}`,
                                }}
                                style={{height: 40, width: 40}}
                              />
                            )}
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </ScrollView>
                </View> */}

                {/* <View style={{flex: 1}}>
                    <Image
                      source={{
                        uri: mediathumbnail,
                      }}
                      style={WorkFlowModalStyles.imgStyle}
                    />
                  </View> */}

                <View style={WorkFlowModalStyles.saveandclosebtnsView}>
                  <TouchableOpacity
                    style={WorkFlowModalStyles.addnotecustomButton2}
                    onPress={handleSaveNoteAndAttachment}>
                    <Icon
                      name={IconNames.SAVE}
                      size={IconSizes.VERYSMALL}
                      style={WorkFlowModalStyles.saveIcon}
                    />
                    <Text style={WorkFlowModalStyles.addnotebuttonText2}>
                      {Strings.SAVE}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={WorkFlowModalStyles.addnotecustomButton2}
                    onPress={handleAttachMediaModal}>
                    <Icon
                      name={IconNames.CLOSE}
                      size={IconSizes.VERYSMALL}
                      style={WorkFlowModalStyles.closeIcon}
                    />
                    <Text style={WorkFlowModalStyles.addnotebuttonText2}>
                      {Strings.CANCEL}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <Loader />
            )}
          </View>
        </View>
      </Modal>

      <AttachPickerModal
        handleAttachPickerModal={() => setSelectedDocPickerModalVisible(false)}
        handleAttachPickerCloseModal={selectedDocPickerModalVisible}
        navigation={navigation}
        route={route}
        selectedStep={Item}
        mediapicker="true"
        handleMediaImg={handleimgChange}
        // handleimg={handleimgChange}
      />
      <WoListImageModal
        ImageModal={() => setImageModalVisible(false)}
        handleImage={ImageModalVisible}
        activeObject={WoImage}
        customerNum={custNo}
        workOrderAttachments={workOrderAttachments}
        SetActiveObject={SetWoImage}
        Index={imageindex}
        //  handleImageIndex={handleImageIndex}
      />
    </View>
  );
};

export default AttachMediaModal;
