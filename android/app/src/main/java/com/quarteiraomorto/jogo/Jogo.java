package com.quarteiraomorto.jogo;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.window.OnBackInvokedDispatcher;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Collections;
import java.util.Locale;

/** Tela única: mostra o jogo guardado dentro do app. */
public class Jogo extends Activity {
  /* origem aceita pelo servidor das salas (ORIGENS em servidor/worker.js). Não mude: os recordes ficam presos a ela */
  private static final String HOST = "localhost", INICIO = "https://" + HOST + "/index.html";
  private FrameLayout caixa;
  private WebView web;
  private ImageView capa; // ícone no lugar da tela vazia, até o jogo aparecer

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    caixa = new FrameLayout(this);
    caixa.setBackgroundColor(getColor(R.color.fundo));
    setContentView(caixa);
    if (Build.VERSION.SDK_INT >= 30) telaCheia();
    if (Build.VERSION.SDK_INT >= 33)
      getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::voltar);
    abre();
  }

  /* esconde a barra de cima e desvia o jogo da câmera, da barra de baixo e do teclado */
  private void telaCheia() {
    WindowManager.LayoutParams p = getWindow().getAttributes();
    p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
    getWindow().setAttributes(p);
    getWindow().setDecorFitsSystemWindows(false);
    caixa.setOnApplyWindowInsetsListener((v, i) -> {
      Insets m = i.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
      v.setPadding(m.left, m.top, m.right, m.bottom);
      return WindowInsets.CONSUMED;
    });
    WindowInsetsController c = getWindow().getInsetsController();
    if (c == null) return;
    c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    c.hide(WindowInsets.Type.statusBars());
  }

  private void abre() {
    web = new WebView(this);
    web.setBackgroundColor(getColor(R.color.fundo));
    web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100);
    web.setWebViewClient(new Cliente());
    caixa.addView(web, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    int lado = Math.round(128 * getResources().getDisplayMetrics().density);
    capa = new ImageView(this);
    capa.setImageResource(R.mipmap.icone);
    caixa.addView(capa, new FrameLayout.LayoutParams(lado, lado, Gravity.CENTER));
    web.loadUrl(INICIO);
  }
  private void tiraCapa() { if (capa != null) caixa.removeView(capa); capa = null; }

  private class Cliente extends WebViewClient {
    @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (!HOST.equals(u.getHost())) return null;
      String nome = u.getPath() == null ? "" : u.getPath().substring(1);
      try { return new WebResourceResponse(tipo(nome), nome.endsWith(".png") ? null : "utf-8", getAssets().open(nome)); }
      catch (IOException e) {
        return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
      }
    }
    /* o jogo nunca sai desta página; links (política de privacidade) abrem no navegador */
    @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
      Uri u = r.getUrl();
      if (HOST.equals(u.getHost())) return false;
      if ("https".equals(u.getScheme())) try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (ActivityNotFoundException e) { /* sem navegador */ }
      return true;
    }
    @Override public void onPageCommitVisible(WebView v, String url) { tiraCapa(); }
    @Override public void onPageFinished(WebView v, String url) {
      tiraCapa();
      v.evaluateJavascript("typeof voltarTela", t -> {
        if (t == null || t.contains("function") || isFinishing()) return;
        new AlertDialog.Builder(Jogo.this).setMessage(R.string.webview_antigo).setPositiveButton(android.R.string.ok, null).show();
      });
    }
    /* o Android pode encerrar a página por falta de memória: abre de novo, e o jogo oferece continuar a partida */
    @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
      tiraCapa(); caixa.removeView(v); v.destroy();
      if (v == web && !isFinishing()) abre();
      return true;
    }
  }

  private static String tipo(String nome) {
    String n = nome.toLowerCase(Locale.ROOT);
    return n.endsWith(".html") ? "text/html" : n.endsWith(".js") ? "text/javascript" : n.endsWith(".png") ? "image/png" : "application/octet-stream";
  }

  /* o jogo decide para onde voltar; no menu, o app vai para segundo plano */
  private void voltar() {
    web.evaluateJavascript("typeof voltarTela==='function'&&voltarTela()", r -> { if (!"true".equals(r)) moveTaskToBack(true); });
  }
  @SuppressWarnings("deprecation") @Override public void onBackPressed() { voltar(); }

  @Override protected void onPause() { super.onPause(); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { caixa.removeAllViews(); web.destroy(); super.onDestroy(); }
}
