import {rows,mono,expandable,initialValue} from "./mobile-blocks.mjs";
// Native projects use validated portable screens. No code from the spec is evaluated.
const androidRoot = "app/src/main/java/dev/nowhere/sample/";
const str = (s,ios) => '"'+Array.from(String(s), c=>{
  if(c==='"'||c==="\\"||(!ios&&c==='$')) return "\\"+c;
  const n=c.codePointAt(0);
  if(n<32||n===8232||n===8233||n>=55296&&n<=57343)
    return ios ? "\\u{"+n.toString(16)+"}" : "\\u"+n.toString(16).padStart(4,"0");
  return c;
}).join("")+'"';

function screenCode(screen,i,ios) {
  const q=s=>str(s,ios);
  const text=s=>ios?`Text(verbatim: ${q(s)})`:`Text(${q(s)})`;
  const button=b=>ios?`Button { select(${q(b.id)}, fields) } label: { ${text(b.label)} }.buttonStyle(.borderedProminent)`:
    `Button(onClick = { select(${q(b.id)}, fields.toMap()) }) { ${text(b.label)} }`;
  function block(b,n){
    switch (b.type){
      case "menu":return [text(b.label),...b.items.map(button)].join("\n");
      case "button":return button(b);
      case "text":return text(b.text);
      case "heading":return ios?`${text(b.text)}.font(.title2.bold()).accessibilityAddTraits(.isHeader)`:
        `Text(${q(b.text)}, style = MaterialTheme.typography.titleLarge)`;
      case "divider":return ios?"Divider()":"HorizontalDivider()";
      case "progress":return ios?`ProgressView(value: ${b.value/100}) { ${text(b.label+" · "+b.value+"%")} }`:
        `${text(b.label+" · "+b.value+"%")}
        LinearProgressIndicator(progress = { ${b.value/100}f }, modifier = Modifier.fillMaxWidth())`;
      case "switch":return ios?`Toggle(isOn: Binding(get: { fields[${q(b.id)}] == "true" }, set: { fields[${q(b.id)}] = String($0) })) { ${text(b.label)} }`:
        `Row(Modifier.fillMaxWidth().toggleable(value = fields[${q(b.id)}] == "true", role = Role.Switch, onValueChange = { fields[${q(b.id)}] = it.toString() }), verticalAlignment = Alignment.CenterVertically) {
          Text(${q(b.label)}, modifier = Modifier.weight(1f))
          Switch(checked = fields[${q(b.id)}] == "true", onCheckedChange = null)
        }`;
      case "textarea":return ios?`${text(b.label)}
        TextField(${q(b.label)}, text: Binding(get: { fields[${q(b.id)}] ?? "" }, set: { fields[${q(b.id)}] = $0 }), axis: .vertical).lineLimit(3...6).textFieldStyle(.roundedBorder)`:
        `OutlinedTextField(value = fields[${q(b.id)}] ?: "", onValueChange = { fields[${q(b.id)}] = it }, label = { ${text(b.label)} }, minLines = 3, maxLines = 6, modifier = Modifier.fillMaxWidth())`;
      case "input":return ios?`TextField(${q(b.label)}, text: Binding(get: { fields[${q(b.id)}] ?? "" }, set: { fields[${q(b.id)}] = $0 })).textFieldStyle(.roundedBorder)`:
        `OutlinedTextField(value = fields[${q(b.id)}] ?: "", onValueChange = { fields[${q(b.id)}] = it }, label = { ${text(b.label)} })`;
      case "disclosure":return ios?`DisclosureGroup { ${text(b.text)} } label: { ${text(b.label)} }`:
        `var expanded${n} by remember { mutableStateOf(false) }
        TextButton(onClick = { expanded${n} = !expanded${n} }) { ${text(b.label)} }
        if (expanded${n}) ${text(b.text)}`;
      case "table":{
        const rows=[b.columns,...b.rows].map(row=>"["+row.map(q).join(", ")+"]");
        return ios?`${text(b.label)}.bold()
        ScrollView(.horizontal) {
          Grid(alignment: .leading) {
            ForEach(Array([${rows.join(",")}].enumerated()), id: \\.offset) { row in
              GridRow { ForEach(row.element.indices, id: \\.self) { k in Text(verbatim: row.element[k]) } }
            }
          }
        }`:`${text(b.label)}
        Column(Modifier.horizontalScroll(rememberScrollState())) {
          listOf(${rows.map(r=>"listOf("+r.slice(1,-1)+")").join(",")}).forEach { row ->
            Row { row.forEach { cell -> Text(cell, modifier = Modifier.width(140.dp).padding(4.dp)) } }
          }
        }`;
      }
      case "bar-chart":{
        const max=Math.max(1,...b.items.map(a=>a.value));
        return [text(b.label),...b.items.map(a=>text(a.label+" · "+a.value)+"\n"+(ios?
          `ProgressView(value: ${(a.value/max).toFixed(6)})`:`LinearProgressIndicator(progress = { ${(a.value/max).toFixed(6)}f }, modifier = Modifier.fillMaxWidth())`))].join("\n");
      }
      case "checkbox":return ios?`Button { fields[${q(b.id)}] = String(fields[${q(b.id)}] != "true") } label: {
          Label(${q(b.label)}, systemImage: fields[${q(b.id)}] == "true" ? "checkmark.square.fill" : "square")
        }.accessibilityAddTraits(fields[${q(b.id)}] == "true" ? .isSelected : []).frame(minHeight:44)`:
        `Row(Modifier.fillMaxWidth().heightIn(min=48.dp).toggleable(value = fields[${q(b.id)}] == "true", role = Role.Checkbox, onValueChange = { fields[${q(b.id)}] = it.toString() }), verticalAlignment = Alignment.CenterVertically) {
          Checkbox(checked=fields[${q(b.id)}]=="true",onCheckedChange=null)
          Text(${q(b.label)},Modifier.padding(start=12.dp))
        }`;
      case "number-input":return ios?`TextField(${q(b.label)}, text: Binding(get: { fields[${q(b.id)}] ?? "" }, set: { fields[${q(b.id)}] = $0 })).keyboardType(.decimalPad).textFieldStyle(.roundedBorder)`:
        `OutlinedTextField(value=fields[${q(b.id)}] ?: "", onValueChange={ fields[${q(b.id)}]=it }, keyboardOptions=androidx.compose.foundation.text.KeyboardOptions(keyboardType=androidx.compose.ui.text.input.KeyboardType.Decimal), label={ ${text(b.label)} }, modifier=Modifier.fillMaxWidth())`;
      case "spinner":return ios?`ProgressView { ${text(b.label)} }`:`Row(verticalAlignment=Alignment.CenterVertically) { CircularProgressIndicator(); Text(${q(b.label)},Modifier.padding(start=12.dp)) }`;
      case "radio-group":
      case "rating":return ios?`VStack(alignment:.leading) {
          ${text(b.label)}.bold()
          ForEach([${b.options.map(q).join(",")}], id: \\.self) { option in
            Button { fields[${q(b.id)}] = option } label: {
              HStack { Image(systemName: fields[${q(b.id)}] == option ? "largecircle.fill.circle" : "circle"); Text(verbatim:option) }
            }.accessibilityAddTraits(fields[${q(b.id)}] == option ? .isSelected : []).frame(minHeight:44)
          }
        }`:`Column(Modifier.selectableGroup()) {
          ${text(b.label)}
          listOf(${b.options.map(q).join(",")}).forEach { option ->
            Row(Modifier.fillMaxWidth().heightIn(min=48.dp).selectable(selected=fields[${q(b.id)}]==option,role=Role.RadioButton,onClick={fields[${q(b.id)}]=option}),verticalAlignment=Alignment.CenterVertically){
              RadioButton(selected=fields[${q(b.id)}]==option,onClick=null)
              Text(option,Modifier.padding(start=12.dp))
            }
          }
        }`;
      default: {
        const entries=rows(b);
        if(!entries) throw new Error("Unsupported native block "+b.type);
        if(expandable(b))return entries.map((v,k)=>block({...v,type:"disclosure"},n+"_"+k)).join("\n");
        const code=entries.map(v=>{
          const value=b.type==="quote"?"“"+v.text+"”":v.text;
          if(ios)return (v.label?text(v.label)+".font(.headline)\n":"")+text(value)+(mono(b)?".font(.body.monospaced()).textSelection(.enabled)":b.type==="metric"?".font(.largeTitle)":b.type==="badge"?".font(.caption.bold())":"");
          return (v.label?`Text(${q(v.label)},style=MaterialTheme.typography.titleMedium)\n`:"")+
            `Text(${q(value)}${mono(b)?",fontFamily=androidx.compose.ui.text.font.FontFamily.Monospace":b.type==="metric"?",style=MaterialTheme.typography.headlineLarge":""})`;
        }).join("\n");
        if(b.type==="list"||b.type==="page-header")return code;
        return ios?`VStack(alignment:.leading,spacing:8) {
          ${code}
        }.padding(12).frame(maxWidth:${b.type==="badge"||b.type==="kbd"?"nil":".infinity"},alignment:.leading).background(.thinMaterial,in:RoundedRectangle(cornerRadius:12))`:
        `Card { Column(Modifier.padding(12.dp),verticalArrangement=Arrangement.spacedBy(6.dp)) {
          ${code}
        } }`;
      }
    }
  }
  const defaults=screen.blocks.filter(b=>initialValue(b)!==undefined).map(b=>q(b.id)+(ios?": ":" to ")+q(initialValue(b))).join(", ");
  const body=screen.blocks.map(block).join("\n").replaceAll("\n","\n        ");
  const rgb=screen.accent.slice(1);
  const [r,g,b]=rgb.match(/../g).map(x=>parseInt(x,16)/255);
  const white=[r,g,b].map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0)<=.179;
  if(ios)return `import SwiftUI

struct Page${i}: View {
    let select: (String, [String:String]) -> Void
    @State private var fields: [String:String] = [${defaults || ":"}]
    var body: some View {
      ScrollView {
        LazyVStack(alignment: .leading, spacing: 16) {
        ${text(screen.title)}.font(.largeTitle.bold())
        ${body}
        }.padding().frame(maxWidth:760).frame(maxWidth:.infinity)
      }.tint(Color(red: ${r}, green: ${g}, blue: ${b}))
    }
}
`;
  return `package dev.nowhere.sample

import androidx.compose.foundation.*
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.ui.Alignment
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp

@Composable
fun Page${i}(select: (String, Map<String,String>) -> Unit) {
  val fields = remember { mutableStateMapOf<String,String>(${defaults}) }
  MaterialTheme(colorScheme = MaterialTheme.colorScheme.copy(primary = Color(0xFF${rgb}), onPrimary = Color.${white?"White":"Black"})) {
    Box(Modifier.fillMaxSize(),contentAlignment=Alignment.TopCenter) {
    Column(Modifier.widthIn(max=760.dp).fillMaxSize().safeDrawingPadding().verticalScroll(rememberScrollState()).padding(20.dp),
      verticalArrangement = Arrangement.spacedBy(16.dp)) {
        Text(${q(screen.title)}, style = MaterialTheme.typography.headlineLarge)
        ${body}
    }
    }
  }
}
`;
}

