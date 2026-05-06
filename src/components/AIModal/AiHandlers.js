import { getAiNotesApiHandler} from '../../services/AuthService';

export const aiFunction = async (aiNote, setMessageModalVisible, setShowMessage) => {
  const  aiResponseNote = await getAiNotesApiHandler(aiNote)
  return aiResponseNote || ""
};
