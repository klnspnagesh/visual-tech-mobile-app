import Foundation
import UIKit

// Android relaunches its Activity with FLAG_ACTIVITY_CLEAR_TOP to dismiss the native
// share sheet on rotation; the closest iOS equivalent is dismissing the presented
// UIActivityViewController directly, since we hold a real reference to it here.
@objc(ShareOverlayModule)
class ShareOverlayModule: NSObject {

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return true
  }

  @objc(dismissSystemShareSheet)
  func dismissSystemShareSheet() {
    DispatchQueue.main.async {
      guard let topController = ShareOverlayModule.topMostViewController(),
            topController is UIActivityViewController else {
        return
      }
      topController.dismiss(animated: false, completion: nil)
    }
  }

  private static func topMostViewController() -> UIViewController? {
    guard let keyWindow = UIApplication.shared.connectedScenes
      .compactMap({ $0 as? UIWindowScene })
      .flatMap({ $0.windows })
      .first(where: { $0.isKeyWindow }) else {
      return nil
    }

    var topController = keyWindow.rootViewController
    while let presented = topController?.presentedViewController {
      topController = presented
    }
    return topController
  }
}
