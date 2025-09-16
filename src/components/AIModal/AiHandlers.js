import { GoogleGenAI } from "@google/genai";
import { secretKeys } from "../../config/Environment";
import Strings from "../../utils/Strings";
 
export const aiFunction = async (aiNote,setMessageModalVisible,
    setShowMessage) => {
  const ai = new GoogleGenAI({
    apiKey: secretKeys.aiKey,
  });
 
  let prompt = "";
 
if (aiNote && aiNote.trim() !== "") {
      const aiObject = { Note: aiNote };
  prompt = `
    I will give you a JSON and I need you to paraphrase each field, avoiding bad words.
    The response must be only a JSON.
    This is the JSON: ${JSON.stringify(aiObject)}
  `;
} else {
   setShowMessage(Strings.AINOTE);
    setMessageModalVisible(true);
    return null;
}
 
  const response = await ai.models.generateContent({
    model: "gemini-2.0-flash",
    contents: prompt,
  });
 
 
  let raw = response.text.trim();
  const fencedMatch = raw.match(/```json\s*([\s\S]*?)\s*```/i);
  const jsonString = fencedMatch
    ? fencedMatch[1]
    : raw.replace(/(^`|`$)/g, "");
 
  try {
    const data = JSON.parse(jsonString);
    return data["Note"];
  } catch (e) {
    console.error("JSON parse error:", e, jsonString);
    return ;
  }
};