import { useState, useCallback, useEffect } from "react";
import EcosystemViewer from "./components/EcosystemViewer";
import CloudIntro from "./components/CloudIntro";
import RadialColourReveal from "./components/RadialColourReveal";
import CustomCursor from "./components/CustomCursor";
import AdminApp from "./admin/AdminApp";
import { loadStore, buildViewerData } from "./admin/ecosystemStore";
import {
  fetchPublicEcosystemData,
  isPublicSupabaseEnabled,
} from "./admin/apiClient";
import "./styles/ecosystem.css";
import "./styles/cloud-intro.css";

function isRadialRevealTestRoute() {
  if (typeof window === "undefined") return false;
  return (
    window.location.hash === "#radial-reveal" ||
    new URLSearchParams(window.location.search).get("reveal") === "radial"
  );
}

function isAdminRoute() {
  if (typeof window === "undefined") return false;
  return (
    window.location.hash === "#admin" ||
    new URLSearchParams(window.location.search).get("admin") === "1"
  );
}

function getSharedEcosystemId() {
  if (typeof window === "undefined") return null;
  return new URLSearchParams(window.location.search).get("ecosystem");
}

function SharedEcosystemView({ ecosystemId, onAdminLogin }) {
  const [state, setState] = useState(() => {
    if (!isPublicSupabaseEnabled()) {
      const store = loadStore();
      const data = buildViewerData(store, ecosystemId);
      return data
        ? { status: "ready", viewerData: data, error: "" }
        : { status: "error", viewerData: null, error: "Ecosystem not found." };
    }
    return { status: "loading", viewerData: null, error: "" };
  });

  useEffect(() => {
    if (!isPublicSupabaseEnabled()) return;
    let cancelled = false;
    fetchPublicEcosystemData(ecosystemId)
      .then((res) => {
        if (cancelled) return;
        if (res?.viewerData) {
          setState({ status: "ready", viewerData: res.viewerData, error: "" });
        } else {
          setState({
            status: "error",
            viewerData: null,
            error: "Published ecosystem not found.",
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setState({
          status: "error",
          viewerData: null,
          error:
            err?.message ||
            "This ecosystem does not exist or is not published yet.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [ecosystemId]);

  if (state.status === "loading") {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0f172a",
          color: "#f8fafc",
          fontFamily: "Plus Jakarta Sans, sans-serif",
          fontSize: 15,
        }}
      >
        Loading ecosystem...
      </div>
    );
  }

  if (state.status === "error" || !state.viewerData) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          padding: 24,
          background: "#0f172a",
          color: "#f8fafc",
          fontFamily: "Plus Jakarta Sans, sans-serif",
          textAlign: "center",
        }}
      >
        <h2 style={{ margin: 0, fontSize: 22 }}>
          Ecosystem Unavailable
        </h2>
        <p style={{ margin: 0, color: "#94a3b8", maxWidth: 420, fontSize: 14 }}>
          {state.error ||
            "This ecosystem could not be found or is currently saved as a draft."}
        </p>
        <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
          <button
            type="button"
            onClick={() => {
              window.location.href = window.location.pathname;
            }}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              border: "1px solid #334155",
              background: "#1e293b",
              color: "#f8fafc",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Go to Main Ecosystem
          </button>
          <button
            type="button"
            onClick={onAdminLogin}
            style={{
              padding: "9px 16px",
              borderRadius: 8,
              border: "none",
              background: "#2563eb",
              color: "#ffffff",
              cursor: "pointer",
              fontFamily: "inherit",
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            Admin Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <EcosystemViewer
        introComplete={true}
        ecosystemData={state.viewerData}
        onAdminLogin={onAdminLogin}
      />
      <CustomCursor />
    </>
  );
}

function App() {
  const [introComplete, setIntroComplete] = useState(false);
  const [adminMode, setAdminMode] = useState(() => isAdminRoute());
  const sharedEcosystemId = getSharedEcosystemId();

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  if (adminMode) {
    return (
      <AdminApp
        onExitAdmin={() => {
          if (window.location.hash === "#admin") {
            window.history.replaceState(
              null,
              "",
              window.location.pathname + window.location.search
            );
          }
          setAdminMode(false);
        }}
      />
    );
  }

  if (sharedEcosystemId) {
    return (
      <SharedEcosystemView
        ecosystemId={sharedEcosystemId}
        onAdminLogin={() => setAdminMode(true)}
      />
    );
  }

  if (isRadialRevealTestRoute()) {
    return <RadialColourReveal />;
  }

  return (
    <>
      <EcosystemViewer
        introComplete={introComplete}
        onAdminLogin={() => setAdminMode(true)}
      />
      {!introComplete && (
        <CloudIntro onIntroComplete={handleIntroComplete} />
      )}
      <CustomCursor />
    </>
  );
}

export default App;
