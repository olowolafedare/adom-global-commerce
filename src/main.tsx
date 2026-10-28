import React, { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes } from "react-router";
import AdomPlatformLanding from "./pages/AdomPlatformLanding";
import "./index.css";

function App() {
  return <BrowserRouter><Routes><Route path="*" element={<AdomPlatformLanding />} /></Routes></BrowserRouter>;
}

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
