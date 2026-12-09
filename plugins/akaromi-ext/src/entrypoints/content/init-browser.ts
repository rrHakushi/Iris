import { browser } from "wxt/browser"

if (typeof window !== "undefined") {
  ;(window as any).browser = (window as any).browser || browser
}
