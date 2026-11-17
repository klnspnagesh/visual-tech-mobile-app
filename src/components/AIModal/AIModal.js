import React, {useEffect, useState} from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  StyleSheet,
  Pressable,
} from 'react-native';
import {
  RegExpMatcher,
  TextCensor,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity';
import Colors from '../../utils/Colors';
import {theme} from '../../theme';
import {
  ModalPositions,
  JustifyContentProps,
  alignProps,
  scaleIconBox,
} from '../../utils/Values';
import {WINDOWWIDTH} from '../../utils/constants';
const CloseImg = require('../../assets/Images/CloseOverlay.png');
const SaveImg = require('../../assets/Images/save.png');
import CustomIcon from '../../components/atoms/CustomIcon';
import ModalHeader from '../../components/molecules/ModalHeader';
import {useFontSize} from '../FontSizeContext';
import {paraphraseFields} from '../../services/AIServices';
import {ai_modal_test_ids} from '../../utils/AutomationTestId';

const AIModal = ({
  isVisible,
  onClose,
  workOrderData,
  onDiscard,
  onSave,
  route,
  navigation,
}) => {
  const [options, setOptions] = useState(null);
  const [checkedState, setCheckedState] = useState([]);
  const [label, setLabel] = useState([]);
  const [value, setValue] = useState([]);
  const [aux, setAux] = useState(0);
  const [responseLabel, setResponseLabel] = useState([]);
  const [responseValue, setResponseValue] = useState([]);
  const [aiResponses, setAiResponses] = useState({});

  let description;
  let won;
  let reason;

  useEffect(() => {
    if (!isVisible) return;
    const matcher = new RegExpMatcher({
      ...englishDataset.build(),
      ...englishRecommendedTransformers,
    });
    const censor = new TextCensor();
    const matches = matcher.getAllMatches(workOrderData?.description || '');
    description = censor.applyTo(workOrderData?.description || '', matches);

    const fetchData = async () => {
      try {
        let newLabels = [];
        let newValues = [];
        let fieldsToProcess = {};

        if (description !== '') {
          newLabels.push('description');
          newValues.push(description);
          fieldsToProcess.description = description;
        }

        if (workOrderData?.name && workOrderData.name !== '') {
          newLabels.push('work order name');
          won = censor.applyTo(workOrderData?.name, matches);
          newValues.push(won);
          fieldsToProcess.name = won;
        }

        if (workOrderData?.reason && workOrderData.reason !== '') {
          newLabels.push('reason');
          reason = censor.applyTo(workOrderData?.reason, matches);
          newValues.push(reason);
          fieldsToProcess.reason = reason;
        }

        setLabel(newLabels);
        setValue(newValues);

        // Call Gemini API with all fields at once
        const aiResult = await paraphraseFields(fieldsToProcess);
        if (aiResult) {
          setAiResponses(aiResult);
          // Set initial options for first field
          const firstFieldKey = Object.keys(fieldsToProcess)[0];
          const originalValue = fieldsToProcess[firstFieldKey];
          const aiValue = aiResult[firstFieldKey];

          const fieldOptions = [originalValue];
          if (aiValue && aiValue !== originalValue) {
            fieldOptions.push(aiValue);
          }
          setOptions(fieldOptions);
          setCheckedState(new Array(fieldOptions.length).fill(false));
        } else {
          setOptions([newValues[0]]);
          setCheckedState([false]);
        }
      } catch (err) {
        console.error('Error fetching AI data:', err);
      }
    };

    fetchData();
  }, [isVisible, workOrderData?.name, workOrderData?.description]);

  useEffect(() => {
    if (aux > 0 && aux < value.length) {
      // Get the field key for current aux index
      const fieldKeys = ['description', 'name', 'reason'];
      const currentFieldKey = fieldKeys[aux];
      const originalValue = value[aux];
      const aiValue = aiResponses[currentFieldKey];

      const fieldOptions = [originalValue];
      if (aiValue && aiValue !== originalValue) {
        fieldOptions.push(aiValue);
      }
      setOptions(fieldOptions);
      setCheckedState(new Array(fieldOptions.length).fill(false));

      const selectedOption = options?.find(
        (option, index) => checkedState[index],
      );
      if (selectedOption) {
        setResponseLabel(prevLabels => [...prevLabels, label[aux - 1]]);
        setResponseValue(prevValues => [...prevValues, selectedOption]);
      }
    }
  }, [aux]);

  const handleCardClick = index => {
    const updatedCheckedState = checkedState.map((item, idx) =>
      idx === index ? !item : false,
    );
    setCheckedState(updatedCheckedState);
  };

  const handleDiscardChanges = () => {
    onDiscard();
  };

  const handleSaveAndExit = () => {
    try {
      const selectedOption = options.find(
        (option, index) => checkedState[index],
      );
      onSave(responseLabel, responseValue);
      onClose();
    } catch (error) {
      setShowError(true);
    }
  };

  const handleSaveAndContinue = () => {
    try {
      if (aux === value.length) {
        onSave(responseLabel, responseValue);
        onClose();
      } else {
        setAux(prevAux => prevAux + 1);
      }
    } catch (error) {
      setShowError(true);
    }
  };
  const {iconSize} = useFontSize();
  const [showError, setShowError] = useState(false);
  return (
    <Modal
      animationType={ModalPositions.FADE}
      supportedOrientations={['portrait', 'landscape']}
      transparent={true}
      propagateSwipe={true}
      visible={isVisible}>
      <View style={styles.modalContainer}>
        <View style={styles.modalMain}>
          <ModalHeader
            title={`AI Changes: ${label[aux] ?? ''}`}
            onClose={onClose}
            closeTestID={ai_modal_test_ids.ai_modal_close}
            closeIcon={
              <CustomIcon
                imageUrl={CloseImg}
                imageStyle={styles.closeImgStyle(iconSize)}
              />
            }
            inset={7}
            radius={5}
          />
          {/* <View style={styles.modalHeader}> */}
          {/*   <Text style={styles.headerText}>AI Changes: {label[aux]}</Text> */}
          {/*   <Pressable */}
          {/*   testID={ai_modal_test_ids.ai_modal_close} */}
          {/*   accessible={true} */}
          {/*   accessibilityLabel={ai_modal_test_ids.ai_modal_close} */}
          {/*   onPress={onClose}> */}
          {/*     <CustomIcon */}
          {/*       imageUrl={CloseImg} */}
          {/*       imageStyle={styles.closeImgStyle(iconSize)} */}
          {/*     /> */}
          {/*   </Pressable> */}
          {/* </View> */}
          <ScrollView style={styles.modalBody}>
            {options ? (
              options.map((option, index) => (
                <View>
                  <Pressable
                    testID={ai_modal_test_ids.ai_modal_option(index)}
                    accessible={true}
                    accessibilityLabel={ai_modal_test_ids.ai_modal_option(index)}
                    style={styles.radioButtonContainer}
                    onPress={() => handleCardClick(index)}>
                    <Text style={styles.optionTextHeader}>
                      {index === 0 ? `Keep Original:` : `Version ${index + 1}:`}
                    </Text>
                    <Text allowFontScaling={false} style={styles.check}>
                      {checkedState[index] ? '●' : '○'}
                    </Text>
                  </Pressable>
                  <Text style={styles.optionText}>{option}</Text>
                </View>
              ))
            ) : (
              <Text>Loading...</Text>
            )}
          </ScrollView>
          <View style={styles.buttonContainer}>
            <Pressable
              testID={ai_modal_test_ids.ai_modal_discard}
              accessible={true}
              accessibilityLabel={ai_modal_test_ids.ai_modal_discard}
              style={styles.button}
              onPress={handleDiscardChanges}>
              <Text style={styles.buttonText}>Discard Changes</Text>
            </Pressable>
            <Pressable
              testID={ai_modal_test_ids.ai_modal_save_exit}
              accessible={true}
              accessibilityLabel={ai_modal_test_ids.ai_modal_save_exit}
              style={styles.button}
              onPress={handleSaveAndExit}>
              <View style={styles.iconTextContainer}>
                <Text style={styles.buttonText}>Save and close</Text>
                <CustomIcon
                  imageUrl={SaveImg}
                  imageStyle={styles.closeImgStyle(iconSize)}
                />
              </View>
            </Pressable>
            <Pressable
              testID={ai_modal_test_ids.ai_modal_save_continue}
              accessible={true}
              accessibilityLabel={ai_modal_test_ids.ai_modal_save_continue}
              style={styles.button}
              onPress={handleSaveAndContinue}>
              <View style={styles.iconTextContainer}>
                <Text style={styles.buttonText}>Save and continue</Text>
                <CustomIcon
                  imageUrl={SaveImg}
                  imageStyle={styles.closeImgStyle(iconSize)}
                />
              </View>
            </Pressable>
          </View>
        </View>
      </View>
      <Modal
        transparent={true}
        supportedOrientations={['portrait', 'landscape']}
        visible={showError}
        animationType="slide"
        // onRequestClose={handleClose}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.title}>Error</Text>
            <Text style={styles.message}>Error. Please try again later.</Text>
            {/* <TouchableOpacity onPress={handleClose} style={styles.closeButton}> */}
            <Pressable
              testID={ai_modal_test_ids.ai_modal_error_close}
              accessible={true}
              accessibilityLabel={ai_modal_test_ids.ai_modal_error_close}
              style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </Modal>
  );
};

const styles = StyleSheet.create({
  showButton: {
    backgroundColor: '#007bff',
    padding: 10,
    borderRadius: 5,
  },
  showButtonText: {
    color: '#fff',
    fontSize: theme.fontSize.base,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modal: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 8,
    width: '80%',
    alignItems: 'center',
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: 'bold',
    color: 'red',
    marginBottom: 10,
  },
  message: {
    fontSize: theme.fontSize.base,
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  closeButton: {
    backgroundColor: 'red',
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: theme.fontSize.base,
  },
  buttonContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginBottom: 20,
  },
  button: {
    backgroundColor: '#ffffff',
    padding: 10,
    margin: 5,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#bcbcbc',
    minWidth: '40%',
    maxWidth: '100%',
    alignItems: 'center',
  },
  buttonText: {
    flexShrink: 1,
    color: 'black',
    fontSize: theme.fontSize.xs,
  },
  iconTextContainer: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  closeImgStyle: iconSize => ({
    height: scaleIconBox(theme.iconSize.sm),
    width: scaleIconBox(theme.iconSize.sm),
    marginLeft: 5,
  }),
  check: {
    color: '#080808',
    fontSize: theme.fontSize.display,
    fontWeight: 'bold',
  },
  radioButtonContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 8,
  },
  modalContainer: {
    backgroundColor: '#f0efef',
    flex: 1,
    justifyContent: JustifyContentProps.CONTENTCENTER,
    alignItems: alignProps.ITEMSCENTER,
    backgroundColor: Colors.modalbgColor,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#cfcece',
  },
  modalMain: {
    borderRadius: 5,
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 7,
    backgroundColor: Colors.white,
    shadowColor: Colors.shadow,
    height: 'auto',
    // Caps the card so the options ScrollView scrolls instead of the card
    // (and its buttons) running off screen at a large text size.
    maxHeight: '90%',
    width: (WINDOWWIDTH * 95) / 100,
    shadowOffset: {
      width: 0,
      height: 2,
    },
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    // backgroundColor: Colors.modalHeaderBg,
    // Cancel the modalMain padding so the red bar runs edge to edge.
    marginTop: -7,
    marginHorizontal: -7,
    borderTopLeftRadius: 5,
    borderTopRightRadius: 5,
  },
  optionTextHeader: {
    color: '#080808',
  },
  headerText: {
    flexShrink: 1,
    fontSize: theme.fontSize.lg,
    fontWeight: 'bold',
    color: '#080808',
    // color: Colors.modalHeaderText,
  },
  optionText: {
    padding: 8,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#cfcece',
    color: '#141414',
    width: '100%',
  },
});
export default AIModal;