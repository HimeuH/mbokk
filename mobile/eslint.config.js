const { defineConfig } = require("eslint/config");
const expo = require("eslint-config-expo/flat");

// Colours and raw text belong to the design system (docs/design-system.md).
const designSystem = {
  "no-restricted-syntax": [
    "error",
    {
      selector: "Literal[value=/^#[0-9a-fA-F]{3,8}$/]",
      message: "Use a colour from @/theme/tokens.",
    },
    {
      selector: "Property[key.name=/^(margin|padding|border)?(left|right|Left|Right)(Width)?$/]",
      message: "Use start/end: Wolof in Arabic letters reads right to left.",
    },
  ],
  "no-restricted-imports": [
    "error",
    {
      paths: [
        {
          name: "react-native",
          importNames: ["Text", "Button", "TouchableOpacity"],
          message: "Use the components in @/components/ui.",
        },
      ],
    },
  ],
};

module.exports = defineConfig([
  expo,
  { ignores: ["dist/*", ".expo/*"] },
  { files: ["src/**/*.{ts,tsx}"], rules: designSystem },
  { files: ["src/theme/**"], rules: { "no-restricted-syntax": "off" } },
  { files: ["src/components/ui/text.tsx"], rules: { "no-restricted-imports": "off" } },
]);
