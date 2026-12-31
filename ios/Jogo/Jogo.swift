import UIKit
import WebKit

/// Tela única: mostra o jogo guardado dentro do app.
final class Jogo: UIViewController {
  /* origem aceita pelo servidor das salas (ORIGENS em servidor/worker.js). Não mude: os recordes ficam presos a ela */
  static let esquema = "capacitor", inicio = URL(string: "capacitor://localhost/index.html")!
  private var web: WKWebView!
  private let copia = URL.applicationSupportDirectory.appending(path: "gravacoes.json")

  override var prefersStatusBarHidden: Bool { true }
  /* o dado é arrastado perto da borda de baixo: o primeiro toque ali é do jogo, não do sistema */
  override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .bottom }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(named: "Fundo")
    let c = WKWebViewConfiguration()
    c.setURLSchemeHandler(Arquivos(), forURLScheme: Self.esquema)
    c.mediaTypesRequiringUserActionForPlayback = []
    c.allowsInlineMediaPlayback = true
    c.dataDetectorTypes = []
    c.userContentController.add(Recados(self), name: "qm")
    if let js = restaura() { c.userContentController.addUserScript(WKUserScript(source: js, injectionTime: .atDocumentStart, forMainFrameOnly: true)) }
    #if DEBUG
    Prova.prepara(c)
    #endif
    web = WKWebView(frame: view.bounds, configuration: c)
    web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    web.isOpaque = false
    web.backgroundColor = view.backgroundColor
    web.scrollView.backgroundColor = view.backgroundColor
    web.scrollView.contentInsetAdjustmentBehavior = .never // o jogo já desvia da câmera e da barra de baixo (safe-area-inset)
    web.scrollView.bounces = false
    web.allowsLinkPreview = false
    web.navigationDelegate = self
    web.uiDelegate = self
    view.addSubview(web)
    web.load(URLRequest(url: Self.inicio))
  }

  // MARK: cópia das gravações
  /* o iOS pode apagar o localStorage quando falta espaço: o app guarda uma cópia e a devolve se ele aparecer vazio */
  func guardaCopia() {
    web?.evaluateJavaScript("JSON.stringify(Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('qm_'))))") { [copia] r, _ in
      guard let t = r as? String else { return }
      try? FileManager.default.createDirectory(at: copia.deletingLastPathComponent(), withIntermediateDirectories: true)
      try? Data(t.utf8).write(to: copia, options: .atomic)
    }
  }
  private func restaura() -> String? {
    guard let d = try? Data(contentsOf: copia), let o = try? JSONSerialization.jsonObject(with: d) as? [String: String], !o.isEmpty else { return nil }
    let json = String(decoding: d, as: UTF8.self).replacingOccurrences(of: "\u{2028}", with: "\\u2028").replacingOccurrences(of: "\u{2029}", with: "\\u2029")
    return "if(!Object.keys(localStorage).some(k=>k.startsWith('qm_'))) for(const [k,v] of Object.entries(\(json))) localStorage.setItem(k,v);"
  }

  // MARK: recados do jogo (noIOS em src/ui.js)
  private let leve = UIImpactFeedbackGenerator(style: .light), media = UIImpactFeedbackGenerator(style: .medium), forte = UIImpactFeedbackGenerator(style: .heavy), aviso = UINotificationFeedbackGenerator()
  fileprivate func recebe(_ m: [String: Any]) {
    switch m["vibra"] as? String {
    case "leve": leve.impactOccurred()
    case "media": media.impactOccurred()
    case "forte": forte.impactOccurred()
    case "sucesso": aviso.notificationOccurred(.success)
    default: break
    }
    if let t = m["convida"] as? String, presentedViewController == nil {
      let s = UIActivityViewController(activityItems: [t], applicationActivities: nil)
      s.popoverPresentationController?.sourceView = view // no iPad a janela precisa de um ponto de partida
      s.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.safeAreaInsets.top + 120, width: 1, height: 1)
      present(s, animated: true)
    }
  }
}

extension Jogo: WKNavigationDelegate, WKUIDelegate {
  /* o jogo nunca sai desta página; links (política de privacidade) abrem no Safari */
  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void) {
    guard let u = a.request.url, u.scheme != Self.esquema else { return decisionHandler(.allow) }
    if u.scheme == "https" { UIApplication.shared.open(u) }
    decisionHandler(.cancel)
  }
  /* links com target="_blank" chegam aqui se o de cima deixar passar */
  func webView(_ w: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? { nil }
  /* o iOS pode encerrar a página por falta de memória: abre de novo, e o jogo oferece continuar a partida */
  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.load(URLRequest(url: Self.inicio)) }
  #if DEBUG
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) { Prova.roda(w) }
  #endif
}

/// Repassa os recados sem prender a tela na memória.
private final class Recados: NSObject, WKScriptMessageHandler {
  weak var jogo: Jogo?
  init(_ j: Jogo) { jogo = j }
  func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) {
    if let d = m.body as? [String: Any] { jogo?.recebe(d) }
  }
}

/// Entrega os arquivos da pasta www, que vai dentro do app.
private final class Arquivos: NSObject, WKURLSchemeHandler {
  private let pasta = Bundle.main.resourceURL!.appending(path: "www").standardizedFileURL
  func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
    let u = t.request.url!, f = pasta.appending(path: u.path).standardizedFileURL
    let d = f.path.hasPrefix(pasta.path + "/") ? try? Data(contentsOf: f) : nil
    let tipo = ["html": "text/html; charset=utf-8", "js": "text/javascript; charset=utf-8", "png": "image/png"][f.pathExtension.lowercased()] ?? "application/octet-stream"
    t.didReceive(HTTPURLResponse(url: u, statusCode: d == nil ? 404 : 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": d == nil ? "text/plain" : tipo, "Content-Length": String(d?.count ?? 0)])!)
    t.didReceive(d ?? Data())
    t.didFinish()
  }
  func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
}
