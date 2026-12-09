import React, { useEffect } from "react"
import ReactDOM from "react-dom/client"
import { AlertBus, AlertBusProvider, useAlertBus } from "@NamelessLiberty/hephaestus"
import { registerAlertBusHandlers } from "../../shims/sonner"
import "./style.css"
import App from "./App"

if (/android/i.test(navigator.userAgent)) {
  document.documentElement.classList.add("is-android")
}
if (new URLSearchParams(window.location.search).get("mode") === "unlock") {
  document.documentElement.classList.add("is-unlock-window")
}

function AlertBusBridge() {
  const { addAlert, removeAlert } = useAlertBus()
  useEffect(() => registerAlertBusHandlers(addAlert, removeAlert), [addAlert, removeAlert])
  return null
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AlertBusProvider>
      <AlertBusBridge />
      <App />
      <AlertBus position="bottom-center" />
    </AlertBusProvider>
  </React.StrictMode>
)
