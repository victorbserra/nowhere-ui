import { screenSpec } from "./screen.mjs";
import runtime from "./live-bundle.mjs";
import { runCombo } from "./live.mjs";

const literal = (v) =>
  JSON.stringify(v)
    .replaceAll("<", "\\u003c")
    .replaceAll(">", "\\u003e")
    .replaceAll("&", "\\u0026");
function base64(text) {
  const bytes = new TextEncoder().encode(text);
  let raw = "";
  for (let i = 0; i < bytes.length; i += 8192)
    raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(raw);
}
export function attachCombo(target, result, input, plain) {
  const { manifest, files } = result;
  const { app, screen } = runCombo(input);
  if (
    plain.pages.length !== 1 ||
    plain.pages[0].id !== app.combo.id ||
    JSON.stringify(screen) !==
      JSON.stringify(screenSpec.parse(plain.pages[0].screen))
  )
    throw Error("Regenerate the combo before export");
  const config = literal(app.combo);
  const code = runtime.replace(/<\/script/gi, "<\\/script");
  const mobile = ["ios", "android", "react-native"].includes(target);
  const html =
    '<!doctype html><html lang="' +
    screen.language +
    "\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline' 'self'; style-src 'unsafe-inline'; media-src blob:; base-uri 'none'; form-action 'none'\"><title>" +
    screen.title +
    "</title><style>:root{font:16px system-ui;color-scheme:light dark}body{max-width:46rem;margin:auto;padding:1rem}</style></head><body><main></main><script>" +
    code +
    '\nNowhereLive.mountCombo(document.querySelector("main"),' +
    config +
    ")</script></body></html>";
  files["portable.json"] = JSON.stringify(app, null, 2);
  files["combo.json"] = config;
  if (target === "html") files["index.html"] = html;
  else if (target === "android") {
    files["app/src/main/assets/combo.html"] = html;
    files["app/src/main/java/dev/nowhere/sample/MainActivity.kt"] =
      `package dev.nowhere.sample
import android.os.Bundle
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.ComponentActivity
class MainActivity : ComponentActivity() {
  private lateinit var browser: WebView
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    browser=WebView(this).apply {
      webViewClient=WebViewClient()
      settings.javaScriptEnabled=true
      settings.allowFileAccess=false
      settings.allowContentAccess=false
      settings.blockNetworkLoads=true
      loadDataWithBaseURL("https://localhost/", assets.open("combo.html").bufferedReader().use { it.readText() }, "text/html", "utf-8", null)
    }
    setContentView(browser)
  }
  override fun onDestroy(){browser.destroy();super.onDestroy()}
}
`;
  } else if (target === "ios") {
    files["NowhereApp.swift"] = `import SwiftUI
import WebKit
@main struct NowhereApp: App {
    var body: some Scene { WindowGroup { ComboView() } }
}
struct ComboView: UIViewRepresentable {
    func makeUIView(context: Context) -> WKWebView {
        let web = WKWebView()
        if let data = Data(base64Encoded: "${base64(html)}") {
            web.loadHTMLString(String(decoding: data, as: UTF8.self), baseURL: nil)
        }
        return web
    }
    func updateUIView(_ view: WKWebView, context: Context) {}
}
`;
  } else if (target === "react-native") {
    const pkg = JSON.parse(files["package.json"]);
    pkg.dependencies["react-native-webview"] = "14.0.1";
    files["package.json"] = JSON.stringify(pkg, null, 2);
    files["App.jsx"] = `import React from "react";
import {WebView} from "react-native-webview";
import {SafeAreaProvider,SafeAreaView} from "react-native-safe-area-context";
const source={html:${literal(html)}};
export default function App(){return <SafeAreaProvider><SafeAreaView style={{flex:1}}><WebView source={source} originWhitelist={["about:blank"]} allowFileAccess={false} onShouldStartLoadWithRequest={r=>r.url==="about:blank"}/></SafeAreaView></SafeAreaProvider>}`;
  } else {
    files["combo.js"] =
      runtime +
      "\nexport function attach(el){return NowhereLive.mountCombo(el," +
      config +
      ");}\n";
    if (target === "vue" || target === "nuxt")
      files["App.vue"] = `<script setup>
import {onMounted,onUnmounted,ref} from "vue";
import {attach} from "./combo.js";
const root=ref(null);let session;
onMounted(()=>session=attach(root.value));
onUnmounted(()=>session?.destroy());
</script>
<template><main ref="root" /></template>`;
    else
      files["App.jsx"] = `"use client";
import {useRef,useEffect} from "react";
import {attach} from "./combo.js";
export default function App(){
 const root=useRef(null);
 useEffect(()=>{const session=attach(root.current);return ()=>session.destroy()},[]);
 return <main ref={root}/>;
}`;
  }
  manifest.runtime = mobile
    ? "Embedded offline HTML combo in a mobile WebView"
    : "Local DOM combo";
  manifest.owned = ["combo.json"];
  manifest.warnings = [
    "Generated screen files are static references. Regenerate from portable.json to change the initial state.",
  ];
  files["application.json"] = JSON.stringify(manifest, null, 2);
  files["README.md"] = files["AGENTS.md"] =
    files["README.md"].split("\n\n")[0] +
    "\n\n" +
    manifest.runtime +
    ". " +
    manifest.warnings[0] +
    " No API key or server required. Media recording depends on browser support.\n";
  return result;
}
