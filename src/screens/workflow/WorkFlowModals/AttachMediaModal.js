import React from 'react';
import {
  View,
  Modal,
  TouchableOpacity,
  Image,
  Text,
  ScrollView,
  Alert,
  Platform,
} from 'react-native';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {
  IconSizes,
  ModalPositions,
  increaseIconSize,
} from '../../../utils/Values';
import RNFS from 'react-native-fs';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {addWorkFlowNotesAsync} from '../../../services/NotesService';
import {IconNames} from '../../../utils/Values';
import Colors from '../../../utils/Colors';
import {PostAttachMediaAsync} from '../../../services/WorkFlowService';
import Loader from '../../../utils/Loader';
import Icon from 'react-native-vector-icons/Ionicons';
import AttachPickerModal from './AttachPickerModal';
import {WoListImageModal} from '../../workorder/modals/wolistimagemodal/WoListImageModal';
import {notesTagsTypes} from '../../../utils/constants';
import {useFontSize} from '../../../components/FontSizeContext';
import {checkWorkOrderAttachmentExists} from '../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { TouchableWithoutFeedback } from 'react-native';
import { Keyboard } from 'react-native';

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
  const {fontSize, iconSize} = useFontSize();
  const {sono, custNo} = route.params;
  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;

  const [base64Data, setBase64Data] = React.useState([]);
  const [title, setTitle] = React.useState('');
  const [mediathumbnail, setmediathumbnail] = React.useState([]);
  const [discription, setDiscription] = React.useState('');

  const [loading, setLoading] = React.useState(false);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [ImageModalVisible, setImageModalVisible] = React.useState(false);
  const [WoImage, SetWoImage] = React.useState('');
  const [notused] = React.useState(WorkFlowaddNoteFun || notused);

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

  const handleimgChange = img => {
    setmediathumbnail([...mediathumbnail, img.thumbnail]);
  };

  const PostAttachmentMedia = async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);

    let indexNo = 0;
    base64Data.map(async (item, index) => {
      const inpObj = {
        file_type: item.fileType,
        filename: workordStepId + '_' + item.fileName,
        content: item.base64,
        work_order_id: sono,
        reference_id: workordStepId,
        reference_type: notesTagsTypes.work_order_step,
        uuid: '',
              created_date:`${new Date()}`
      };
      const ifFileExists = await checkWorkOrderAttachmentExists(
        inpObj.reference_id,
        inpObj.filename,
      );
      if (ifFileExists) {
        Alert.alert('File Already Exsits!');
        return;
      } else {
        const res = await PostAttachMediaAsync(inpObj);

        if (res.success) {
          handlenoteimg(res?.data?.attachment);
          indexNo++;
          handleAttachMediaModal();
          setBase64Data([]);
          setLoading(false);
          if (base64Data.length === indexNo) {
          }
        }
      }
    });
  };

  const convertToBase64 = React.useCallback(async () => {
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
          return;
        }
        const base64 = await RNFS.readFile(fileUri, 'base64');
        const imageObj = {
          base64: base64,
          fileType: 'video/mp4',
          fileName: fileName,
        };
        setBase64Data(prevData => [...prevData, imageObj]);
      }
    } catch (error) {}
  }, [photoObj]);

  const handleSaveNoteAndAttachment = async () => {
    await PostAttachmentMedia();
  };

  const combinedImages = [
    ...base64Data.map(item => ({
      uri:
        item.fileType !== 'video/mp4'
          ? `data:image/jpeg;base64,${item.base64}`
          : `data:video/mp4;base64,${item.base64}`,
      type: item.fileType,
    })),

    ...mediathumbnail.map(item => ({
      uri: item,
      type: 'image/jpeg',
    })),
  ];

  React.useEffect(() => {
    convertToBase64();
  }, [convertToBase64]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        supportedOrientations={['portrait', 'landscape']}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
      <KeyboardAvoidingView
             style={{flex: 1}}
             behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
             keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
             >
              <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <View style={WorkFlowModalStyles.modalfirstaddnote}>
          <View style={WorkFlowModalStyles.centeredViewaddnote}>
            {!loading ? (
              <View style={WorkFlowModalStyles.attachmediamodalView}>
                <View style={WorkFlowModalStyles.txtView}>
                  <CustomText
                    txtStyle={WorkFlowModalStyles.headertextaddnote(fontSize)}
                    text={Strings.ATTACHMEDIAANDNOTE}
                  />
                  <TouchableOpacity onPress={handleAttachMediaModal}>
                    <Image
                      source={require('../../../assets/Images/close.png')}
                      style={WorkFlowModalStyles.closeImgaddnote(iconSize)}
                    />
                  </TouchableOpacity>
                </View>

                <View>
                  <View style={WorkFlowModalStyles.photovideoattachIcon}>
                    <TouchableOpacity
                      onPress={handleNextPageNavigation}
                      hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                      <View style={WorkFlowModalStyles.photoVideoAttachView}>
                        <Icon
                          name={IconNames.CAMERA}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.black3}}
                        />

                        <Text
                          style={WorkFlowModalStyles.photovideoattachTxt(
                            fontSize,
                          )}>
                          {Strings.TAKEPHOTO}
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => {
                        setSelectedDocPickerModalVisible(true, workordStepId);
                      }}
                      hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                      <View style={WorkFlowModalStyles.photoVideoAttachView}>
                        <Icon
                          name={IconNames.DOCUMENT}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.black3}}
                        />

                        <Text
                          style={WorkFlowModalStyles.photovideoattachTxt(
                            fontSize,
                          )}>
                          {Strings.ATTACHDOCUMENT}
                        </Text>
                      </View>
                    </TouchableOpacity>
                    <View style={WorkFlowModalStyles.photoVideoAttachView}>
                      <TouchableOpacity
                        onPress={handleVideoPageNavigation}
                        hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                        {/* handleVideoPageNavigation */}
                        <Icon
                          name={IconNames.VIDEOCAM}
                          size={increaseIconSize(IconSizes.LARGE, iconSize)}
                          style={{color: Colors.black3}}
                        />
                        <Text style={WorkFlowModalStyles.recrdTxt(fontSize)}>
                          {Strings.RECORD}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>

                <View style={WorkFlowModalStyles.firstView}>
                  {combinedImages.length > 0
                    ? (console.assert(
                        'Logger Info trace in WorkFlowaddNoteFun : ',
                        combinedImages,
                      ),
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
                                        <Image
                                          source={{
                                            uri:
                                              item?.type !== 'video/mp4'
                                                ? item.uri
                                                : 'https://picsum.photos/id/237/200/300',
                                          }}
                                          style={WorkFlowModalStyles.imgStyle(
                                            iconSize,
                                          )}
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

                <View style={WorkFlowModalStyles.saveandclosebtnsView}>
                  <TouchableOpacity
                    style={WorkFlowModalStyles.addnotecustomButton2}
                    onPress={handleSaveNoteAndAttachment}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <Icon
                      name={IconNames.SAVE}
                      size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                      style={WorkFlowModalStyles.saveIcon}
                    />
                    <Text
                      style={WorkFlowModalStyles.addnotebuttonText2(fontSize)}>
                      {Strings.SAVE}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={WorkFlowModalStyles.addnotecustomButton2}
                    onPress={handleAttachMediaModal}
                    hitSlop={{top: 30, bottom: 30, left: 30, right: 30}}>
                    <Icon
                      name={IconNames.CLOSE}
                      size={increaseIconSize(IconSizes.VERYSMALL, iconSize)}
                      style={WorkFlowModalStyles.closeIcon}
                    />
                    <Text
                      style={WorkFlowModalStyles.addnotebuttonText2(fontSize)}>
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
        </TouchableWithoutFeedback>
        </KeyboardAvoidingView>
        {selectedDocPickerModalVisible && (<AttachPickerModal
          handleAttachPickerModal={() =>
            setSelectedDocPickerModalVisible(false)
          }
          handleAttachPickerCloseModal={selectedDocPickerModalVisible}
          navigation={navigation}
          route={route}
          selectedStep={Item}
          mediapicker="true"
          handleMediaImg={handleimgChange}
          reference_id={workordStepId}
          reference_type={notesTagsTypes.work_order_step}
        />)}
        {ImageModalVisible && <WoListImageModal
          ImageModal={() => setImageModalVisible(false)}
          handleImage={ImageModalVisible}
          activeObject={WoImage}
          customerNum={custNo}
          workOrderAttachments={0}
          SetActiveObject={SetWoImage}
          Index={0}
        />}
      </Modal>
    </View>
  );
};

export default AttachMediaModal;
