import { useState, useRef, useCallback } from "react";

const CLASSES = [
  "Atelectasis", "Consolidation", "Infiltration", "Pneumothorax",
  "Edema", "Emphysema", "Fibrosis", "Effusion", "Pneumonia",
  "Pleural_Thickening", "Cardiomegaly", "Nodule", "Mass", "Hernia"
];

const RISK = {
  high: ["Pneumothorax", "Edema", "Pneumonia", "Cardiomegaly", "Mass"],
  medium: ["Atelectasis", "Consolidation", "Effusion", "Emphysema", "Fibrosis"],
  low: ["Infiltration", "Pleural_Thickening", "Nodule", "Hernia"]
};

function getRisk(cls) {
  if (RISK.high.includes(cls)) return "high";
  if (RISK.medium.includes(cls)) return "medium";
  return "low";
}

const riskConfig = {
  high: { color: "#FF4D6D", bg: "rgba(255,77,109,0.08)", label: "CRITICAL" },
  medium: { color: "#FFB703", bg: "rgba(255,183,3,0.08)", label: "MODERATE" },
  low: { color: "#06D6A0", bg: "rgba(6,214,160,0.08)", label: "LOW" }
};

export default function App() {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [threshold, setThreshold] = useState(5);
  const [dragging, setDragging] = useState(false);
  const [step, setStep] = useState("upload");
  const [gradcam, setGradcam] = useState(null);
  const [topFinding, setTopFinding] = useState(null);
  const [activeTab, setActiveTab] = useState("findings");
  const inputRef = useRef();

  const handleFile = useCallback((f) => {
    if (!f || !f.type.startsWith("image/")) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setResults(null);
    setGradcam(null);
    setStep("upload");
  }, []);

  const onDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  };

  const analyzeXray = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const response = await fetch("http://127.0.0.1:8000/predict", {
      method: "POST",
      body: formData,
    });
    if (!response.ok) throw new Error("Prediction failed");
    const data = await response.json();
    setGradcam(data.gradcam);
    setTopFinding(data.top_finding);
    return data.predictions;
  };

  const analyze = async () => {
    if (!file) return;
    setStep("analyzing");
    setLoading(true);
    try {
      const data = await analyzeXray(file);
      setResults(data);
      setStep("results");
    } catch {
      alert("Error connecting to backend. Make sure the server is running.");
      setStep("upload");
    }
    setLoading(false);
  };

  const reset = () => {
    setFile(null); setPreview(null); setResults(null);
    setGradcam(null); setTopFinding(null); setStep("upload");
  };

  const sorted = results
    ? Object.entries(results).sort((a, b) => b[1] - a[1])
    : [];

  const filtered = sorted.filter(([, v]) => v * 100 >= threshold);
  const topFindings = sorted.slice(0, 3);
  const meanConf = results
    ? (Object.values(results).reduce((a, b) => a + b, 0) / CLASSES.length * 100).toFixed(1)
    : 0;

  const downloadReport = () => {
    if (!results) return;
    const lines = [
      "╔══════════════════════════════════════════╗",
      "║     CHEST X-RAY AI DIAGNOSTIC REPORT    ║",
      "╚══════════════════════════════════════════╝",
      "",
      `Date & Time : ${new Date().toLocaleString()}`,
      `File        : ${file?.name || "Unknown"}`,
      `Model       : DenseNet121 (NIH ChestX-ray14)`,
      `Threshold   : ${threshold}%`,
      `Mean Conf.  : ${meanConf}%`,
      "",
      "──────────────────────────────────────────",
      "DISEASE FINDINGS",
      "──────────────────────────────────────────",
      ...sorted.map(([cls, v]) => {
        const risk = getRisk(cls);
        const bar = "█".repeat(Math.round(v * 20)) + "░".repeat(20 - Math.round(v * 20));
        return `${cls.padEnd(20)} ${bar} ${(v * 100).toFixed(2)}%  [${riskConfig[risk].label}]`;
      }),
      "",
      "──────────────────────────────────────────",
      `Top Finding : ${topFinding || "None"}`,
      "",
      "DISCLAIMER",
      "──────────────────────────────────────────",
      "This report is AI-generated for research",
      "purposes only. Not a substitute for",
      "professional medical diagnosis.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `chestai_report_${Date.now()}.txt`;
    a.click();
  };

  return (
    <div style={{ minHeight: "100vh", background: "#060B14", fontFamily: "'Sora', 'Segoe UI', sans-serif", color: "#E2E8F0" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: #060B14; }
        ::-webkit-scrollbar-thumb { background: #1E293B; border-radius: 2px; }

        @keyframes fadeUp { from { opacity:0; transform:translateY(20px); } to { opacity:1; transform:translateY(0); } }
        @keyframes scanLine { 0% { top: -4px; } 100% { top: 100%; } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.3; } }
        @keyframes gridMove { 0% { background-position: 0 0; } 100% { background-position: 40px 40px; } }
        @keyframes borderGlow { 0%,100% { border-color: rgba(56,189,248,0.3); } 50% { border-color: rgba(56,189,248,0.7); } }
        @keyframes barFill { from { width: 0%; } to { width: var(--w); } }

        .fade-up { animation: fadeUp 0.5s ease forwards; }
        .fade-up-1 { animation: fadeUp 0.5s 0.1s ease both; }
        .fade-up-2 { animation: fadeUp 0.5s 0.2s ease both; }
        .fade-up-3 { animation: fadeUp 0.5s 0.3s ease both; }

        .grid-bg {
          background-image: linear-gradient(rgba(56,189,248,0.04) 1px, transparent 1px),
            linear-gradient(90deg, rgba(56,189,248,0.04) 1px, transparent 1px);
          background-size: 40px 40px;
        }

        .glow-border { animation: borderGlow 3s ease infinite; }

        .nav-link {
          font-size: 12px; color: #64748B; letter-spacing: 1px;
          text-transform: uppercase; cursor: pointer; padding: 6px 0;
          border-bottom: 2px solid transparent; transition: all 0.2s;
        }
        .nav-link:hover { color: #38BDF8; border-color: #38BDF8; }

        .upload-zone { transition: all 0.3s; }
        .upload-zone:hover { border-color: #38BDF8 !important; background: rgba(56,189,248,0.04) !important; }
        .upload-zone.dragging { border-color: #38BDF8 !important; background: rgba(56,189,248,0.08) !important; }

        .analyze-btn {
          background: linear-gradient(135deg, #0EA5E9, #6366F1);
          border: none; color: white; cursor: pointer;
          font-family: 'Sora', sans-serif; font-weight: 600;
          letter-spacing: 0.5px; transition: all 0.3s;
          position: relative; overflow: hidden;
        }
        .analyze-btn::before {
          content: ''; position: absolute; inset: 0;
          background: linear-gradient(135deg, #38BDF8, #818CF8);
          opacity: 0; transition: opacity 0.3s;
        }
        .analyze-btn:hover::before { opacity: 1; }
        .analyze-btn span { position: relative; z-index: 1; }

        .tab-btn {
          font-size: 12px; padding: 8px 16px; border-radius: 6px;
          cursor: pointer; transition: all 0.2s; border: none;
          font-family: 'Sora', sans-serif; letter-spacing: 0.5px;
        }
        .tab-btn.active { background: rgba(56,189,248,0.15); color: #38BDF8; }
        .tab-btn.inactive { background: transparent; color: #475569; }
        .tab-btn.inactive:hover { color: #94A3B8; }

        .finding-row { transition: background 0.15s; border-radius: 8px; }
        .finding-row:hover { background: rgba(255,255,255,0.03) !important; }

        .stat-card {
          background: #0D1525;
          border: 1px solid #1E293B;
          border-radius: 12px; padding: 16px 20px;
          transition: border-color 0.2s;
        }
        .stat-card:hover { border-color: #334155; }

        .bar-animated { animation: barFill 0.8s cubic-bezier(0.4,0,0.2,1) forwards; }

        input[type=range] { -webkit-appearance: none; width: 100%; height: 3px; border-radius: 2px; background: #1E293B; outline: none; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: #38BDF8; cursor: pointer; border: 2px solid #060B14; box-shadow: 0 0 8px rgba(56,189,248,0.5); }

        .download-btn {
          background: transparent; border: 1px solid #1E293B;
          color: #64748B; cursor: pointer; transition: all 0.2s;
          font-family: 'Sora', sans-serif;
        }
        .download-btn:hover { border-color: #38BDF8; color: #38BDF8; background: rgba(56,189,248,0.05); }
      `}</style>

      {/* Top Nav */}
      <nav style={{
        position: "sticky", top: 0, zIndex: 100,
        background: "rgba(6,11,20,0.95)", backdropFilter: "blur(20px)",
        borderBottom: "1px solid #0F172A",
        padding: "0 40px", height: 60,
        display: "flex", alignItems: "center", justifyContent: "space-between"
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{
            width: 32, height: 32, borderRadius: 8,
            background: "linear-gradient(135deg, #0EA5E9, #6366F1)",
            display: "flex", alignItems: "center", justifyContent: "center"
          }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2"/>
            </svg>
          </div>
          <div>
            <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: "-0.5px", color: "#F1F5F9" }}>ChestAI</div>
            <div style={{ fontSize: 9, color: "#334155", letterSpacing: "2px" }}>DIAGNOSTIC PLATFORM</div>
          </div>
        </div>

        <div style={{ display: "flex", gap: 32, alignItems: "center" }}>
          {["Dashboard", "History", "Documentation", "Settings"].map(item => (
            <div key={item} className="nav-link">{item}</div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <div style={{
            fontSize: 10, padding: "4px 12px", borderRadius: 20,
            background: "rgba(6,214,160,0.1)", color: "#06D6A0",
            border: "1px solid rgba(6,214,160,0.2)", letterSpacing: "1.5px", fontWeight: 500
          }}>● SYSTEM ONLINE</div>
          {results && (
            <button onClick={reset} style={{
              fontSize: 11, padding: "7px 16px", borderRadius: 8,
              background: "transparent", color: "#64748B",
              border: "1px solid #1E293B", cursor: "pointer",
              fontFamily: "'Sora', sans-serif", letterSpacing: "0.5px"
            }}>+ New Scan</button>
          )}
          <div style={{
            width: 32, height: 32, borderRadius: "50%",
            background: "linear-gradient(135deg, #1E293B, #334155)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 11, fontWeight: 600, color: "#94A3B8", cursor: "pointer"
          }}>DR</div>
        </div>
      </nav>

      {/* Upload Page */}
      {step === "upload" && (
        <div className="grid-bg" style={{ minHeight: "calc(100vh - 60px)", padding: "60px 40px" }}>
          <div style={{ maxWidth: 1000, margin: "0 auto" }}>

            {/* Hero */}
            <div style={{ textAlign: "center", marginBottom: 64 }} className="fade-up">
              <div style={{
                display: "inline-flex", alignItems: "center", gap: 8,
                fontSize: 10, letterSpacing: "3px", color: "#0EA5E9",
                padding: "6px 16px", border: "1px solid rgba(14,165,233,0.3)",
                borderRadius: 20, marginBottom: 24, background: "rgba(14,165,233,0.05)"
              }}>
                <div style={{ width: 5, height: 5, borderRadius: "50%", background: "#0EA5E9", animation: "pulse 2s infinite" }} />
                AI-POWERED RADIOLOGY ASSISTANT
              </div>
              <h1 style={{
                fontSize: 52, fontWeight: 700, letterSpacing: "-2px",
                lineHeight: 1.1, marginBottom: 20,
                background: "linear-gradient(135deg, #F1F5F9 0%, #94A3B8 100%)",
                WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent"
              }}>
                Clinical Chest X-Ray<br />Analysis System
              </h1>
              <p style={{ fontSize: 16, color: "#475569", maxWidth: 500, margin: "0 auto", lineHeight: 1.7 }}>
                Upload a chest radiograph for instant AI-powered detection of 14 pathological conditions using DenseNet121.
              </p>
            </div>

            {/* Stats Row */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(1, 1fr)", gap: 16, marginBottom: 48 }} className="fade-up-1">
              {[
                { label: "Disease Classes", value: "14", icon: "🫁" },
              ].map(({ label, value, icon }) => (
                <div key={label} className="stat-card" style={{ textAlign: "center" }}>
                  <div style={{ fontSize: 24, marginBottom: 8 }}>{icon}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: "#F1F5F9", letterSpacing: "-1px", fontFamily: "JetBrains Mono, monospace" }}>{value}</div>
                  <div style={{ fontSize: 11, color: "#475569", marginTop: 4, letterSpacing: "0.5px" }}>{label}</div>
                </div>
              ))}
            </div>

            {/* Upload Zone */}
            <div className="fade-up-2" style={{ maxWidth: 640, margin: "0 auto" }}>
              <div
                className={`upload-zone glow-border ${dragging ? "dragging" : ""}`}
                onDragOver={e => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={onDrop}
                onClick={() => !preview && inputRef.current.click()}
                style={{
                  border: "1px solid rgba(56,189,248,0.3)",
                  borderRadius: 16, overflow: "hidden",
                  background: "rgba(13,21,37,0.8)",
                  cursor: preview ? "default" : "pointer",
                  padding: preview ? 0 : "64px 40px",
                  textAlign: "center", position: "relative"
                }}>
                {preview ? (
                  <div style={{ position: "relative" }}>
                    <img src={preview} alt="X-ray" style={{
                      width: "100%", maxHeight: 420, objectFit: "contain",
                      display: "block", filter: "brightness(0.9) contrast(1.1)"
                    }} />
                    <div style={{
                      position: "absolute", inset: 0,
                      background: "linear-gradient(to top, rgba(6,11,20,0.6) 0%, transparent 40%)"
                    }} />
                    <div style={{
                      position: "absolute", bottom: 16, left: 16, right: 16,
                      display: "flex", justifyContent: "space-between", alignItems: "center"
                    }}>
                      <div style={{
                        fontSize: 11, color: "#94A3B8",
                        fontFamily: "JetBrains Mono, monospace"
                      }}>{file?.name}</div>
                      <button onClick={e => { e.stopPropagation(); inputRef.current.click(); }} style={{
                        fontSize: 11, padding: "6px 14px", borderRadius: 6,
                        background: "rgba(6,11,20,0.9)", color: "#64748B",
                        border: "1px solid #1E293B", cursor: "pointer",
                        fontFamily: "'Sora', sans-serif", backdropFilter: "blur(8px)"
                      }}>Change Image</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div style={{
                      width: 72, height: 72, borderRadius: 18, margin: "0 auto 20px",
                      background: "rgba(14,165,233,0.08)",
                      border: "1px solid rgba(14,165,233,0.2)",
                      display: "flex", alignItems: "center", justifyContent: "center"
                    }}>
                      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#0EA5E9" strokeWidth="1.5">
                        <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M17 8l-5-5-5 5M12 3v12"/>
                      </svg>
                    </div>
                    <div style={{ fontSize: 16, color: "#CBD5E1", marginBottom: 8, fontWeight: 500 }}>
                      Drop chest X-ray here
                    </div>
                    <div style={{ fontSize: 13, color: "#334155" }}>
                      Supports DICOM, PNG, JPG · Max 50MB
                    </div>
                    <div style={{
                      display: "inline-block", marginTop: 20,
                      fontSize: 11, color: "#0EA5E9", padding: "6px 16px",
                      border: "1px solid rgba(14,165,233,0.3)", borderRadius: 8,
                      background: "rgba(14,165,233,0.05)"
                    }}>Browse Files</div>
                  </>
                )}
              </div>
              <input ref={inputRef} type="file" accept="image/*" style={{ display: "none" }}
                onChange={e => handleFile(e.target.files[0])} />

              {preview && (
                <div style={{ marginTop: 20 }} className="fade-up">
                  <div style={{
                    background: "#0D1525", borderRadius: 12,
                    border: "1px solid #1E293B", padding: "20px 24px", marginBottom: 16
                  }}>
                    <div style={{
                      display: "flex", justifyContent: "space-between",
                      alignItems: "center", marginBottom: 12
                    }}>
                      <div style={{ fontSize: 11, color: "#475569", letterSpacing: "1px" }}>DETECTION SENSITIVITY</div>
                      <div style={{
                        fontSize: 13, color: "#38BDF8",
                        fontFamily: "JetBrains Mono, monospace", fontWeight: 500
                      }}>{threshold}%</div>
                    </div>
                    <input type="range" min={0} max={80} step={5} value={threshold}
                      onChange={e => setThreshold(Number(e.target.value))} />
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: "#1E293B", marginTop: 8 }}>
                      <span>High Sensitivity</span><span>High Specificity</span>
                    </div>
                  </div>

                  <button className="analyze-btn" onClick={analyze} style={{
                    width: "100%", padding: "16px", borderRadius: 12, fontSize: 14,
                  }}>
                    <span>Run Diagnostic Analysis →</span>
                  </button>

                  <div style={{ textAlign: "center", marginTop: 12, fontSize: 11, color: "#1E293B" }}>
                    Powered by DenseNet121 · NIH ChestX-ray14 Dataset
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Analyzing */}
      {step === "analyzing" && (
        <div className="grid-bg" style={{
          minHeight: "calc(100vh - 60px)",
          display: "flex", alignItems: "center", justifyContent: "center"
        }}>
          <div style={{ textAlign: "center" }} className="fade-up">
            <div style={{
              width: 320, height: 320, margin: "0 auto 40px",
              position: "relative", borderRadius: 16, overflow: "hidden",
              border: "1px solid rgba(56,189,248,0.2)"
            }}>
              <img src={preview} alt="" style={{
                width: "100%", height: "100%", objectFit: "cover",
                filter: "brightness(0.6) contrast(1.3) grayscale(0.5)"
              }} />
              <div style={{
                position: "absolute", left: 0, right: 0, height: 4,
                background: "linear-gradient(90deg, transparent, #38BDF8, transparent)",
                animation: "scanLine 2s linear infinite"
              }} />
              <div style={{
                position: "absolute", inset: 0,
                background: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(56,189,248,0.02) 2px, rgba(56,189,248,0.02) 4px)"
              }} />
              <div style={{
                position: "absolute", bottom: 0, left: 0, right: 0,
                padding: "32px 20px 20px",
                background: "linear-gradient(to top, rgba(6,11,20,0.95), transparent)"
              }}>
                <div style={{
                  fontSize: 10, color: "#38BDF8", letterSpacing: "2px",
                  fontFamily: "JetBrains Mono, monospace",
                  animation: "pulse 1.5s infinite"
                }}>● ANALYZING PATHOLOGIES</div>
              </div>
            </div>

            <div style={{ fontSize: 20, fontWeight: 600, color: "#F1F5F9", marginBottom: 8 }}>
              Processing radiograph...
            </div>
            <div style={{ fontSize: 13, color: "#475569" }}>
              Running inference across 14 disease classifications
            </div>

            <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 24 }}>
              {["Atelectasis", "Effusion", "Pneumonia", "Cardiomegaly"].map((cls, i) => (
                <div key={cls} style={{
                  fontSize: 9, padding: "4px 10px", borderRadius: 20,
                  background: "rgba(56,189,248,0.05)", color: "#334155",
                  border: "1px solid #1E293B", letterSpacing: "0.5px",
                  animation: `pulse 1.5s ${i * 0.3}s infinite`
                }}>{cls}</div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Results */}
      {step === "results" && results && (
        <div style={{ padding: "32px 40px", minHeight: "calc(100vh - 60px)" }} className="fade-up">
          <div style={{ maxWidth: 1200, margin: "0 auto" }}>

            {/* Results Header */}
            <div style={{
              display: "flex", justifyContent: "space-between",
              alignItems: "flex-start", marginBottom: 28
            }}>
              <div>
                <div style={{ fontSize: 10, color: "#475569", letterSpacing: "2px", marginBottom: 6 }}>
                  DIAGNOSTIC REPORT · {new Date().toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
                </div>
                <h2 style={{ fontSize: 28, fontWeight: 700, color: "#F1F5F9", letterSpacing: "-1px" }}>
                  Analysis Complete
                </h2>
                <div style={{ fontSize: 13, color: "#475569", marginTop: 4 }}>
                  {file?.name} · DenseNet121 · {CLASSES.length} classes evaluated
                </div>
              </div>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="download-btn" onClick={downloadReport} style={{
                  padding: "10px 20px", borderRadius: 8, fontSize: 12,
                  display: "flex", alignItems: "center", gap: 8
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/>
                  </svg>
                  Export Report
                </button>
                <button onClick={reset} style={{
                  padding: "10px 20px", borderRadius: 8, fontSize: 12,
                  background: "linear-gradient(135deg, #0EA5E9, #6366F1)",
                  border: "none", color: "white", cursor: "pointer",
                  fontFamily: "'Sora', sans-serif", fontWeight: 500
                }}>+ New Scan</button>
              </div>
            </div>

            {/* Top Metric Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 24 }}>
              {[
                { label: "Findings Detected", value: filtered.length, sub: `above ${threshold}% threshold`, color: "#38BDF8" },
                { label: "Critical Findings", value: filtered.filter(([c]) => getRisk(c) === "high").length, sub: "high risk conditions", color: "#FF4D6D" },
                { label: "Top Finding", value: topFinding || "None", sub: `${topFinding ? (results[topFinding] * 100).toFixed(1) + "% confidence" : "—"}`, color: "#FFB703" },
                { label: "Mean Confidence", value: `${meanConf}%`, sub: "across all classes", color: "#06D6A0" },
              ].map(({ label, value, sub, color }) => (
                <div key={label} className="stat-card">
                  <div style={{ fontSize: 10, color: "#475569", letterSpacing: "1px", marginBottom: 10 }}>{label.toUpperCase()}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color, fontFamily: "JetBrains Mono, monospace", letterSpacing: "-0.5px" }}>{value}</div>
                  <div style={{ fontSize: 11, color: "#334155", marginTop: 4 }}>{sub}</div>
                </div>
              ))}
            </div>

            {/* Main Grid */}
            <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 20 }}>

              {/* Left Panel */}
              <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

                {/* Image + GradCAM tabs */}
                <div style={{
                  background: "#0D1525", borderRadius: 14,
                  border: "1px solid #1E293B", overflow: "hidden"
                }}>
                  <div style={{
                    display: "flex", gap: 4, padding: "12px 12px 0",
                    borderBottom: "1px solid #1E293B"
                  }}>
                    {["findings", "heatmap"].map(tab => (
                      <button key={tab} className={`tab-btn ${activeTab === tab ? "active" : "inactive"}`}
                        onClick={() => setActiveTab(tab)}
                        style={{ textTransform: "uppercase", letterSpacing: "1px", fontSize: 10 }}>
                        {tab === "findings" ? "X-Ray" : "Grad-CAM"}
                      </button>
                    ))}
                  </div>
                  <div style={{ position: "relative" }}>
                    {activeTab === "findings" ? (
                      <img src={preview} alt="X-ray" style={{
                        width: "100%", display: "block", maxHeight: 340, objectFit: "contain",
                        filter: "brightness(0.95) contrast(1.1)", background: "#060B14"
                      }} />
                    ) : gradcam ? (
                      <img src={`data:image/jpeg;base64,${gradcam}`} alt="Grad-CAM" style={{
                        width: "100%", display: "block", maxHeight: 340, objectFit: "contain",
                        background: "#060B14"
                      }} />
                    ) : (
                      <div style={{
                        height: 280, display: "flex", alignItems: "center",
                        justifyContent: "center", color: "#334155", fontSize: 12
                      }}>No heatmap available</div>
                    )}
                    <div style={{
                      position: "absolute", top: 10, right: 10,
                      fontSize: 9, padding: "4px 10px", borderRadius: 4,
                      background: "rgba(6,11,20,0.9)", color: "#38BDF8",
                      border: "1px solid rgba(56,189,248,0.2)",
                      fontFamily: "JetBrains Mono, monospace", letterSpacing: "1px"
                    }}>DenseNet121</div>
                  </div>
                </div>

                {/* Top 3 Findings */}
                <div style={{
                  background: "#0D1525", borderRadius: 14,
                  border: "1px solid #1E293B", padding: 20
                }}>
                  <div style={{ fontSize: 10, color: "#475569", letterSpacing: "2px", marginBottom: 16 }}>PRIMARY FINDINGS</div>
                  {topFindings.map(([cls, val], i) => {
                    const risk = getRisk(cls);
                    const cfg = riskConfig[risk];
                    return (
                      <div key={cls} style={{
                        display: "flex", alignItems: "center", gap: 12,
                        padding: "10px 0", borderBottom: i < 2 ? "1px solid #0F172A" : "none"
                      }}>
                        <div style={{
                          width: 28, height: 28, borderRadius: 8, flexShrink: 0,
                          background: cfg.bg, display: "flex", alignItems: "center",
                          justifyContent: "center", fontSize: 11, fontWeight: 700,
                          color: cfg.color, fontFamily: "JetBrains Mono, monospace"
                        }}>{i + 1}</div>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: 13, color: "#CBD5E1", fontWeight: 500 }}>{cls}</div>
                          <div style={{ height: 2, background: "#0F172A", borderRadius: 1, marginTop: 6 }}>
                            <div style={{
                              height: "100%", width: `${val * 100}%`,
                              background: cfg.color, borderRadius: 1,
                              transition: "width 1s ease"
                            }} />
                          </div>
                        </div>
                        <div style={{
                          fontSize: 12, fontFamily: "JetBrains Mono, monospace",
                          color: cfg.color, fontWeight: 500
                        }}>{(val * 100).toFixed(1)}%</div>
                      </div>
                    );
                  })}
                </div>

                {/* Threshold */}
                <div style={{
                  background: "#0D1525", borderRadius: 14,
                  border: "1px solid #1E293B", padding: 20
                }}>
                  <div style={{
                    display: "flex", justifyContent: "space-between",
                    alignItems: "center", marginBottom: 14
                  }}>
                    <div style={{ fontSize: 10, color: "#475569", letterSpacing: "2px" }}>DETECTION THRESHOLD</div>
                    <div style={{
                      fontSize: 14, color: "#38BDF8",
                      fontFamily: "JetBrains Mono, monospace", fontWeight: 600
                    }}>{threshold}%</div>
                  </div>
                  <input type="range" min={0} max={80} step={5} value={threshold}
                    onChange={e => setThreshold(Number(e.target.value))} />
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 9, color: "#1E293B", marginTop: 8, letterSpacing: "1px" }}>
                    <span>SENSITIVE</span><span>SPECIFIC</span>
                  </div>
                </div>
              </div>

              {/* Right Panel — All Results */}
              <div style={{
                background: "#0D1525", borderRadius: 14,
                border: "1px solid #1E293B", padding: 24,
                display: "flex", flexDirection: "column"
              }}>
                <div style={{
                  display: "flex", justifyContent: "space-between",
                  alignItems: "center", marginBottom: 20
                }}>
                  <div>
                    <div style={{ fontSize: 10, color: "#475569", letterSpacing: "2px", marginBottom: 4 }}>FULL DISEASE ANALYSIS</div>
                    <div style={{ fontSize: 13, color: "#334155" }}>
                      {filtered.length} of {CLASSES.length} findings above threshold
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 6 }}>
                    {["high", "medium", "low"].map(r => (
                      <div key={r} style={{
                        fontSize: 9, padding: "4px 10px", borderRadius: 4,
                        background: riskConfig[r].bg, color: riskConfig[r].color,
                        border: `1px solid ${riskConfig[r].color}33`,
                        letterSpacing: "1px", fontWeight: 500
                      }}>{riskConfig[r].label}</div>
                    ))}
                  </div>
                </div>

                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                  {sorted.map(([cls, val]) => {
                    const pct = val * 100;
                    const risk = getRisk(cls);
                    const cfg = riskConfig[risk];
                    const above = pct >= threshold;
                    return (
                      <div key={cls} className="finding-row" style={{
                        padding: "10px 12px",
                        opacity: above ? 1 : 0.3
                      }}>
                        <div style={{
                          display: "flex", justifyContent: "space-between",
                          alignItems: "center", marginBottom: 6
                        }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            {above && <div style={{
                              width: 6, height: 6, borderRadius: "50%",
                              background: cfg.color, flexShrink: 0
                            }} />}
                            <span style={{ fontSize: 13, color: above ? "#CBD5E1" : "#334155", fontWeight: above ? 500 : 400 }}>{cls}</span>
                            {above && (
                              <span style={{
                                fontSize: 8, padding: "2px 7px", borderRadius: 3,
                                background: cfg.bg, color: cfg.color,
                                border: `1px solid ${cfg.color}33`,
                                letterSpacing: "1px", fontWeight: 600
                              }}>{cfg.label}</span>
                            )}
                          </div>
                          <span style={{
                            fontSize: 12, fontFamily: "JetBrains Mono, monospace",
                            color: above ? cfg.color : "#1E293B", fontWeight: 500
                          }}>{pct.toFixed(2)}%</span>
                        </div>
                        <div style={{ height: 2, background: "#0F172A", borderRadius: 1, overflow: "hidden" }}>
                          <div style={{
                            height: "100%", width: `${pct}%`,
                            background: above ? cfg.color : "#1E293B",
                            borderRadius: 1, transition: "width 0.8s ease"
                          }} />
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div style={{
                  marginTop: 20, padding: "14px 16px", borderRadius: 10,
                  background: "rgba(14,165,233,0.04)",
                  border: "1px solid rgba(14,165,233,0.1)",
                  display: "flex", gap: 12, alignItems: "flex-start"
                }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#0EA5E9" strokeWidth="2" style={{ flexShrink: 0, marginTop: 1 }}>
                    <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                  </svg>
                  <div style={{ fontSize: 11, color: "#334155", lineHeight: 1.7 }}>
                    This AI-generated analysis is intended for research and educational purposes only. Results must be interpreted by a qualified radiologist. Do not use for clinical decision-making without professional review.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
