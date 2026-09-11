import Foundation
import UIKit

// Unlike Android, whose chooser Activity gets torn down and needs relaunching on
// rotation, UIActivityViewController survives rotation on its own - there's no native
// dismiss/relaunch needed here, only a way for JS to check whether it's up.
@objc(ShareOverlayModule)
class ShareOverlayModule: NSObject {

  @objc
  static func requiresMainQueueSetup() -> Bool {
    return true
  }

  // JS can't observe UIActivityViewController's presentation state on its own (it's
  // presented in-process, so AppState never leaves 'active'); expose the real native
  // state instead of guessing from JS-side flags.
  @objc(isShareSheetPresented:reject:)
  func isShareSheetPresented(
    _ resolve: @escaping RCTPromiseResolveBlock,
    reject: @escaping RCTPromiseRejectBlock
  ) {
    DispatchQueue.main.async {
      resolve(ShareOverlayModule.topMostViewController() is UIActivityViewController)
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
