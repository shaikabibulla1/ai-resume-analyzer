import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Login from "./Login";
import "./App.css";

const listVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));
  const [file, setFile] = useState(null);
  const [jobDesc, setJobDesc] = useState("");
  const [result, setResult] = useState(null);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (token) {
      loadHistory();
    }
  }, [token]);

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  const loadHistory = async () => {
    setLoadingHistory(true);
    setError(null);

    try {
      const res = await fetch("http://localhost:5000/history", {
        headers: { Authorization: token },
      });

      if (res.status === 401) {
        logout();
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to load history");
      }

      const data = await res.json();
      setHistory(data);
    } catch (err) {
      console.error(err);
      setError("Could not load history");
    } finally {
      setLoadingHistory(false);
    }
  };

  const analyzeResume = async () => {
    if (!file || !jobDesc.trim()) {
      setError("Upload a resume and enter the job description before analysis.");
      return;
    }

    setError(null);
    setAnalyzing(true);
    setUploadProgress(0);

    const formData = new FormData();
    formData.append("resume", file);
    formData.append("jobDesc", jobDesc);

    try {
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", "http://localhost:5000/analyze");
        xhr.setRequestHeader("Authorization", token);

        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            setUploadProgress(Math.round((e.loaded / e.total) * 100));
          }
        };

        xhr.onload = () => {
          setAnalyzing(false);
          setUploadProgress(0);

          if (xhr.status === 200) {
            try {
              const data = JSON.parse(xhr.responseText);
              setResult(data);
              loadHistory();
              resolve();
            } catch (parseError) {
              reject(parseError);
            }
          } else if (xhr.status === 401) {
            logout();
            reject(new Error("Unauthorized"));
          } else {
            reject(new Error("Analysis failed. Please try again."));
          }
        };

        xhr.onerror = () => {
          setAnalyzing(false);
          setUploadProgress(0);
          reject(new Error("Network error. Check your connection."));
        };

        xhr.send(formData);
      });
    } catch (err) {
      console.error(err);
      setError(err.message || "Analysis failed");
    } finally {
      setAnalyzing(false);
      setUploadProgress(0);
    }
  };

  if (!token) {
    return <Login setToken={setToken} />;
  }

  return (
    <div className="app-shell">
      <motion.header
        className="app-header"
        initial={{ opacity: 0, y: -18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <p className="eyebrow">Resume intelligence, faster.</p>
          <h1>AI Resume Analyzer</h1>
          <p className="intro-text">
            Upload your resume and paste the job description for an instant AI-powered match score,
            missing skills, and improvement suggestions.
          </p>
        </div>

        <button className="ghost-button" onClick={logout}>
          Logout
        </button>
      </motion.header>

      <div className="control-grid">
        <motion.section
          className="analysis-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.05 }}
        >
          <h2 className="card-title">Analyze your resume</h2>
          <p className="card-text">
            Upload a resume file and paste the target job description to get tailored feedback.
          </p>

          <div className="input-group">
            <label htmlFor="resume-upload" className="file-label">
              <span>{file ? file.name : "Choose a PDF, DOC, or DOCX file"}</span>
              <span className="file-hint">Browse</span>
            </label>
            <input
              id="resume-upload"
              type="file"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>

          <div className="input-group">
            <textarea
              placeholder="Paste Job Description..."
              value={jobDesc}
              onChange={(e) => setJobDesc(e.target.value)}
            />
          </div>

          <button className="primary-button" onClick={analyzeResume} disabled={analyzing}>
            {analyzing ? `Analyzing ${uploadProgress}%` : "Analyze Resume"}
          </button>

          <AnimatePresence>
            {analyzing && (
              <motion.div
                className="progress-bar-wrapper"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 10, opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
              >
                <motion.div
                  className="progress-bar"
                  initial={{ width: 0 }}
                  animate={{ width: `${uploadProgress}%` }}
                  transition={{ ease: "easeOut", duration: 0.25 }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        <motion.section
          className="summary-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
        >
          <h2 className="card-title">Why this is effective</h2>
          <ul className="feature-list">
            <li>Instant skill match scoring for data-driven improvements.</li>
            <li>Clear missing skill highlights that recruiters look for.</li>
            <li>AI-crafted suggestions to optimize your resume quickly.</li>
          </ul>
        </motion.section>
      </div>

      <AnimatePresence>
        {error && (
          <motion.div
            className="alert"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="result-grid">
        <motion.section
          className="analysis-result-card"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.12 }}
        >
          <div className="result-header">
            <h2>Analysis output</h2>
            <span className="mini-badge">Live feedback</span>
          </div>

          {result ? (
            <>
              <motion.div
                className="score-card"
                initial={{ scale: 0.96, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35 }}
              >
                <span>Resume score</span>
                <strong>{result.score ?? 0}%</strong>
              </motion.div>

              <div className="grid-columns">
                <div>
                  <h3>Matched skills</h3>
                  {result.matchedSkills?.length ? (
                    <motion.ul
                      className="chip-list"
                      variants={listVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      {result.matchedSkills.map((skill, index) => (
                        <motion.li key={index} variants={itemVariants} className="chip matched">
                          {skill}
                        </motion.li>
                      ))}
                    </motion.ul>
                  ) : (
                    <p className="empty-state">No matched skills were detected.</p>
                  )}
                </div>

                <div>
                  <h3>Missing skills</h3>
                  {result.missingSkills?.length ? (
                    <motion.ul
                      className="chip-list"
                      variants={listVariants}
                      initial="hidden"
                      animate="visible"
                    >
                      {result.missingSkills.map((skill, index) => (
                        <motion.li key={index} variants={itemVariants} className="chip missing">
                          {skill}
                        </motion.li>
                      ))}
                    </motion.ul>
                  ) : (
                    <p className="empty-state">No missing skills were detected.</p>
                  )}
                </div>
              </div>

              <div className="suggestions-card">
                <h3>AI suggestions</h3>
                {result.suggestions?.length ? (
                  <ul className="suggestions-list">
                    {result.suggestions.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="empty-state">No suggestions available yet.</p>
                )}
              </div>
            </>
          ) : (
            <div className="empty-state">
              Upload a resume and paste the job description to see analysis results here.
            </div>
          )}
        </motion.section>

        <motion.section
          className="history-card"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14 }}
        >
          <h2 className="card-title">Analysis history</h2>

          {loadingHistory ? (
            <p>Loading history...</p>
          ) : history.length === 0 ? (
            <p>No history found yet.</p>
          ) : (
            <div className="history-list">
              {history.map((item, index) => (
                <motion.article
                  className="history-item"
                  key={index}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: index * 0.05 }}
                >
                  <div>
                    <strong>{item.score}%</strong>
                    <p>{item.jobTitle || "Job analysis"}</p>
                  </div>
                  <time>{item.date ? new Date(item.date).toLocaleString() : "Unknown"}</time>
                </motion.article>
              ))}
            </div>
          )}
        </motion.section>
      </div>
    </div>
  );
}

export default App;