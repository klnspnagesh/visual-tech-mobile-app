import { GoogleGenAI } from "@google/genai";
 
export const aiFunction = async (aiNote,setMessageModalVisible,
    setShowMessage) => {
  const ai = new GoogleGenAI({
    apiKey: "AIzaSyA_sVYR4A8Ffzqu1smTtA1YeCtrzNEVrqM",
  });
 
  let prompt = "";
 
  // if (aiNote && aiNote.trim() !== "") {
    // Case 1: paraphrase existing note

const technicianPrompts = [
  `Please generate a JSON with one key "Note". The "Note" value should be a motivational sentence for a technician.`,
  `Please generate a JSON with one key "Note". The "Note" value should be a troubleshooting reminder for a field technician.`,
  `Please generate a JSON with one key "Note". The "Note" value should be a safety guideline for a technician.`,
  `Please generate a JSON with one key "Note". The "Note" value should be a daily work tip for a technician.`,
  `Please generate a JSON with one key "Note". The "Note" value should be a customer communication tip for a technician.`
];
 
if (aiNote && aiNote.trim() !== "") {
      const aiObject = { Note: aiNote };
  // paraphrase case
  prompt = `
    I will give you a JSON and I need you to paraphrase each field, avoiding bad words.
    The response must be only a JSON.
    This is the JSON: ${JSON.stringify(aiObject)}
  `;
} else {
  // pick a random technician prompt
  // prompt = technicianPrompts[Math.floor(Math.random() * technicianPrompts.length)];
  // Alert.alert('Type something in the description to see AI features.')
   setShowMessage("Type something in the description to see AI features.");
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
    return data["Note"]; // always return a usable note
  } catch (e) {
    console.error("JSON parse error:", e, jsonString);
    // fallback data if AI response is not valid
    return ;
  }
};