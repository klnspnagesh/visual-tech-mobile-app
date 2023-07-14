import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
} from 'react-native';
import {DetailModalStyles} from './DetailModalStyles';
import Icon from 'react-native-vector-icons/Ionicons';
import {IconNames, IconSizes, ModalPositions} from '../../../utils/Values';

const DetailHeaderModal = ({
  handleWorkFlowHeaderModal,
  handleWorkflowHeaderCloseModal,
  navigation,
  route,
}) => {
  return (
    <View>
      <Modal
        animationType={ModalPositions.FADE}
        transparent={true}
        propagateSwipe={true}
        visible={handleWorkflowHeaderCloseModal}>
        <TouchableOpacity
          onPress={handleWorkFlowHeaderModal}
          style={DetailModalStyles.wfHeadermodalfirst}>
          <View style={DetailModalStyles.wfHeadercenteredView}>
            <TouchableWithoutFeedback
              style={DetailModalStyles.wfHeadermodalView}>
              <View style={DetailModalStyles.wfHeadermodalView}>
                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity>
                    <Icon
                      name={IconNames.MDCHATBUBBLEELLIPSES}
                      size={IconSizes.SEMISMALL}
                      style={DetailModalStyles.woheadericon}
                    />
                  </TouchableOpacity>
                  <Text style={DetailModalStyles.sharetxt}>Chats</Text>
                </View>
                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity>
                    <Icon
                      name={IconNames.PERSON}
                      size={IconSizes.SEMISMALL}
                      style={DetailModalStyles.woheadericon}
                    />
                  </TouchableOpacity>
                  <Text style={DetailModalStyles.sharetxt}>Contact</Text>
                </View>
                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity style={DetailModalStyles.headerModal}>
                    <Icon
                      name={IconNames.SHARESOCIAL}
                      size={IconSizes.SMALL}
                      style={DetailModalStyles.addIcon}
                    />
                    <Text style={DetailModalStyles.sharetxt}>Share</Text>
                  </TouchableOpacity>
                </View>
                <View style={DetailModalStyles.headerModal}>
                  <TouchableOpacity>
                    <Icon
                      name={IconNames.SEARCH}
                      size={IconSizes.SEMISMALL}
                      style={DetailModalStyles.headermodalsearchicon}
                    />
                  </TouchableOpacity>
                  <Text style={DetailModalStyles.sharetxt}>Search</Text>
                </View>
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};
export default DetailHeaderModal;
