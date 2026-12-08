import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/800.css";
import "@fontsource/barlow-condensed/800-italic.css";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "@fontsource/dm-sans/800.css";
import { Display } from "./common.jsx";
import { Admin } from "./admin.jsx";
import { Player } from "./player.jsx";
import { useFestival } from "./net.js";
import "./style.css";
const titles = {
  "/admin": "Host desk",
  "/join": "Player controller",
  "/play": "Player controller",
};
document.title =
  "Fastelavn · " + (titles[location.pathname] || "Festival grounds");
function App() {
  const props = useFestival();
  return location.pathname === "/admin" ? (
    <Admin {...props} />
  ) : ["/join", "/play"].includes(location.pathname) ? (
    <Player {...props} />
  ) : (
    <Display {...props} />
  );
}
createRoot(document.getElementById("root")).render(<App />);
