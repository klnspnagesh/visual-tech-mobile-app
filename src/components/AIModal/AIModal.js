import React, {useEffect, useState} from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import axios from 'axios';
import {
  RegExpMatcher,
  TextCensor,
  englishDataset,
  englishRecommendedTransformers,
} from 'obscenity';
import Colors from '../../utils/Colors';
import {
  ModalPositions,
  IconSizes,
  FontsValues,
  FontsFamily,
  LettersSpacing,
  JustifyContentProps,
  alignProps,
  increaseFontSize,
  increaseIconSize,
} from '../../utils/Values';
import {WINDOWHEIGHT, WINDOWWIDTH} from '../../utils/constants';
const CloseImg = require('../../assets/Images/CloseOverlay.png');
const SaveImg = require('../../assets/Images/save.png');
import CustomIcon from '../../components/atoms/CustomIcon';
import {useFontSize} from '../FontSizeContext';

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
    const matches = matcher.getAllMatches(description);
    description = censor.applyTo(workOrderData?.description, matches);

    const fetchData = async () => {
      try {
        const res = await axios.post(
          `https://api.sapling.ai/api/v1/rephrase`,
          {
            key: '6LMOODZP93651YI09AKKC6GP3J4HA9F3',
            text: description,
            mapping: 'informal_to_formal',
          },
          {
            headers: {
              Accept: '*/*',
              'Content-Type': 'application/json',
            },
          },
        );

        const options = res.data.results.map(rep => rep.replacement);
        options.unshift(description);
        setOptions(options);
        setCheckedState(new Array(options.length).fill(false));

        let newLabels = [];
        let newValues = [];

        if (description !== '') {
          newLabels.push('description');
          newValues.push(description);
        }

        if (workOrderData.name !== '') {
          newLabels.push('work order name');
          won = censor.applyTo(workOrderData?.name, matches);
          newValues.push(won);
        }

        if (workOrderData.name !== '') {
          newLabels.push('reason');
          reason = censor.applyTo(workOrderData?.reason, matches);
          newValues.push(reason);
        }

        setLabel(newLabels);
        setValue(newValues);
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, [isVisible, workOrderData.name, workOrderData.description]);

  useEffect(() => {
    if (aux < value.length) {
      const fetchNewData = async () => {
        try {
          const res = await axios.post(
            `https://api.sapling.ai/api/v1/rephrase`,
            {
              key: '6LMOODZP93651YI09AKKC6GP3J4HA9F3',
              text: value[aux],
              mapping: 'informal_to_formal',
            },
            {
              headers: {
                Accept: '*/*',
                'Content-Type': 'application/json',
              },
            },
          );

          const options = res.data.results.map(rep => rep.replacement);
          setOptions(options);
          options.unshift(value[aux]);

          const selectedOption = options.find(
            (option, index) => checkedState[index],
          );
          if (selectedOption) {
            setResponseLabel(prevLabels => [...prevLabels, label[aux]]);
            setResponseValue(prevValues => [...prevValues, selectedOption]);
          }
        } catch (err) {
          console.error('Error fetching new data:', err);
        }
      };

      fetchNewData();
    }
  }, [aux, value, label, checkedState]);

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
  const {fontSize, iconSize} = useFontSize();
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
          <View style={styles.modalHeader}>
            <Text style={styles.headerText}>AI Changes: {label[aux]}</Text>
            <TouchableOpacity onPress={onClose}>
              <CustomIcon
                imageUrl={CloseImg}
                imageStyle={styles.closeImgStyle(iconSize)}
              />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.modalBody}>
            {options ? (
              options.map((option, index) => (
                <View>
                  <TouchableOpacity
                    style={styles.radioButtonContainer}
                    onPress={() => handleCardClick(index)}>
                    <Text style={styles.optionTextHeader}>
                      {index === 0 ? `Keep Original:` : `Version ${index + 1}:`}
                    </Text>
                    <Text style={styles.check}>
                      {checkedState[index] ? '●' : '○'}
                    </Text>
                  </TouchableOpacity>
                  <Text style={styles.optionText}>{option}</Text>
                </View>
              ))
            ) : (
              <Text>Loading...</Text>
            )}
          </ScrollView>
          <View style={styles.buttonContainer}>
            <TouchableOpacity
              style={styles.button}
              onPress={handleDiscardChanges}>
              <Text style={styles.buttonText}>Discard Changes</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.button} onPress={handleSaveAndExit}>
              <View style={styles.iconTextContainer}>
                <Text style={styles.buttonText}>Save and close</Text>
                <CustomIcon
                  imageUrl={SaveImg}
                  imageStyle={styles.closeImgStyle(iconSize)}
                />
              </View>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.button}
              onPress={handleSaveAndContinue}>
              <View style={styles.iconTextContainer}>
                <Text style={styles.buttonText}>Save and continue</Text>
                <CustomIcon
                  imageUrl={SaveImg}
                  imageStyle={styles.closeImgStyle(iconSize)}
                />
              </View>
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <Modal
        transparent={true}
        visible={showError}
        animationType="slide"
        // onRequestClose={handleClose}
      >
        <View style={styles.overlay}>
          <View style={styles.modal}>
            <Text style={styles.title}>Error</Text>
            <Text style={styles.message}>Error. Please try again later.</Text>
            {/* <TouchableOpacity onPress={handleClose} style={styles.closeButton}> */}
            <TouchableOpacity style={styles.closeButton}>
              <Text style={styles.closeButtonText}>Cerrar</Text>
            </TouchableOpacity>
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
    fontSize: 16,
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
    fontSize: 20,
    fontWeight: 'bold',
    color: 'red',
    marginBottom: 10,
  },
  message: {
    fontSize: 16,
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
    fontSize: 16,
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
    alignItems: 'center',
  },
  buttonText: {
    color: 'black',
    fontSize: 12,
  },
  iconTextContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 8,
  },
  closeImgStyle: iconSize => ({
    height: increaseIconSize(IconSizes.SMALL, iconSize),
    width: increaseIconSize(IconSizes.SMALL, iconSize),
    marginLeft: 5,
  }),
  check: {
    color: '#080808',
    fontSize: 30,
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
  },
  optionTextHeader: {
    color: '#080808',
  },
  headerText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#080808',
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
