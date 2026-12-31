#if DEBUG
import UIKit
import WebKit

/// Só na versão de teste, nunca na da loja: roda dentro do jogo o arquivo indicado em QM_TESTE e grava fotos e resultado em QM_SAIDA (ver ios/teste/roda.js).
@MainActor enum Prova {
  static let env = ProcessInfo.processInfo.environment
  static var feita = false
  static func prepara(_ c: WKWebViewConfiguration) {
    guard env["QM_TESTE"] != nil else { return }
    c.userContentController.addScriptMessageHandler(Resposta(), contentWorld: .page, name: "prova")
  }
  static func roda(_ w: WKWebView) {
    guard !feita, let a = env["QM_TESTE"], let js = try? String(contentsOfFile: a, encoding: .utf8) else { return }
    feita = true
    w.callAsyncJavaScript(js, arguments: [:], in: nil, in: .page) { r in
      if case .failure(let e) = r { grava("resultado.json", try? JSONSerialization.data(withJSONObject: ["falha": "\((e as NSError).userInfo)"])) }
    }
  }
  static func grava(_ nome: String, _ d: Data?) { try? d?.write(to: URL(filePath: env["QM_SAIDA"] ?? "/tmp").appending(path: nome)) }

  final class Resposta: NSObject, WKScriptMessageHandlerWithReply {
    func userContentController(_ c: WKUserContentController, didReceive m: WKScriptMessage) async -> (Any?, String?) {
      guard let d = m.body as? [String: Any] else { return (nil, "recado inválido") }
      if let n = d["foto"] as? String, let v = m.webView?.window {
        let f = UIGraphicsImageRendererFormat(); f.scale = v.screen.scale; f.opaque = true
        grava(n + ".png", UIGraphicsImageRenderer(size: v.bounds.size, format: f).pngData { _ in v.drawHierarchy(in: v.bounds, afterScreenUpdates: true) })
      }
      if let r = d["resultado"] { grava("resultado.json", try? JSONSerialization.data(withJSONObject: r)) }
      return (true, nil)
    }
  }
}
#endif
