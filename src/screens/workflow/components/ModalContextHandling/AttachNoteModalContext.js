import React, { useContext, useState } from "react";

const AttachNoteUIContext = React.createContext();

export const AttachNoteUIProvider = ({ children }) => {
  const [activeModal, setActiveModal] = useState(null);
  // activeModal = { type: 'note' | 'attachment', stepId: number }

  return (
    <AttachNoteUIContext.Provider value={{ activeModal, setActiveModal }}>
      {children}
    </AttachNoteUIContext.Provider>
  );
};

export const useAttachNoteUI = () => useContext(AttachNoteUIContext);