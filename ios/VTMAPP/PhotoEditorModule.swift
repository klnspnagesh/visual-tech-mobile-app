import Foundation
import UIKit

@objc(PhotoEditor)
class PhotoEditorModule: NSObject {

    @objc static func requiresMainQueueSetup() -> Bool { return true }

    @objc func openEditor(_ imagePath: String,
                          resolve: @escaping RCTPromiseResolveBlock,
                          reject: @escaping RCTPromiseRejectBlock) {
        DispatchQueue.main.async {
            guard let rootVC = self.topViewController() else {
                reject("ERROR", "No root view controller", nil)
                return
            }

            let editorVC = PhotoEditorViewController(imagePath: imagePath)
            guard editorVC.prepareImage() else {
                reject("E_LOAD_FAILED", "Failed to load image for editing", nil)
                return
            }
            editorVC.modalPresentationStyle = .fullScreen

            editorVC.onSave = { result in
                resolve(result)
            }
            editorVC.onCancel = {
                reject("CANCELLED", "Editor cancelled", nil)
            }

            rootVC.present(editorVC, animated: true)
        }
    }

    private func topViewController() -> UIViewController? {
        let scene = UIApplication.shared.connectedScenes
            .compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive }
        var vc = scene?.windows.first { $0.isKeyWindow }?.rootViewController
        while let presented = vc?.presentedViewController { vc = presented }
        return vc
    }
}
