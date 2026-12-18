import React from "react"
import ReactDOM from "react-dom/client"
import { AlertBus, AlertBusProvider } from "@NamelessLiberty/hephaestus"
import "./style.css"
import App from "./App"

if (/android/i.test(navigator.userAgent)) {
  document.documentElement.classList.add("is-android")
}
if (new URLSearchParams(window.location.search).get("mode") === "unlock") {
  document.documentElement.classList.add("is-unlock-window")
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AlertBusProvider>
      <App />
      <AlertBus />
    </AlertBusProvider>
  </React.StrictMode>
)
