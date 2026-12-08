import { io } from "socket.io-client";
import { useEffect, useState } from "react";
export const socket = io({ autoConnect: false });
export const playerNameKey = "fastelavn.playerName";
export function browserEntry() {
  let entry = localStorage.getItem("fastelavn.entry");
  if (!entry) {
    entry = Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    localStorage.setItem("fastelavn.entry", entry);
  }
  return entry;
}
export function action(event, payload = {}) {
  return new Promise((ok, fail) => {
    if (!socket.connected) return fail(Error("Reconnecting to the festival."));
    socket
      .timeout(6500)
      .emit(event, payload, (err, r) =>
        err || !r?.ok
          ? fail(
              Error(
                err
                  ? "Connection interrupted. Try again."
                  : r?.error || "Please try again.",
              ),
            )
          : ok(r),
      );
  });
}
export function useFestival() {
  const [world, setWorld] = useState(null),
    [me, setMe] = useState(null),
    [host, setHost] = useState(null),
    [online, setOnline] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    const participant = ["/join", "/play"].includes(location.pathname);
    if (participant) browserEntry();
    function connect() {
      setOnline(true);
      setError("");
      if (participant && localStorage.getItem("bb.session"))
        action("recover", { token: localStorage.getItem("bb.session") }).catch(
          (e) => {
            setError(e.message);
            if (/ended|expired/.test(e.message)) {
              localStorage.removeItem("bb.session");
              setMe(null);
            }
          },
        );
      if (location.pathname === "/admin" && sessionStorage.getItem("bb.host"))
        action("login", { pin: sessionStorage.getItem("bb.host") }).catch(
          () => {
            sessionStorage.removeItem("bb.host");
            setHost(null);
          },
        );
    }
    function disconnect() {
      setOnline(false);
      setHost(null);
    }
    function w(s) {
      s.clock = s.now - Date.now();
      setWorld(s);
    }
    function m(p) {
      if (p.removed) {
        setError("Your place was cleared by the host.");
        localStorage.removeItem("bb.session");
        setMe(null);
      } else {
        if (participant) localStorage.setItem(playerNameKey, p.name);
        setMe(p);
      }
    }
    function storage(e) {
      if (participant && e.key === "bb.session" && e.newValue)
        action("recover", { token: e.newValue }).catch((e) =>
          setError(e.message),
        );
    }
    function hostReady() {
      socket.disconnect();
      socket.connect();
    }
    function hostOffline() {
      setOnline(false);
      setError("The host is offline. Please wait for them to reconnect.");
    }
    socket.on("host-ready", hostReady).on("host-offline", hostOffline);
    socket
      .on("connect", connect)
      .on("disconnect", disconnect)
      .on("world", w)
      .on("me", m)
      .on("host", setHost);
    window.addEventListener("storage", storage);
    socket.connect();
    return () => {
      window.removeEventListener("storage", storage);
      socket.off("host-ready", hostReady).off("host-offline", hostOffline);
      socket
        .off("connect", connect)
        .off("disconnect", disconnect)
        .off("world", w)
        .off("me", m)
        .off("host", setHost);
      socket.disconnect();
    };
  }, []);
  return { world, me, host, online, error, setError };
}
