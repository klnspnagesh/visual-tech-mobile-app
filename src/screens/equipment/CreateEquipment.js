import React, { useEffect, useRef, useState } from 'react';
import { Alert, BackHandler, Keyboard, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, View } from 'react-native';
import EquipmentInfoStyles from './info/EquipmentInfoStyles';
import CreateEQHeader from './CreateEQHeader';
import EquipementUI from './EquipementUI';
import { addEquipmentFun } from '../../services/EquipmentServices';
import {
  ADD_EQUIPMENT,
  ADD_WORKFLOW_PAGE,
  CREATE_EQUIPMENT_HEADER,
  CREATE_WARRANTY,
  CreateEquipPage_values,
  LINKED_EQUIPMENT,
  PREFERENCES,
  equipRequiredFields,
  equipement_type,
  fieldDisplayNames,
  notesTagsTypes,
} from '../../utils/constants';
import NetInfo from '@react-native-community/netinfo';
import EquipmentCannotBeSavedModal from './modals/EquipmentCannotBeSavedModal';
import { getUserFromStorageAsync } from '../../services/LocalStorage';
import Strings from '../../utils/Strings';
import { generateUuidGlobal, Uuid } from '../../services/Uuid';
import db from '../../sqlDatabase/SqliteMainDb';
import useIsConnected from '../../components/atoms/useIsConnected';
import { storeLocalDeviceAttachments } from '../../services/LocalDeviceStorage';
import {
  UpdateWorkorderstep,
} from '../../services/WorkFlowService';
import { getFileTimestamp, uploadMediaToBlob } from '../../services/AttachmentServices';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SubNavigation } from '../../navigation/SubNavigation';
import { useTabData } from '../../navigation/CreateTopTabContext/TabDataContext';
import { createWorkflowEquipFun } from './workflows/workflowEquipUtils';
import { getDynamicPreferences } from '../../sqlDatabase/LocalDbComponents/DbDynamicPreferences';
import WorkOrderErrorModal from '../workorder/workorder/modals/WorkOrderErrorModal';
import { MathTruncHandler } from '../../components/MathTruncHandler';
import { disableBackButton, enableBackButton } from '../../utils/BackButtonHandler';
import { getTagsByReferenceId } from '../../sqlDatabase/LocalDbComponents/DbEquipmentCreation';
import { postTagsAsync } from '../../services/TagService';
import EquipAttachmentModal from './modals/EquipAttachmentModal';
import { useLoginDetailsStore } from '../../store/globalStore';
import { EventRegister } from 'react-native-event-listeners';
import useEquipmentAttachmentStore from './library/EquipmentAttachmentStore';
import useDataplateScanStore from './DataplateScanStore';
import { saveConfirmedDataplateResult } from '../../sqlDatabase/LocalDbComponents/DbDataplateOcrHistory';
import { getRolePermission } from '../../utils/rolePermissions';
import useWorkflowParentClaim from '../workflow/useWorkflowParentClaim';
import Walkthrough from '../../components/organisms/walkthrough/Walkthrough';
import { CREATE_EQUIPMENT_TOUR_ID, CREATE_EQUIPMENT_WALKTHROUGH_STEPS } from './CreateEquipmentWalkthrough';
import { useRenamedText, renameText } from '../../Hooks/usePageNames';

