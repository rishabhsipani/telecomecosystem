import { useState, useCallback } from "react";
import EcosystemViewer from "./components/EcosystemViewer";
import CloudIntro from "./components/CloudIntro";
import RadialColourReveal from "./components/RadialColourReveal";
import CustomCursor from "./components/CustomCursor";
import "./styles/ecosystem.css";
import "./styles/cloud-intro.css";

function isRadialRevealTestRoute() {
  if (typeof window === "undefined") return false;
  return (
    window.location.hash === "#radial-reveal" ||
    new URLSearchParams(window.location.search).get("reveal") === "radial"
  );
}

function App() {
  const [introComplete, setIntroComplete] = useState(false);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  if (isRadialRevealTestRoute()) {
    return <RadialColourReveal />;
  }

  return (
    <>
      <EcosystemViewer introComplete={introComplete} />
      {!introComplete && (
        <CloudIntro onIntroComplete={handleIntroComplete} />
      )}
      <CustomCursor />
    </>
  );
}

export default App;