function android(spec) {
  return {
    "settings.gradle.kts":`pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "NowhereApp"
include(":app")
`,
    "gradle.properties":"android.useAndroidX=true\norg.gradle.jvmargs=-Xmx2048m -Dfile.encoding=UTF-8\norg.gradle.workers.max=2\n",
    "app/build.gradle.kts":`plugins {
  id("com.android.application") version "8.9.2"
  id("org.jetbrains.kotlin.android") version "2.1.20"
  id("org.jetbrains.kotlin.plugin.compose") version "2.1.20"
}
android {
  namespace = "dev.nowhere.sample"
  compileSdk = 35
  defaultConfig {
    applicationId = "dev.nowhere.sample"
    minSdk = 24
    targetSdk = 35
    versionCode = 1
    versionName = "1.0"
  }
  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }
  buildFeatures { compose = true }
}
kotlin { jvmToolchain(17) }
dependencies {
  implementation(platform("androidx.compose:compose-bom:2025.04.01"))
  implementation("androidx.compose.material3:material3")
  implementation("androidx.activity:activity-compose:1.10.1")
}
`,
    "app/src/main/AndroidManifest.xml":`<manifest xmlns:android="http://schemas.android.com/apk/res/android">
  <application android:label="NowhereApp" android:theme="@android:style/Theme.Material.Light.NoActionBar" android:allowBackup="false">
    <activity android:name=".MainActivity" android:exported="true" android:windowSoftInputMode="adjustResize">
      <intent-filter>
        <action android:name="android.intent.action.MAIN"/>
        <category android:name="android.intent.category.LAUNCHER"/>
      </intent-filter>
    </activity>
  </application>
</manifest>
`,
    [androidRoot+"Actions.kt"]:`package dev.nowhere.sample

fun handleAction(id: String, values: Map<String,String>) {
    // Validate and connect business actions here.
}
`,
    [androidRoot+"MainActivity.kt"]:`package dev.nowhere.sample

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.*
import androidx.compose.runtime.*

class MainActivity : ComponentActivity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    setContent {
      val pages = listOf(${spec.pages.map(p=>str(p.id,false)).join(", ")})
      val stack = remember { mutableStateListOf(pages.first()) }
      BackHandler(enabled = stack.size > 1) { stack.removeAt(stack.lastIndex) }
      val select: (String, Map<String,String>) -> Unit = { id, values ->
        when {
          id !in pages -> handleAction(id,values)
          id in stack -> while (stack.last()!=id) stack.removeAt(stack.lastIndex)
          else -> stack.add(id)
        }
      }
      when (stack.last()) {
${spec.pages.map((p,i)=>'        "' + p.id + '" -> Page'+i+'(select)').join("\n")}
      }
    }
  }
}
`
  };
}