const CreateEquipment = ({ route, navigation }) => {
  // work order (default) or, opened from an estimate workflow, the estimate (WorkflowParent.js)
  useWorkflowParentClaim(route?.params?.parent);
  // Built-in text shows the sponsor's page names (display only).
  const rt = useRenamedText();
  const [equipObj, setEquipObj] = React.useState({});
  const [highlightedFields, setHighlightedFields] = React.useState([]);
  const [isVisible, setVisible] = React.useState(false);
  const [emptyRequiredFields, setEmptyRequiredFields] = React.useState([]);
  const [spinnerSave, setSpinnerSave] = React.useState(false);
  const [cusNo, setCusNo] = useState(null);
  const [interFaceNo, setInterFaceNo] = useState(null);
  const [clientID, setClientID] = useState('');
  const [cameraVisible, setCameraVisible] = React.useState(false);
  const [internetConnection, setinternetConnection] = React.useState(true);
  const [bgColorHandle, setBgColorHandle] = useState(null);
  const [modalErrors, setModalErrors] = useState([]);
  const [errorModal, setErrorModal] = useState(false);
  const [equipAttachModal, setEquipAttachModal] = useState(false);
  const [showGalleryModal, setShowGalleryModal] = useState(false);
  const uuid = Uuid();
  const isConnected = useIsConnected();
  const hasEditedRef = useRef(false);
const [scrollToTop, setScrollToTop] = useState(null);
const clearAttachments = useEquipmentAttachmentStore(state => state.clearAttachments);
 
  const handleScrollToTop = () => {
    if (scrollToTop) scrollToTop(); // Calls child's scroll function
  };
  useEffect(() => {
    setCusNo(route?.params?.custNo);
    setInterFaceNo(route?.params?.interfacenumber);
  }, [route]);

  useEffect(() => () => useDataplateScanStore.getState().clearScan(), []);

  NetInfo.fetch().then(state => {
    if (state.isConnected === false) {
      setinternetConnection(state.isConnected);
    }
  });

  const setHasEdited = value => {
    hasEditedRef.current = value;
  };

  React.useEffect(() => {
    const backHandler = BackHandler.addEventListener(
      CreateEquipPage_values.hardwareBackPress,
      hardwareBackPressHandler,
    );

    return () => backHandler.remove();
  }, [hardwareBackPressHandler]);

  const validateNotNull = React.useCallback((obj, requiredItems) => {
    const missingFieldsRaw = requiredItems
      .filter(field => {
        const key =
          field?.master_field === 'status' ? 'active' : field?.master_field;
        const value = obj[key];
        if (value === undefined || value === null) {
          return true;
        }
        if (typeof value === 'string') {
          return value.trim() === '';
        } else {
          return value === '';
        }
      })
      .sort((a, b) => {
        const aKey = a?.master_field === 'status' ? 'active' : a?.master_field;
        const bKey = b?.master_field === 'status' ? 'active' : b?.master_field;
        const aIndex = equipRequiredFields.indexOf(aKey);
        const bIndex = equipRequiredFields.indexOf(bKey);
        return (
          (aIndex === -1 ? equipRequiredFields.length : aIndex) -
          (bIndex === -1 ? equipRequiredFields.length : bIndex)
        );
      });
    const missingFields = missingFieldsRaw?.map(item => item?.master_field);
    const originalFieldNames = missingFieldsRaw?.map(item => item?.name);

    const emptyFields = obj?.equipmentAdditionalField
      ?.filter(
        field =>
          ((obj?.type === 'Add' && field?.create) ||
            (obj?.type === 'Edit' && field?.edit)) &&
          field.required &&
          (!field.value || field?.value.trim() === ''),
      )
      ?.sort((a, b) => a.field_id - b.field_id);

    if (missingFields?.length > 0 || emptyFields?.length > 0) {
      const missingFieldNames = missingFields?.map(
        field => fieldDisplayNames[field] || field,
      );
      const AdditionalFieldNames =
        emptyFields?.length > 0 ? emptyFields?.map(item => item?.name) : [];
      setModalErrors([...originalFieldNames, ...AdditionalFieldNames]);
      setErrorModal(true);
      setHighlightedFields(missingFieldNames);
      setEmptyRequiredFields(emptyFields?.map(field => field.field_id));
      return false;
    }
    return true;
  }, []);

  useEffect(() => {
    const getId = async () => {
      try {
        if (route?.params?.screen !== 'Duplicate_Equipment') {
          const res = await getClientID(route.params?.equipObj?.equipment_id);
          setClientID(res);
        } else {
          return;
        }
      } catch (error) { }
    };

    getId();
  }, [route]);

  const getClientID = async equipmentData => {
    return new Promise((resolve, reject) => {
      db.transaction(tx => {
        tx.executeSql(
          `SELECT client_id FROM Transactions WHERE server_sync = 0 AND transaction_type = 'Add' AND client_id = ? `,
          [equipmentData],
          handleQuerySuccess(resolve, reject),
          handleQueryError(reject),
        );
      });
    });
  };
  const handleQuerySuccess =
    (resolve, reject) =>
      async (_, { rows }) => {
        try {
          const transactionClientId = await rows.item(0);
          resolve(transactionClientId?.client_id);
        } catch (err) {
          reject(err);
        }
      };
  const handleQueryError = reject => (_, error) => {
    reject(error);
  };
  const handleSaveFun = async () => {
    setSpinnerSave(true);
    try {
      const user = useLoginDetailsStore.getState()?.[Strings.TECH_ID];
      const { sono, work_order_workflow_id } = route?.params;
      let inpObj = { ...equipObj };

      inpObj = {
        ...equipObj,
        type:
          route?.params?.screen === 'Duplicate_Equipment'
            ? 'Add'
            : route?.params?.type,
        uuid_id:
          isConnected === false &&
            clientID !== '' &&
            clientID !== undefined &&
            clientID !== null
            ? clientID
            : uuid,
      };
      if (
        route?.params?.type !== 'Add' &&
        (equipObj?.equipment_id === null || equipObj?.equipment_id === '')
      ) {
        return;
      }
      await createEquipFun(
        inpObj,
        user,
        sono,
        MathTruncHandler(work_order_workflow_id),
        route?.params?.assignmentId
      );
    } catch (err) {
      console.error(err, 'handleSaveFun');
    }
  };

  const createEquipFun = React.useCallback(
    async (inpObj, user, sono, work_order_workflow_id, assignmentId) => {
      try {
        const response = await getDynamicPreferences(PREFERENCES.Equipment);
        const raw = response?.[0]?.equipment_preferences;
        const parsed = JSON.parse(raw);
        const originalFields = parsed.filter(item => !item?.additional);

        const equipRequiredItems = originalFields?.filter(item => {
          if (!item?.master_field || item.master_field.trim() === '') return false;
          return route?.params?.type === 'Add'
            ? item?.create && item?.required
            : route?.params?.type === 'Edit'
              ? item?.edit && item?.required
              : false;
        });

        const isValidationPassed = validateNotNull(inpObj, equipRequiredItems);
        if (!isValidationPassed) {
          enableBackButton(navigation);
          return;
        }

        disableBackButton(navigation);

        const sanitizeInput = obj => {
          const sanitized = {};
          Object.keys(obj).forEach(key => {
            sanitized[key] =
              obj[key] === undefined || obj[key] === null ? '' : obj[key];
          });
          return sanitized;
        };
        const sanitizedInpObj = sanitizeInput(inpObj);

        const resOfAddEquip = await addEquipmentFun(
          user,
          sono,
          work_order_workflow_id,
          sanitizedInpObj,
        );
        if (resOfAddEquip.success) {
          const item = resOfAddEquip?.data;

          const { scanOcrText, clearScan } = useDataplateScanStore.getState();
          if (scanOcrText) {
            saveConfirmedDataplateResult({
              equipmentType: sanitizedInpObj.equipment_type,
              manufacturerName: sanitizedInpObj.manufacturer_code,
              model: sanitizedInpObj.model_number,
              serialNumber: sanitizedInpObj.serial_number,
              rawOcrText: scanOcrText,
            });
            clearScan();
          }

          // --- Create Equipment Workflow ---
          // Skipped for linked equipment: it is tied to the source equipment, not a work order.
          if (route?.params?.pageName !== LINKED_EQUIPMENT) {
            await createWorkflowEquipFun(
              work_order_workflow_id,
              item,
              sono,
              assignmentId,
              route?.params?.workorder_step_id ?? null
            );
          }

          // --- Handle Duplicate Equipment Tags ---
          if (route?.params?.screen === 'Duplicate_Equipment') {
            const data = await getTagsByReferenceId(
              MathTruncHandler(route?.params?.equipObj?.equipment_id),
            );

            if (data?.length > 0) {
              for (let i = 0; i < data.length; i++) {
                const tagObj = {
                  work_order_id: route?.params?.sono,
                  referenceType: notesTagsTypes.equipment,
                  referenceId: item?.equipment_id,
                  name: data[i]?.tag_data,
                  color: data[i]?.color,
                };
                const uuid = await generateUuidGlobal();
                await postTagsAsync(tagObj, uuid);
              }
            }
          }

          // --- Handle Equipment Image Upload ---
          const EquipmentImage = await getUserFromStorageAsync(Strings.EQUIPMENTIMAGE);
          // Equipment is already created at this point — a failed image upload must not
          // surface as a create failure (user would retry and create a duplicate).
          if (EquipmentImage) {
            try {
            const uuidNo = await generateUuidGlobal();
            const imageFileName = `dataplate_${getFileTimestamp()}.jpg`;

            const localfileattachmentsoriginal = await storeLocalDeviceAttachments(
              'original_' + imageFileName,
              EquipmentImage,
            );

            const localfileattachmentscompressed = await storeLocalDeviceAttachments(
              imageFileName,
              EquipmentImage,
            );

            const EqImageInpObj = {
              file_type: 'image/jpg',
              filename: imageFileName,
              content: EquipmentImage,
              work_order_id: sono,
              reference_id: MathTruncHandler(item?.equipment_id),
              reference_type: notesTagsTypes.equipment,
              uuid_uuid: uuidNo,
              id: uuidNo,
              thumbnail: `data:'image/jpg';base64,${EquipmentImage}`,
              'thumbnail-name': imageFileName,
              attachment_name: imageFileName,
              file_path: localfileattachmentscompressed,
              original_file_path: localfileattachmentsoriginal,
              isConnected: internetConnection,
            };
            let uploadMeta = {
              reference_id:   EqImageInpObj.reference_id,
              reference_type: EqImageInpObj.reference_type,
              work_order_id:  EqImageInpObj.work_order_id,
              uuid_uuid:      EqImageInpObj.uuid_uuid,
              display_name:   item?.note || sanitizedInpObj.note,
              is_dataplate: "1",
            };
            let silentRetries = 0;
            while (true) {
              try {
                await uploadMediaToBlob(EqImageInpObj.file_path, uploadMeta);
                break;
              } catch (uploadErr) {
                if (uploadErr.code !== 'FILENAME_EXISTS' || silentRetries >= 20) throw uploadErr;
                silentRetries++;
                const attempted = uploadErr.attemptedFileName || uploadMeta.file_name || '';
                const dotIdx = attempted.lastIndexOf('.');
                const nameNoExt = dotIdx > 0 ? attempted.slice(0, dotIdx) : attempted;
                const fileExt = dotIdx > 0 ? attempted.slice(dotIdx) : '';
                const suffixMatch = nameNoExt.match(/^(.*?)_(\d+)$/);
                uploadMeta = {
                  ...uploadMeta,
                  file_name: suffixMatch
                    ? `${suffixMatch[1]}_${parseInt(suffixMatch[2], 10) + 1}${fileExt}`
                    : `${nameNoExt}_2${fileExt}`,
                };
              }
            }
            } catch (imageError) {
              console.error('Equipment image upload failed:', imageError);
              Alert.alert('Warning', renameText('Equipment was created, but the image could not be uploaded.'));
            }
          }

          if([ADD_WORKFLOW_PAGE, CREATE_WARRANTY].includes(route?.params?.pageName)){
            route?.params?.handleEquipSelectionInAddWorkflow?.(item);
          }
          enableBackButton(navigation); // Uncomment if you re-enable after save
          handleScrollToTop();
          // Linking: call the link API, then return to the parent equipment's info where the
          // new item is listed. The equipment is already created, so go back even if linking failed.
          if (route?.params?.pageName === LINKED_EQUIPMENT) {
            await route?.params?.handleEquipSelectionInAddWorkflow?.(item);
            clearAttachments();
            await AsyncStorage.removeItem(Strings.EQUIPMENTIMAGE);
            navigation.pop(2);
            return;
          }
          if (route?.params?.pageName === 'Customer') { EventRegister.emit('REFRESH_CUSTOMER_EQUIPMENTS'); }
          navigation.pop(2);
          // --- Navigate to Equipment Info ---
          clearAttachments();
          SubNavigation({
            to: Strings.TOP_EQUIP_TABS_NAVIGATION,
            screen: Strings.EQUIPMENT_INFO,
            navigation: navigation,
            params: {
              equipmentName: item?.equipment_type,
              equipmentId: item?.equipment_id,
              custNo: route?.params?.custNo ? route?.params?.custNo : cusNo,
              id: item?.id,
              route: route?.params?.route || route?.params || route || {},
              equipObj: item,
              editable: false,
              sono: route?.params?.sono,
              pageName: route?.params?.pageName
                ? route?.params?.pageName
                : 'workflows',
              from_screen: route?.params?.from_screen,
              interfacenumber: route?.params?.interfacenumber
                ? route?.params?.interfacenumber
                : interFaceNo,
              customerDesc: route?.params?.customerDesc
                ? route?.params?.customerDesc
                : '',
              custName: route?.params?.custName
                ? route?.params?.custName
                : route.params.customerName,
            },
          });

          await AsyncStorage.removeItem(Strings.EQUIPMENTIMAGE);
        } else {
          enableBackButton(navigation);
          Alert.alert(resOfAddEquip?.reason || 'Failed to create equipment.');
        }
      } catch (error) {
        enableBackButton(navigation);
        console.error('Error in createEquipFun:', error);
        Alert.alert('Error', renameText('Something went wrong while creating equipment.'));
      } finally {
        setSpinnerSave(false);

      }
    },
    [cusNo, interFaceNo, navigation, route, validateNotNull],
  );


  const parametersFun = React.useCallback(inpObj => {
    setEquipObj(inpObj);
  }, []);

  const backBtnFun = _selected => { };

  const hardwareBackPressHandler = React.useCallback(() => {
    if (hasEditedRef.current) {
      setVisible(true);
      return true; // prevent default back
    } else {
      if (
        typeof route?.params?.getWoEquipmentList === 'function' &&
        typeof route?.params?.getCustomerEquipmentList === 'function'
      ) {
        route?.params?.getWoEquipmentList();
        route?.params?.getCustomerEquipmentList();
      }
      navigation.goBack();
      return true;
    }
  }, []);

  const handleScanDataFun = React.useCallback(() => {
    if (!getRolePermission('equipment.list.upload')) return;
    setEquipAttachModal(!equipAttachModal);
  }, [equipAttachModal]);

  const handleclose = () => {
    setCameraVisible(false);
  };

  const getEquipType = key => {
    return equipement_type.find(item => item.equipment_type_id === key);
  };

  let equipmentTypeName = '';

  if (
    route?.params?.type === 'Add' ||
    route?.params?.screen === 'Duplicate_Equipment'
  ) {
    equipmentTypeName = rt(CREATE_EQUIPMENT_HEADER);
  } else {
    const equipType = getEquipType(route?.params?.equipObj?.equipment_type);
    equipmentTypeName = equipType?.equipment_type_name || '';
  }

  const bgColorDropdownHandler = isTrue => {
    setBgColorHandle(isTrue);
  };
  const HandleCloseErrorModal = () => {
    setErrorModal(false);
    setModalErrors([]);
    Keyboard.dismiss();
  };
  return (

    <View
      style={[
        EquipmentInfoStyles.topMainView,
        { backgroundColor: bgColorHandle ? 'rgba(0,0,0,.2)' : '#fff' },
      ]}>
      <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
        <>
          <CreateEQHeader
            title={equipmentTypeName}
            route={route?.params}
            reload={''}
            handleBackFun={hardwareBackPressHandler}
            handleSaveFun={handleSaveFun}
            type={route?.params?.type}
            handleScanDataFun={handleScanDataFun}
            spinnerSave={spinnerSave}
            isDropodownOpen={bgColorHandle}
          />
          <EquipementUI
            data={
              route?.params?.equipObj ? { equipObj: route?.params?.equipObj } : {}
            }
            params={route?.params}
            parametersFun={parametersFun}
            highlightedFields={highlightedFields}
            setHighlightedFields={setHighlightedFields}
            emptyRequiredFields={emptyRequiredFields}
            setEmptyRequiredFields={setEmptyRequiredFields}
            clientID={clientID}
            navigation={navigation}
            handleScanDataFun={handleScanDataFun}
            openCamera={cameraVisible}
            handleclose={handleclose}
            sono={route?.params?.sono}
            createEquipFun={createEquipFun}
            handleBgColorForDropDown={bgColorDropdownHandler}
            setHasEdited={setHasEdited}
            errorModal={errorModal}
            HandleCloseErrorModal={HandleCloseErrorModal}
            modalErrors={modalErrors}
            closeEqAttachModal={() => setEquipAttachModal(false)}
            equipAttachModal={equipAttachModal}
            setCameraVisible={setCameraVisible}
            openGallery={showGalleryModal}
            setShowGalleryModal={setShowGalleryModal}
            registerScrollToTop={setScrollToTop}
          />
          <EquipmentCannotBeSavedModal
            isVisible={isVisible}
            backButtonFun={backBtnFun}
            onClose={() => setVisible(false)}
            equipObj={equipObj}
            setEquipObj={setEquipObj}
            createEquipFun={createEquipFun}
            route={route}
            navigation={navigation}
          />
        </>
      </TouchableWithoutFeedback>
      <Walkthrough
        tourId={CREATE_EQUIPMENT_TOUR_ID}
        steps={CREATE_EQUIPMENT_WALKTHROUGH_STEPS}
        ready={!spinnerSave}
      />
    </View>

  );
};

export default CreateEquipment;
