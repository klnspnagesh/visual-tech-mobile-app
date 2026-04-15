// Module-level flag to signal that PdfComView is currently open.
// CPDFReaderView launches a native Android Activity which causes the
// React Native AppState to briefly go background → active. This flag
// lets BottomtabsNavigation skip the socket/sync logic in that case.
const pdfViewerFlag = {isOpen: false};
 
export const setPdfViewerOpen = val => {
  pdfViewerFlag.isOpen = val;
};
 
export const isPdfViewerOpen = () => pdfViewerFlag.isOpen;