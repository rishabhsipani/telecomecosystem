import { useState, useCallback } from "react";
import EcosystemViewer from "./components/EcosystemViewer";
import CloudIntro from "./components/CloudIntro";
import RadialColourReveal from "./components/RadialColourReveal";
import CustomCursor from "./components/CustomCursor";
import AdminApp from "./admin/AdminApp";
import { loadStore, buildViewerData } from "./admin/ecosystemStore";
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
            window.history.replaceState(null, "", window.location.pathname + window.location.search);
          }
          setAdminMode(false);
        }}
      />
    );
  }

  if (sharedEcosystemId) {
    const store = loadStore();
    const viewerData = buildViewerData(store, sharedEcosystemId);
    if (viewerData) {
      return (
        <>
          <EcosystemViewer
            introComplete={true}
            ecosystemData={viewerData}
            onAdminLogin={() => setAdminMode(true)}
          />
          <CustomCursor />
        </>
      );
    }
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
