// Keeps a text transcript of an AI troubleshooting conversation in the file
// room. It is an ordinary attachment on the record the conversation happened
// on - the work order, or the equipment on the equipment screen - so the server
// links it up the chain exactly like any other attachment there (a work order
// attachment also lands on its customer, an equipment one on its customer).
//
// Written when the conversation goes quiet: a few minutes without a new
// message, the app going to the background, or the screen closing. Each save
// replaces the same attachment, so a conversation is one file however long it
// runs. The conversation itself is always in pack_ai; this is the copy people
// browse with the rest of the record's files.

import { useCallback, useEffect, useRef } from 'react';
import { AppState } from 'react-native';
import RNFS from 'react-native-fs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { uploadMediaToBlob } from '../../services/AttachmentServices';
import { recordTroubleshootFiles } from '../../services/AIServices';
import { notesTagsTypes } from '../../utils/constants';

const IDLE_MS = 3 * 60 * 1000;
const attachmentKey = sessionId => `ai_transcript_attachment_${sessionId}`;

const speaker = role => (role === 'user' ? 'Technician' : 'Assistant');

export const buildTranscript = ({ messages, equipment, workOrderId, workOrderName }) => {
  const header = [
    'AI troubleshooting conversation',
    workOrderId ? `Work order: ${workOrderName || workOrderId}` : null,
    equipment
      ? `Equipment: ${[equipment.equipment_type || equipment.name, equipment.model_number, equipment.serial_number]
          .filter(Boolean)
          .join(' / ')}`
      : null,
    `Saved: ${new Date().toLocaleString()}`,
  ].filter(Boolean);
  const body = messages
    .filter(m => m?.content)
    .map(m => `${speaker(m.role)}:\n${String(m.content).trim()}`);
  return `${header.join('\n')}\n\n${body.join('\n\n')}\n`;
};

const useConversationTranscript = ({
  sessionId,
  messages,
  equipment,
  workOrderId,
  workOrderName,
  // The transcript attachment the server has on record for this conversation,
  // from any device. Wins over this device's own memory of it.
  transcriptAttachmentId,
}) => {
  // Read from timers and AppState callbacks, which would otherwise see stale
  // values.
  const latest = useRef({});
  latest.current = { sessionId, messages, equipment, workOrderId, workOrderName, transcriptAttachmentId };
  const savedCount = useRef({});
  const saving = useRef(false);

  const save = useCallback(async () => {
    const {
      sessionId: id,
      messages: msgs,
      equipment: eq,
      workOrderId: woId,
      workOrderName: woName,
      transcriptAttachmentId: serverTranscriptId,
    } = latest.current;
    const count = msgs?.filter(m => m?.content).length ?? 0;
    if (!id || count === 0 || savedCount.current[id] === count || saving.current) return;
    // Not on the equipment screen without an equipment id, or anywhere
    // without a record to attach to.
    const referenceType = woId ? notesTagsTypes.work_order : notesTagsTypes.equipment;
    const referenceId = woId || eq?.equipment_id;
    if (!referenceId) return;

    saving.current = true;
    const fileName = `ai_conversation_${id}.txt`;
    const path = `${RNFS.CachesDirectoryPath}/${fileName}`;
    try {
      await RNFS.writeFile(path, buildTranscript({ messages: msgs, equipment: eq, workOrderId: woId, workOrderName: woName }), 'utf8');
      let existingId = serverTranscriptId || null;
      if (!existingId) {
        try {
          existingId = await AsyncStorage.getItem(attachmentKey(id));
        } catch {}
      }
      const result = await uploadMediaToBlob(path, {
        reference_id: referenceId,
        reference_type: referenceType,
        ...(woId ? { work_order_id: woId } : {}),
        display_name: `AI conversation ${new Date().toLocaleDateString()}`,
        file_name: fileName,
        ...(existingId ? { existing_attachment_id: Number(existingId) } : {}),
      });
      const attachmentId = result?.attachmentRecord?.attachment_id;
      if (attachmentId) {
        try {
          await AsyncStorage.setItem(attachmentKey(id), String(attachmentId));
        } catch {}
        // Shared with other devices, and linked to the technician.
        await recordTroubleshootFiles(id, { transcriptAttachmentId: attachmentId });
      }
      savedCount.current[id] = count;
    } catch (err) {
      // The conversation is safe in pack_ai; the next quiet spell tries again.
      console.error('[AI] saving the conversation transcript failed:', err);
    } finally {
      saving.current = false;
    }
  }, []);

  // A few quiet minutes after the last message.
  useEffect(() => {
    if (!sessionId || !messages?.length) return;
    const timer = setTimeout(save, IDLE_MS);
    return () => clearTimeout(timer);
  }, [sessionId, messages, save]);

  // The app going to the background, and the screen closing.
  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      if (state === 'background' || state === 'inactive') save();
    });
    return () => {
      sub.remove();
      save();
    };
  }, [save]);

  return { saveTranscript: save };
};

export default useConversationTranscript;
