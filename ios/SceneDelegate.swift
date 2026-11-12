import UIKit

/// Scene delegate required by the iOS 27 SDK (scene-based life cycle).
/// Creates the window for the connecting scene and hands it to the React Native
/// factory that `AppDelegate` created at process launch.
class SceneDelegate: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    guard let windowScene = scene as? UIWindowScene else { return }
    guard let appDelegate = UIApplication.shared.delegate as? AppDelegate,
          let factory = appDelegate.reactNativeFactory else {
      return
    }

    let window = UIWindow(windowScene: windowScene)
    self.window = window
    // Keep the app delegate's window in sync for libraries that still read it.
    appDelegate.window = window

    factory.startReactNative(
      withModuleName: "VTMAPP",
      in: window,
      launchOptions: appDelegate.launchOptions
    )
  }
}
