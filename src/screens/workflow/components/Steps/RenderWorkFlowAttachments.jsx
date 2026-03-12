import { View, Text, Platform, Alert } from 'react-native'
import React, { useState, useEffect, useCallback } from 'react'
import { WorkFlowStyles } from '../../WorkFlowStyles';
import WorkFlowAttachments from '../../WorkFlowAttachments';
import AttachPickerModal from '../../WorkFlowModals/AttachPickerModal';
import { checkStepRules } from '../../CheckStepRules';
import { ContentTypes, DocumentPickerTabs, notesTagsTypes } from '../../../../utils/constants';
import { emailValidation, mobileNumberValidation } from '../../../../utils/MobileEmailValidations';
import { updateStepComplete } from '../../../../sqlDatabase/LocalDbComponents/WorkflowsRepository';
import { PostAttachMediaAsync } from '../../../../services/WorkFlowService';
import { MathTruncHandler } from '../../../../components/MathTruncHandler';
import CameraModal from '../../CameraModal';
import VideoModal from '../../VideoModal';
import { compressImagefun, originalImageCompressFun } from '../../../../components/organisms/CompressFunction';
import { generateUuidGlobal } from '../../../../services/Uuid';
import { getUserFromStorageAsync } from '../../../../services/LocalStorage';
import { checkWorkOrderAttachmentExists } from '../../../../sqlDatabase/LocalDbComponents/DbAttachments';
import { storeLocalDeviceAttachments } from '../../../../services/LocalDeviceStorage';
import useIsConnected from '../../../../components/atoms/useIsConnected';
import RNFS from 'react-native-fs';
import {Video} from 'react-native-compressor';
import useWorkflowUIStore from '../../WorkflowStore/stores/WorkflowUIStore';
import useWorkflowDataStore from '../../WorkflowStore/stores/WorkflowDataStore';
import { useTabData } from '../../../../navigation/CreateTopTabContext/TabDataContext';

