import {vueIds,vueBundle} from "./vue-parts.mjs";
import { nextBundle, nextParts } from "./next.mjs";

export const targets = ["next", "vue", "nuxt", "react-native"];
export const supported = target => target === "next" ? nextParts : target==="vue" || target==="nuxt" ? vueIds : ["button", "disclosure"];

const native = {
  button: `import { ActivityIndicator, Pressable, Text } from "react-native";

type Props = { label: string; busy?: boolean; disabled?: boolean; onPress: () => void };

export function NowhereButton({ label, busy = false, disabled = false, onPress }: Props) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled: disabled || busy, busy }} disabled={disabled || busy} onPress={onPress}
    style={({ pressed }) => ({ minHeight: 48, minWidth: 48, padding: 12, flexDirection: "row",
      gap: 8, alignItems: "center", justifyContent: "center", borderRadius: 8,
      opacity: pressed || disabled || busy ? 0.65 : 1, backgroundColor: "#154b80" })}>
    {busy && <ActivityIndicator color="white" />}
    <Text style={{ color: "white", flexShrink: 1 }}>{label}</Text>
  </Pressable>;
}
`,
  disclosure: `import { useState, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";

export function NowhereDisclosure({ label, children }: { label: string; children: ReactNode }) {
  const [expanded, setExpanded] = useState(false);
  return <View>
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ expanded }}
      onPress={() => setExpanded(value => !value)}
      style={{ minHeight: 48, justifyContent: "center", padding: 12, backgroundColor: "#e9f1fa" }}>
      <Text style={{ color: "#153a59" }}>{expanded ? "− " : "+ "}{label}</Text>
    </Pressable>
    <View style={{ display: expanded ? "flex" : "none" }}>{children}</View>
  </View>;
}
`
};

export function platformBundle(catalog, target, parts, prefix = "") {
  if (target === "next") return nextBundle(catalog, parts, prefix);
  if (!targets.includes(target) || !["", "src/", "app/", "src/app/"].includes(prefix)) throw new Error("Unsupported target or source root");
  if (!parts.length || parts.some(id => !supported(target).includes(id))) throw new Error("Unsupported component");
  if(target==="vue" || target==="nuxt") return vueBundle(parts,prefix);
  const files = {}, entries = {};
  for (const part of parts) {
    const name = part === "button" ? "NowhereButton" : "NowhereDisclosure";
    const path = prefix + "components/nowhere/" + name + ".tsx";
    entries[part] = path;
    files[path] = native[part];
  }
  return { entries, files, dependencies: {}, guidance: "Import the named exports. Pass label and onPress to NowhereButton. Test touch and screen readers on device." };
}
