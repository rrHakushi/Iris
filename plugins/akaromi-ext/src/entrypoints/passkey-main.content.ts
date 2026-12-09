import "./content/passkey-injected.js"

export default defineContentScript({
  matches: ["<all_urls>"],
  world: "MAIN",
  runAt: "document_start",
  allFrames: false,
  main() {},
})
