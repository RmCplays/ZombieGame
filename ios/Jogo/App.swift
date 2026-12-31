import UIKit

@main final class App: UIResponder, UIApplicationDelegate {
  func application(_ app: UIApplication, configurationForConnecting sessao: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
    let c = UISceneConfiguration(name: nil, sessionRole: sessao.role)
    c.delegateClass = Cena.self
    return c
  }
}

final class Cena: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ cena: UIScene, willConnectTo sessao: UISceneSession, options: UIScene.ConnectionOptions) {
    guard let cena = cena as? UIWindowScene else { return }
    let w = UIWindow(windowScene: cena)
    w.rootViewController = Jogo()
    w.makeKeyAndVisible()
    window = w
  }

  func sceneWillResignActive(_ cena: UIScene) { (window?.rootViewController as? Jogo)?.guardaCopia() }
}
