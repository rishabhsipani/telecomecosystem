import { useState, useCallback } from "react";
import EcosystemViewer from "./components/EcosystemViewer";
import CloudIntro from "./components/CloudIntro";
import "./styles/ecosystem.css";
import "./styles/cloud-intro.css";

function App() {
  const [introComplete, setIntroComplete] = useState(false);

  const handleIntroComplete = useCallback(() => {
    setIntroComplete(true);
  }, []);

  return (
    <>
      <EcosystemViewer introComplete={introComplete} />
      {!introComplete && (
        <CloudIntro onIntroComplete={handleIntroComplete} />
      )}
    </>
  );
}

export default App;
