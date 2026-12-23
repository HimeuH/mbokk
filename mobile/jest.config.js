const preset = require("jest-expo/jest-preset");

// Published as ES modules only, so Jest has to compile them.
const esmOnly = "use-intl|intl-messageformat|icu-minify|@formatjs";

module.exports = {
  preset: "jest-expo",
  setupFiles: ["<rootDir>/jest.setup.js"],
  transformIgnorePatterns: preset.transformIgnorePatterns.map((p) =>
    p.startsWith("/node_modules/(?!(.pnpm|") ? p.replace("(.pnpm|", `(.pnpm|${esmOnly}|`) : p,
  ),
  moduleNameMapper: {
    "^lucide-react-native/icons/(.*)$": "<rootDir>/node_modules/lucide-react-native/dist/cjs/icons/$1.js",
    "^@/messages/(.*)$": "<rootDir>/messages/$1",
    "^@/(.*)$": "<rootDir>/src/$1",
  },
};
