import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import "./app.css";
import { LanguageProvider } from "./i18n";
import { Playground } from "./playground";

createRoot(document.getElementById("root")!).render(<StrictMode><LanguageProvider><Playground /></LanguageProvider></StrictMode>);