function xcode(names) {
  const id=n=>String(n).padStart(24,"0");
  const configs=(n,settings)=>["Debug","Release"].map((name,i)=>
    `${id(n+i)} = {isa = XCBuildConfiguration; name = ${name}; buildSettings = { ${settings} }; };`).join("\n")+
    `\n${id(n+2)} = {isa = XCConfigurationList; buildConfigurations = (${id(n)},${id(n+1)},); defaultConfigurationIsVisible = 0; defaultConfigurationName = Release; };`;
  return `// !$*UTF8*$!
{
  archiveVersion = 1;
  classes = {};
  objectVersion = 56;
  objects = {
    ${id(1)} = {isa = PBXProject; buildConfigurationList = ${id(12)}; compatibilityVersion = "Xcode 14.0"; developmentRegion = en; knownRegions = (en,Base,); mainGroup = ${id(2)}; productRefGroup = ${id(3)}; projectDirPath = ""; targets = (${id(4)},); };
    ${id(2)} = {isa = PBXGroup; children = (${names.map((_,i)=>id(100+i)).join(",")},${id(3)},); sourceTree = "<group>"; };
    ${id(3)} = {isa = PBXGroup; children = (${id(5)},); name = Products; sourceTree = "<group>"; };
    ${id(4)} = {isa = PBXNativeTarget; name = NowhereApp; productName = NowhereApp; productReference = ${id(5)}; productType = "com.apple.product-type.application"; buildConfigurationList = ${id(22)}; buildPhases = (${id(6)},); buildRules = (); dependencies = (); };
    ${id(5)} = {isa = PBXFileReference; explicitFileType = wrapper.application; path = NowhereApp.app; sourceTree = BUILT_PRODUCTS_DIR; };
    ${id(6)} = {isa = PBXSourcesBuildPhase; buildActionMask = 2147483647; files = (${names.map((_,i)=>id(200+i)).join(",")},); runOnlyForDeploymentPostprocessing = 0; };
    ${names.map((name,i)=>`${id(100+i)} = {isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = ${name}; sourceTree = "<group>"; };
    ${id(200+i)} = {isa = PBXBuildFile; fileRef = ${id(100+i)}; };`).join("\n")}
    ${configs(10,"SDKROOT = iphoneos; IPHONEOS_DEPLOYMENT_TARGET = 16.0; SWIFT_VERSION = 5.0; CLANG_ENABLE_MODULES = YES;")}
    ${configs(20,'GENERATE_INFOPLIST_FILE = YES; INFOPLIST_KEY_UILaunchScreen_Generation = YES; INFOPLIST_KEY_UIApplicationSceneManifest_Generation = YES; PRODUCT_BUNDLE_IDENTIFIER = dev.nowhere.sample; PRODUCT_NAME = NowhereApp; TARGETED_DEVICE_FAMILY = "1,2"; CURRENT_PROJECT_VERSION = 1; MARKETING_VERSION = 1.0; CODE_SIGN_STYLE = Automatic;')}
  };
  rootObject = ${id(1)};
}
`;
}
function apple(spec) {
  return {
    "Actions.swift":`func handleAction(_ id: String, _ values: [String:String]) {
    // Validate and connect business actions here.
}
`,
    "NowhereApp.swift":`import SwiftUI

@main
struct NowhereApp: App {
    var body: some Scene { WindowGroup { Router() } }
}

struct Router: View {
    @State private var path: [String] = []
    let pages = [${spec.pages.map(p=>str(p.id,true)).join(", ")}]
    func select(_ id: String, _ values: [String:String]) {
        if id == pages.first { path.removeAll() }
        else if let index = path.firstIndex(of:id) { path = Array(path.prefix(index+1)) }
        else if pages.contains(id) { path.append(id) }
        else { handleAction(id,values) }
    }
    var body: some View {
        NavigationStack(path: $path) {
            Page0(select: select).navigationDestination(for: String.self) { id in
                switch id {
${spec.pages.map((p,i)=>'                case "' + p.id + '": Page'+i+'(select: select)').join("\n")}
                default: EmptyView()
                }
            }
        }
    }
}
`
  };
}

