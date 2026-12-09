import "./content/init-browser"
import "./content/event-shield.js"
import "./content/detection.js"
import "./content/fill.js"
import "./content/badge.js"
import "./content/InlineAutofillMenu"
import "./content/content.js"

export default defineContentScript({
  matches: ["<all_urls>"],
  runAt: "document_idle",
  main() {},
})