const RenderWorkFlowAttachments = ({route,
   navigation, sono, item,
  completeStepLevel,  }) => {
    const isConnected = useIsConnected()
    const {setWorkorderAttachments} = useTabData();
    const [workflowAttachments, setWorflowAttachments] = useState([]);
      const [cameraModalVisible, setcameraModalVisible] = useState(false);
      const [videoModalVisible, setvideoModalVisible] = useState(false);
        const [cameraSwitch, setcameraSwitch] = useState(false);
        const [videoSwitch, setVideoSwitch] = useState(false);
          const [cameraLoading, setcameraLoading] = useState(false);
            const [RecVideo, setRecVideo] = useState(false);
  const [showwoListModal, setShowWoListModal] = useState(false);
  const [activeAttachment, setActiveAttachment] = useState('');
  const closeAttachNoteModal = useWorkflowUIStore((s) => s.closeAttachNoteModal);
  const attachPickerModal = useWorkflowUIStore(
    (state) =>
      state.attachNoteModal.type === 'attachment' &&
      state.attachNoteModal.woStepId === item.workorder_step_id &&
      state.attachNoteModal.visible
  ) || false;


  useEffect(() => {
    const attachments = item?.attachment_list ?? [];
      setWorflowAttachments(attachments);
  }, [item?.attachment_list]);


  const handleCloseModal = useCallback(() => {
    closeAttachNoteModal()
    // setAttachPickerModal(false)
  }, []);

  const handleCloseCameraModal = useCallback(() => {
    setcameraModalVisible(false)
  }, []);

  const handleCloseVideoModal = useCallback(() => {
    setvideoModalVisible(false)
  }, []);


 const handleimgChange = async (
  img,
  inpObj,
  selectedStep,
  localinpObj,
  companyId,
) => {
  const newObj = {
    ...inpObj,
    created_by: localinpObj?.technician,
    modified_by: localinpObj?.technician,
    created_date: '',
    modified_date: '',
  };

  const stepUpdate = {
    ...item,
    resallowAttachment: true,
    attachment_list: [...(item.attachment_list || []), img],
  };

  // 1. Optimistic update immediately with local UUID object
  setWorflowAttachments(stepUpdate?.attachment_list);
  setWorkorderAttachments(prev => ([...prev, img]));
  EventRegister.emit('EventListener for Library add', img);

  const dataFlag = await checkStepRules({
    item: stepUpdate,
    autoCheck: stepUpdate?.type === ContentTypes.CHECKBOX ? false : true,
  });

  if (dataFlag) {
    const { numeric_unit, content_note, workorder_step_id } = stepUpdate;
    const trimmedNote = content_note?.trim() || '';
    let isValid = false;

    if (numeric_unit === 'Phone number input') {
      isValid = await mobileNumberValidation(trimmedNote);
    } else if (numeric_unit === 'Email input') {
      isValid = emailValidation(trimmedNote);
    } else {
      isValid = true; // Default case: assume valid
    }

    if (isValid) {
      const updatedItem = {
        ...stepUpdate,
        step_complete: 1,
      };
      await updateStepComplete(workorder_step_id, false);
      await completeStepLevel(updatedItem);
    }
  } else {
    await completeStepLevel(stepUpdate);
  }
console.log(handleCloseModal,'ahgldshglksdglk')

  handleCloseModal();

  // 2. Server call - capture response
  const res = item?.type === 'Signature'
    ? await PostAttachMediaAsync({ ...inpObj, ...img })
    : await PostAttachMediaAsync(inpObj);
  // 3. Patch both states replacing UUID object with server object
  if (res?.data) {
  const serverImgObj = res?.data?.attachment?.attachResponses;
       const serverObj = { 
        ...inpObj, 
        id: serverImgObj?.attachment_id  // replace UUID id with real server attachment_id
      };

    setWorflowAttachments(prev =>
      prev.map(att =>
        att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
          ? serverObj
          : att
      )
    );

    setWorkorderAttachments(prev =>
      prev.map(att =>
        att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
          ? {...serverObj,reference_type:notesTagsTypes?.work_order,reference_id:inpObj?.work_order_id}
          : att
      )
    );

    // Emit again so Library event listener patches with real server ID
    EventRegister.emit('EventListener for Library add', {...serverObj,reference_type:notesTagsTypes?.work_order,reference_id:inpObj?.work_order_id});
  }
};

  const handleTakeaPhoto = async () => {
    if (Platform.OS === 'ios') {
      setTimeout(() => {
        setcameraModalVisible(!cameraModalVisible);
      }, 1)
    } else {
      setcameraModalVisible(!cameraModalVisible);
    }
    handleCloseModal()
  };

  const handleTakeaVideo = async () => {
    if (Platform.OS === 'ios') {
      setTimeout(() => {
        setvideoModalVisible(!videoModalVisible);
      }, 1)
    } else {
      setvideoModalVisible(!videoModalVisible);
    }
    handleCloseModal()
  };

  const takePicture = async photo => {
    if (photo) {
      try {
        const uri = photo.path;
        const base64Compressed = await compressImagefun(uri);
        const base64Original = await originalImageCompressFun(uri);
        const reqBody = {
          ...photo,
          base64: base64Original?.base64_original,
          base64Compressed: base64Compressed?.base64,
          uri: photo.path,
        };

        await PostAttachmentMedia(reqBody, DocumentPickerTabs.IMAGE);
        setcameraModalVisible(false);
      } catch (error) { }
    }
  };

  const PostAttachmentMedia = async (data, type) => {
    if (!data || Object.keys(data).length === 0) {
      return; // Exit function if data is null, undefined, or empty
    }

    try {
      const uuidNo = await generateUuidGlobal();
      const conpanyId = await getUserFromStorageAsync('companyId');

      // Ensure `data.uri` is valid before using it
      if (!data.uri) {
        return;
      }

      const fileName = data.uri.split('/').pop();
      const mimeType = data.uri.startsWith('/9j/') ? 'image/jpeg' : 'image/png';

      const imageObj = {
        base64: data.base64 || '', // Ensure base64 exists, otherwise default to empty string
        fileType: type === DocumentPickerTabs.IMAGE ? mimeType : 'video/mp4',
        fileName: fileName,
      };

      if (!imageObj.base64) {
        return;
      }

      const inpObj = {
        file_type: imageObj.fileType,
        filename:
          MathTruncHandler(item.workorder_step_id) + '_' + imageObj.fileName,
        content: imageObj.base64,
        work_order_id: sono,
        reference_id: MathTruncHandler(item?.workorder_step_id),
        reference_type: notesTagsTypes.work_order_step,
        uuid_uuid: uuidNo,
        id: uuidNo,
        isConnected: isConnected,
        created_date: `${new Date()}`
      };
      const ifFileExists = await checkWorkOrderAttachmentExists(
        inpObj.reference_id,
        inpObj.filename,
      );
      if (ifFileExists) {
        return;
      } else {
        const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
          'original_' + inpObj.filename,
          inpObj.content,
        );
        const localfileattachmentscompressed =
          await storeLocalDeviceAttachments(
            inpObj.filename,
            data.base64Compressed,
          );

        let attachmentData = {
          ...inpObj,
          thumbnail: `data:${inpObj.file_type};base64,${data.base64Compressed}`,
          'thumbnail-name': inpObj.filename,
          // thumbnail_original: `data:${inpObj.file_type};base64,${inpObj.content}`,
          attachment_name: inpObj.filename,
          file_path: localfileattachmentscompressed,
          original_file_path: localfileattachmentsoriginal,
        };

        handlenoteImageFun(
          attachmentData,
          item,
          localfileattachmentscompressed,
          localfileattachmentsoriginal,
          conpanyId,
        );
      }
    } catch (error) { }
  };

  const handlenoteImageFun = async (
    img,
    item,
    localfileattachmentscompressed,
    localfileattachmentsoriginal,
    conpanyId,
  ) => {
    // item?.attachment_list?.push(img);
    const stepUpdate = {
      ...item,
      resallowAttachment: true,
      attachment_list: [...(item.attachment_list || []), img],
    };
    setWorflowAttachments(stepUpdate?.attachment_list);
    setWorkorderAttachments(prev => ([...prev, img]))
    const checkFlag = await checkStepRules({
      item: stepUpdate,
      autoCheck: item?.type === ContentTypes.CHECKBOX ? false : true,
    });
    if (checkFlag) {
      const { numeric_unit, content_note, workorder_step_id } = item;
      const trimmedNote = content_note?.trim() || '';
      let isValid = false;

      if (numeric_unit === 'Phone number input') {
        isValid = await mobileNumberValidation(trimmedNote);
      } else if (numeric_unit === 'Email input') {
        isValid = emailValidation(trimmedNote);
      } else {
        isValid = true; // Default case: assume valid
      }

      if (isValid) {
        // item.step_complete = 1;
        const updatedItem = {
          ...stepUpdate, // ✅ Spread the updated step
          step_complete: 1,
        };
        await updateStepComplete(workorder_step_id, false);
        await completeStepLevel(updatedItem);
      }
    } else {
      await completeStepLevel(stepUpdate);
    }


    setcameraModalVisible(false);
    setvideoModalVisible(false);
    setcameraLoading(false);
    executeInBackground(
      stepUpdate,
      img,
      localfileattachmentscompressed,
      localfileattachmentsoriginal,
      conpanyId,
    );

    setcameraModalVisible(false);
  };

      const executeInBackground = async (
          item,
          inpObj,
          localfileattachmentscompressed,
          localfileattachmentsoriginal,
          conpanyId,
        ) => {
          try {
            const res = await PostAttachMediaAsync(inpObj);
            if (res.success) {
    const serverImgObj = res?.data?.attachment?.attachResponses;
       const serverObj = { 
        ...inpObj, 
        id: serverImgObj?.attachment_id  // replace UUID id with real server attachment_id
      };

    setWorflowAttachments(prev =>
      prev.map(att =>
        att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
          ? serverObj
          : att
      )
    );

    setWorkorderAttachments(prev =>
      prev.map(att =>
        att?.id === inpObj?.id || att?.attachment_name === inpObj?.attachment_name
          ? {...serverObj,reference_type:notesTagsTypes?.work_order,reference_id:inpObj?.work_order_id}
          : att
      )
    );

    // Emit again so Library event listener patches with real server ID
    EventRegister.emit('EventListener for Library add', serverObj);
              return true;
            } else {
              return false;
            }
          } catch (error) {
            return false;
          }
        };

        const switchCameraFun = () => {
    setcameraSwitch(!cameraSwitch);
  };
  const switchVideoFun = () => {
    setVideoSwitch(!videoSwitch);
  };
 const handleStartRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        setRecVideo(true);
        await cameraRef.current.startRecording({
          flash: 'off',
          onRecordingError: _error => {
            setRecVideo(false);
          },
          onRecordingFinished: video => {
            handleMediaCaptured(video, 'video');
            setRecVideo(false);
          },
        });
      } catch (error) {
        setRecVideo(false);
      }
    }
  };

    const stopRecording = async cameraRef => {
    if (cameraRef.current) {
      try {
        await cameraRef.current.stopRecording();
        setRecVideo(false);
      } catch (error) {}
    }
  };
    const handleMediaCaptured = async (video, type) => {
    if (type === 'video') {
      try {
        const uri = video.path;
        const fileInfo = await RNFS.stat(uri);
        const fileSizeInBytes = fileInfo.size;

        const maxFileSize = 20 * 1024 * 1024;
        if (fileSizeInBytes > maxFileSize) {
          Alert.alert(
            'File Size Exceeded',
            'Video file size exceeds the limit. Please record a shorter video.',
            [{text: 'OK', onPress: () => setRecVideo(false)}],
          );
          return;
        }

        const base64Original = await RNFS.readFile(uri, 'base64');
        const compressedUri = await Video.compress(uri, {
          compressionMethod: 'manual',
        });
        const base64Compressed = await RNFS.readFile(compressedUri, 'base64');

        const data = {
          base64Original: base64Original,
          base64Compressed: base64Compressed,
          base64: base64Original,
          uri: uri,
        };
        await PostAttachmentMedia(data, DocumentPickerTabs.VIDEO);
      } catch (error) {}
    }
  };

  const deleteAttachment = useCallback(
      async attachName => {
        if (!attachName) return;

        const step = useWorkflowDataStore.getState().stepsById[item.workorder_step_id];
        if (!step) return;

  
        const normalizedId = attachName?.toString();
        // const currentIndex = workflowAttachments.findIndex(
        //   AttachItem =>
        //     AttachItem?.attachment_name?.toString() === normalizedId ||
        //     AttachItem?.filename?.toString() === normalizedId,
        // ); 
  
        const afterDeleteNote = workflowAttachments.filter(
          AttachItem =>
            !(
              AttachItem?.attachment_name?.toString() === normalizedId ||
              AttachItem?.filename?.toString() === normalizedId
            ),
        );
      const stepUpdate = {
        ...step,
        attachment_list: afterDeleteNote,
      };

        const choiceId = stepUpdate?.choice_result;
        const matchedChoice = stepUpdate?.step_choice.find(
          choiceObj => choiceObj.choice_id === choiceId,
        );
      const yesNoReqStatus = 
        (stepUpdate?.type === ContentTypes.YESNO || stepUpdate?.type === ContentTypes.MULTIPLECHOICE)
          ? matchedChoice?.image_required ?? stepUpdate?.image_required
          : stepUpdate.image_required;
         const viewFormdeleteAttach = (
          item?.type === ContentTypes.COMPLETEFORM && item?.step_complete === 1
        );
  
        const needsImageButMissing =
          (stepUpdate?.image_required || stepUpdate?.type === ContentTypes.SIGNATURE) && stepUpdate.attachment_list?.length === 0;
        const isOptionalContentTypeWithoutImage =
          !stepUpdate?.step_required &&
          stepUpdate.type === ContentTypes.CONTENT_TYPE &&
          !stepUpdate?.image_required;
          if (needsImageButMissing || isOptionalContentTypeWithoutImage || yesNoReqStatus || viewFormdeleteAttach) {

          const updatedItem = {
            ...stepUpdate,
            step_complete: 0,
            ...(yesNoReqStatus && {
            image_required:
                matchedChoice?.image_required ?? item?.image_required,
            }),
          };
          await updateStepComplete(item?.workorder_step_id, true);
          await completeStepLevel(updatedItem);
        } else {
          await completeStepLevel(stepUpdate);
        }
        // if (item?.attachment_list?.length === 0) {
          setShowWoListModal(false);
          setActiveAttachment(null);
        // } else {
        //   const nextIndex =
        //     currentIndex >= afterDeleteNote.length
        //       ? currentIndex - 1
        //       : currentIndex;
  
        //   setActiveAttachment(nextIndex);
        // }
        setWorflowAttachments([...afterDeleteNote]);
        setWorkorderAttachments(prev => (
          prev?.filter(img =>
          !(img?.attachment_name?.toString() === normalizedId ||
            img?.filename?.toString() === normalizedId)
          )
        ))
      },
      [workflowAttachments],
    );

           const showWoListFun = flag => {
    flag ? setShowWoListModal(true) : setShowWoListModal(false);
  };

    return (
      <>
        <View style={WorkFlowStyles.attachmentView}>
         
            {workflowAttachments.length > 0  && (<WorkFlowAttachments
              key={workflowAttachments?.filename || workflowAttachments?.attachment_name}
              showwoListModal={showwoListModal}
              media={workflowAttachments}
              route={route}
              showWoListFun={showWoListFun}
              deleteAttachment={deleteAttachment}
              activeAttachment={activeAttachment}
              navigation={navigation}
              sono={sono}
              setShowWoListModal={setShowWoListModal}
              />)}
        </View>

         {attachPickerModal && (<AttachPickerModal
                    
                      handleAttachPickerModal={handleCloseModal}
                      handleAttachPickerCloseModal={attachPickerModal}
  
          navigation={navigation}
          route={route}
          selectedStep={item}
          handleimg={handleimgChange}
          handleNextPageNavigation={handleTakeaPhoto}
          handleVideoPageNavigation={handleTakeaVideo}
          reference_id={MathTruncHandler(item?.workorder_step_id)}
          reference_type={notesTagsTypes.work_order_step}
    
                    />)}

        {cameraModalVisible && (<CameraModal
          handleCameraModal={handleCloseCameraModal}
          handleCameraCloseModal={cameraModalVisible}
          navigation={navigation}
          route={route}
          takePicture={takePicture}
          switchCameraFun={switchCameraFun}
          cameraFlip={cameraSwitch}
          setcameraSwitch={setcameraSwitch}
          loading={cameraLoading}
          setloading={setcameraLoading}
        />)}

        
        {videoModalVisible && (<VideoModal
          handleVideoModal={handleCloseVideoModal}
          handleVideoCloseModal={videoModalVisible}
          switchCameraFun={switchVideoFun}
          takeVideo={handleStartRecording}
          stopRecording={stopRecording}
          RecVideo={RecVideo}
          cameraFlip={videoSwitch}
        />)}
      </>
      );
}

export default React.memo(RenderWorkFlowAttachments);