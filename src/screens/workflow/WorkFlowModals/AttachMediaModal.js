import React from 'react';
import {View, Modal, TouchableOpacity, Image, Text, Alert} from 'react-native';
import Strings from '../../../utils/Strings';
import CustomText from '../../../components/atoms/CustomText';
import CustomTextInput from '../../../components/molecules/CustomTextInput';
import CustomButton from '../../../components/atoms/CustomButton';
import {WorkFlowModalStyles} from './WorkFlowModalStyles';
import {ModalPositions} from '../../../utils/Values';
import RNFS from 'react-native-fs';
import {getUserFromStorageAsync} from '../../../services/LocalStorage';
import {addWorkFlowNotesAsync} from '../../../services/NotesService';
import LoginStyles from '../../login/LoginStyles';
import {PostAttachMediaAsync} from '../../../services/WorkFlowService';
import Loader from '../../../utils/Loader';

const AttachMediaModal = ({
  handleAttachMediaModal,
  handleAttachMediaCloseModal,
  navigation,
  isVisible,
  setMediaModalVisible,
  handleNextPageNavigation,
  handleVideoPageNavigation,
  photoObj,
  route,
  Item,
  handleAddedNote,
  handleWorkflowAddedNote,
  handlenoteimg,
}) => {
  const {sono, custNo} = route.params;
  const workordStepId = Item.workorder_step_id;
  const workordworkFlowId = Item.work_order_workflow_id;

  const [base64Data, setBase64Data] = React.useState([]);
  const [selectedDocPickerModalVisible, setSelectedDocPickerModalVisible] =
    React.useState(false);
  const [title, setTitle] = React.useState('');
  const [discription, setDiscription] = React.useState('');
  const [isvalid, setisvalid] = React.useState(false);
  const [errTxt, seterrTxt] = React.useState('');
  const [NewfileType, setNewfileType] = React.useState('');
  const [NewfileName, setNewfileName] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const WorkFlowaddNoteFun = async () => {
    const user = await getUserFromStorageAsync(Strings.EMPID);
    console.log(user, 'user');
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
        console.log(res, 'line64');

        setDiscription('');
        setTitle('');
        setisvalid(false);
        Alert.alert('Note Added Successfully');
        handleWorkflowAddedNote(res.data);
        handleAttachMediaModal();
        setBase64Data([]);
        setLoading(false);
      } else {
        setisvalid(true);
        seterrTxt(res.reason);
      }
    } catch (err) {
      // Handle error
    }
  };

  const PostAttachmentMedia = async () => {
    setLoading(true);
    const user = await getUserFromStorageAsync(Strings.EMPID);
    // console.log(item.uri, 'line88');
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
      console.log(res, 'mmm104');
      if (res.success) {
        handlenoteimg(res?.data?.attachment);
        indexNo++;
        if (base64Data.length === indexNo) {
          console.log('nagesh testing');
          WorkFlowaddNoteFun();
        }
      }
    });
  };
  const convertToBase64 = React.useCallback(async () => {
    try {
      const fileUri = photoObj.image;
      const fileName = fileUri.split('/').pop();
      setNewfileName(fileName);
      console.log(fileName, 'line105');
      console.log(fileUri, 'tyooooo');
      const base64 = await RNFS.readFile(fileUri, 'base64');
      console.log('Base64 data:', base64); // Check the base64 data in the console
      const mimeType = base64.startsWith('/9j/') ? 'image/jpeg' : 'image/png';
      setNewfileType(mimeType);
      console.log(mimeType, '120line');
      const imageObj = {base64: base64, fileType: mimeType, fileName: fileName};
      // setBase64Data(base64);
      console.log(imageObj, 'iiiii125');
      setBase64Data(prevData => [...prevData, imageObj]);
    } catch (error) {
      console.log('Error converting image to base64:', error);
    }
  }, [photoObj.image]);

  const convertVideoToBase64 = async () => {
    try {
      const fileUri = photoObj.video;
      RNFS.readFile(fileUri, 'base64')
        .then(result => {
          console.log(result, 'result line75');
          setBase64Data(result);
        })
        .catch(err => {
          console.log(err, 'Error line77');
        });
      // console.log(fileUri, 'line72 in attachmodal');

      // console.log('Base64 data:', base64); // Check the base64 data in the console
      // setBase64Data(base64);
      // setBase64Data(prevData => [...prevData, base64]);
    } catch (error) {
      console.log('Error converting image to base64:', error);
    }
  };

  const handleSaveNoteAndAttachment = async () => {
    if (title.length === 0 || discription.length === 0) {
      setisvalid(true);
    } else {
      await PostAttachmentMedia();
      setisvalid(false);
    }
    // First, call the WorkFlowaddNoteFun function

    // Then, call the PostAttachmentMedia function
  };
  console.log(photoObj, 'finalimag');
  React.useEffect(() => {
    if (photoObj?.image) {
      convertToBase64();
    }
  }, [convertToBase64, photoObj]);

  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={isVisible}>
        <TouchableOpacity style={WorkFlowModalStyles.modalfirstaddnote}>
          <View style={WorkFlowModalStyles.centeredViewaddnote}>
            {!loading ? (
              <View style={WorkFlowModalStyles.attachmediamodalView}>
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
                          <Image
                            source={require('../../../assets/Images/camera.png')}
                            style={WorkFlowModalStyles.attachmediaIcons}
                          />
                          <Text style={WorkFlowModalStyles.photovideoattachTxt}>
                            {Strings.TAKEPHOTO}
                          </Text>
                        </View>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          setSelectedDocPickerModalVisible(true);
                        }}>
                        <View style={WorkFlowModalStyles.photoVideoAttachView}>
                          <Image
                            source={require('../../../assets/Images/docfilled.png')}
                            style={WorkFlowModalStyles.attachmediaIcons}
                          />
                          <Text style={WorkFlowModalStyles.photovideoattachTxt}>
                            {Strings.ATTACHDOCUMENT}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      <View style={WorkFlowModalStyles.photoVideoAttachView}>
                        <TouchableOpacity onPress={handleVideoPageNavigation}>
                          <Image
                            source={require('../../../assets/Images/videocam.png')}
                            style={WorkFlowModalStyles.attachmediacamIcons}
                          />
                          <Text style={WorkFlowModalStyles.recrdTxt}>
                            {Strings.RECORD}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  <View>
                    {isvalid === true && (
                      <View style={LoginStyles.errorTextView}>
                        <CustomText
                          txtStyle={LoginStyles.errorText}
                          text={'Fields Should Not Be Empty'}
                        />
                      </View>
                    )}
                  </View>
                  <View style={WorkFlowModalStyles.customTxtInptView}>
                    <CustomTextInput
                      style={WorkFlowModalStyles.customtxtnptTxt}
                      placeholder="Enter Title"
                      value={title}
                      onChangeText={text => {
                        setTitle(text);
                        setisvalid(false);
                      }}
                    />
                    <CustomTextInput
                      style={WorkFlowModalStyles.customtxtnptTxttitle}
                      multiline={true}
                      value={discription}
                      onChangeText={text => {
                        setDiscription(text);
                        setisvalid(false);
                      }}
                      placeholder={Strings.ENTERTEXT}
                    />
                  </View>
                  {base64Data.length > 0 && (
                    <View
                      style={{
                        flex: 1,
                        flexDirection: 'row',
                        paddingHorizontal: 30,
                      }}>
                      {base64Data.map((item, index) => (
                        <View style={{flexDirection: 'row', marginTop: 10}}>
                          <Image
                            key={index}
                            source={{
                              uri: photoObj?.image
                                ? `data:image/jpeg;base64,${item.base64}`
                                : `data:video/mp4;base64,${photoObj}`,
                            }}
                            style={{width: 100, height: 100}}
                          />
                        </View>
                      ))}
                    </View>
                  )}
                  <View style={WorkFlowModalStyles.addnotebuttons}>
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.addnotecustomButton2}
                      text={Strings.CANCEL}
                      imageUrl={require('../../../assets/Images/close.png')}
                      textStyle={WorkFlowModalStyles.addnotebuttonText2}
                      onClick={handleAttachMediaModal}
                    />
                    <CustomButton
                      btnStyle={WorkFlowModalStyles.customButtonaddnote}
                      imageUrl={require('../../../assets/Images/save.png')}
                      text={Strings.SAVE}
                      textStyle={WorkFlowModalStyles.addnotebuttonText}
                      onClick={handleSaveNoteAndAttachment}
                    />
                  </View>
                </View>
              </View>
            ) : (
              <Loader />
            )}
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

export default AttachMediaModal;