export const mobileTargets=["android","ios"];
export function nativeProject(target,spec){
  const ios=target==="ios";
  const files=ios?apple(spec):android(spec);
  const screens=spec.pages.map(({id,screen},i)=>{
    const file=ios?"Page"+i+".swift":androidRoot+"Page"+i+".kt";
    files[file]=screenCode(screen,i,ios);
    return {id,title:screen.title,file};
  });
  if(ios) files["NowhereApp.xcodeproj/project.pbxproj"]=xcode(Object.keys(files));
  files[".gitignore"]=ios?"DerivedData/\nxcuserdata/\n":"local.properties\n.gradle/\n.idea/\nbuild/\n";
  const manifest={target,runtime:ios?"SwiftUI for iOS 16+":"Kotlin with Jetpack Compose",screens,items:[],full:false,owned:[ios?"Actions.swift":androidRoot+"Actions.kt"],warnings:[]};
  files["application.json"]=JSON.stringify(manifest,null,2)+"\n";
  files["portable.json"]=JSON.stringify(spec,null,2)+"\n";
  files["README.md"]=files["AGENTS.md"]=(ios?
    "Open NowhereApp.xcodeproj in Xcode on macOS. Select an iPhone or iPad simulator and press Run. Set your signing team and bundle identifier before installing on a device.":
    "Open this directory in Android Studio with Android SDK 35, JDK 17 and Gradle 8.11.1. Use a local Gradle distribution or run gradle wrapper --gradle-version 8.11.1 first. Sync, select an emulator and press Run. Change applicationId before distribution.")+
    "\n\nUse application.json for screen files. These are single-column mobile layouts. Button and menu IDs matching page IDs navigate. Implement and validate all other actions in "+manifest.owned[0]+". No backend or signing credentials included.\n";
  return {files,manifest};
}
