import { nextBundle, nextParts } from "./next.mjs";

export const targets = ["next", "vue", "nuxt", "react-native"];
export const supported = target => target === "next" ? nextParts : ["button", "disclosure"];

const vue = {
  button: `<script setup lang="ts">
defineProps<{ label: string; busy?: boolean; disabled?: boolean }>();
defineEmits<{ click: [event: MouseEvent] }>();
</script>

<template>
  <button type="button" :aria-busy="!!busy" :disabled="busy || disabled" @click="$emit('click', $event)">
    <span v-if="busy" aria-hidden="true">… </span>{{ label }}
  </button>
</template>

<style scoped>
button { min-height: 44px; padding: 0.5rem 1rem; border-radius: 0.5rem; }
button:disabled { opacity: 0.6; }
</style>
`,
  disclosure: `<script setup lang="ts">
defineProps<{ label: string }>();
</script>

<template>
  <details>
    <summary>{{ label }}</summary>
    <slot />
  </details>
</template>

<style scoped>
summary { min-height: 44px; line-height: 44px; cursor: pointer; }
</style>
`
};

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
  const files = {}, entries = {};
  const mobile = target === "react-native";
  for (const part of parts) {
    const name = part === "button" ? "NowhereButton" : "NowhereDisclosure";
    const path = prefix + "components/nowhere/" + name + (mobile ? ".tsx" : ".vue");
    entries[part] = path;
    files[path] = (mobile ? native : vue)[part];
  }
  return { entries, files, dependencies: {}, guidance: mobile
    ? "Import the named exports. Pass label and onPress to NowhereButton. Test touch and screen readers on device."
    : "Import the default .vue components directly. Pass label and listen for click. Check SSR and hydration." };
}
