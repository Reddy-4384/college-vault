import { useEffect, useState, useCallback } from "react";

const API = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
const SEMESTERS = ["2-2", "3-1", "3-2", "4-1", "4-2"];
const CATEGORIES = ["All", "Notes", "Slides", "Lab", "PYQ", "Syllabus", "Other"];

export default function App() {
  const [semester, setSemester] = useState("2-2");
  const [subjects, setSubjects] = useState([]);
  const [selectedSubject, setSelectedSubject] = useState("");
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [starredOnly, setStarredOnly] = useState(false);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [previewDoc, setPreviewDoc] = useState(null);
  const [showAddPdf, setShowAddPdf] = useState(false);
  const [showAddSubject, setShowAddSubject] = useState(false);

  // Forms
  const [pdfForm, setPdfForm] = useState({
    subject_id: "",
    title: "",
    category: "Notes",
    unit: "",
    pdf_url: "",
  });
  const [subjectForm, setSubjectForm] = useState({
    semester: "2-2",
    course_code: "",
    name: "",
  });

  const fetchSubjects = useCallback(async () => {
    const res = await fetch(`${API}/subjects?semester=${semester}`);
    const data = await res.json();
    setSubjects(Array.isArray(data) ? data : []);
    if (Array.isArray(data) && data.length > 0) {
      setPdfForm((prev) => ({ ...prev, subject_id: prev.subject_id || String(data[0].id) }));
    }
  }, [semester]);

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (semester) params.set("semester", semester);
      if (selectedSubject) params.set("subject_id", selectedSubject);
      if (category !== "All") params.set("category", category);
      if (search.trim()) params.set("search", search.trim());
      if (starredOnly) params.set("starred", "true");

      const res = await fetch(`${API}/materials?${params.toString()}`);
      const data = await res.json();
      setMaterials(Array.isArray(data) ? data : []);
    } finally {
      setLoading(false);
    }
  }, [semester, selectedSubject, category, search, starredOnly]);

  useEffect(() => {
    setSelectedSubject("");
    setPdfForm((prev) => ({ ...prev, subject_id: "" }));
    setSubjectForm((prev) => ({ ...prev, semester }));
    fetchSubjects();
  }, [semester, fetchSubjects]);

  useEffect(() => {
    const timer = setTimeout(fetchMaterials, 150);
    return () => clearTimeout(timer);
  }, [fetchMaterials]);

  async function handleAddPdf(e) {
    e.preventDefault();
    const res = await fetch(`${API}/materials`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...pdfForm,
        subject_id: Number(pdfForm.subject_id),
      }),
    });
    if (res.ok) {
      setShowAddPdf(false);
      setPdfForm({
        subject_id: subjects[0]?.id ? String(subjects[0].id) : "",
        title: "",
        category: "Notes",
        unit: "",
        pdf_url: "",
      });
      fetchMaterials();
    } else {
      const err = await res.json();
      alert(err.error || "Could not add PDF");
    }
  }

  async function handleAddSubject(e) {
    e.preventDefault();
    const res = await fetch(`${API}/subjects`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(subjectForm),
    });
    if (res.ok) {
      setShowAddSubject(false);
      setSubjectForm({ semester, course_code: "", name: "" });
      fetchSubjects();
    } else {
      const err = await res.json();
      alert(err.error || "Could not add subject");
    }
  }

  async function toggleStar(id) {
    await fetch(`${API}/materials/${id}/star`, { method: "PATCH" });
    fetchMaterials();
  }

  async function markRevised(id) {
    await fetch(`${API}/materials/${id}/revise`, { method: "PATCH" });
    fetchMaterials();
  }

  async function handleDelete(id) {
    if (!confirm("Delete this PDF entry from College Vault?")) return;
    await fetch(`${API}/materials/${id}`, { method: "DELETE" });
    fetchMaterials();
  }

  return (
    <div className="app">
      {/* Header */}
      <header className="topbar">
        <div>
          <h1>College Vault</h1>
          <p className="subtitle">All notes, slides, labs & PYQs through 4-2</p>
        </div>
        <div className="topbar-actions">
          <button className="btn btn-secondary" onClick={() => setShowAddSubject(true)}>
            + Subject
          </button>
          <button
            className="btn btn-primary"
            onClick={() => {
              if (!pdfForm.subject_id && subjects[0]) {
                setPdfForm((p) => ({ ...p, subject_id: String(subjects[0].id) }));
              }
              setShowAddPdf(true);
            }}
          >
            + Add PDF
          </button>
        </div>
      </header>

      {/* Semester Tabs */}
      <nav className="sem-tabs">
        {SEMESTERS.map((sem) => (
          <button
            key={sem}
            className={`tab ${semester === sem ? "active" : ""}`}
            onClick={() => setSemester(sem)}
          >
            Sem {sem}
          </button>
        ))}
      </nav>

      <div className="layout">
        {/* Sidebar: Subjects */}
        <aside className="sidebar">
          <div className="sidebar-title">Subjects ({semester})</div>
          <button
            className={`subject-btn ${selectedSubject === "" ? "active" : ""}`}
            onClick={() => setSelectedSubject("")}
          >
            All Subjects
          </button>
          {subjects.length === 0 ? (
            <p className="muted small">No subjects yet for {semester}. Click "+ Subject" to add one.</p>
          ) : (
            subjects.map((sub) => (
              <button
                key={sub.id}
                className={`subject-btn ${selectedSubject === String(sub.id) ? "active" : ""}`}
                onClick={() => setSelectedSubject(String(sub.id))}
              >
                <span>{sub.name}</span>
                {sub.course_code && <small>{sub.course_code}</small>}
              </button>
            ))
          )}
        </aside>

        {/* Main Content */}
        <main className="main">
          {/* Search & Filters */}
          <div className="toolbar">
            <input
              type="text"
              className="search-input"
              placeholder="Search title, unit, subject, or course code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              className={`btn chip ${starredOnly ? "active-star" : ""}`}
              onClick={() => setStarredOnly(!starredOnly)}
            >
              {starredOnly ? "★ Starred" : "☆ Starred"}
            </button>
          </div>

          <div className="category-chips">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                className={`chip ${category === cat ? "active" : ""}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* PDF Cards */}
          {loading ? (
            <p className="muted">Loading materials...</p>
          ) : materials.length === 0 ? (
            <div className="empty">
              <p>No PDFs found here yet.</p>
              <p className="muted small">Upload a PDF to Google Drive, copy its share link, and click "+ Add PDF".</p>
            </div>
          ) : (
            <div className="grid">
              {materials.map((doc) => (
                <div key={doc.id} className="card">
                  <div className="card-top">
                    <span className="badge">{doc.category}</span>
                    {doc.unit && <span className="unit-tag">{doc.unit}</span>}
                    <button
                      className={`star-btn ${doc.is_starred ? "starred" : ""}`}
                      onClick={() => toggleStar(doc.id)}
                      title="Star for exam"
                    >
                      {doc.is_starred ? "★" : "☆"}
                    </button>
                  </div>

                  <h3>{doc.title}</h3>
                  <p className="muted small">
                    {doc.subject_name}
                    {doc.course_code ? ` · ${doc.course_code}` : ""}
                  </p>

                  <div className="card-footer">
                    <div className="card-actions">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => setPreviewDoc(doc)}
                      >
                        Preview
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => markRevised(doc.id)}
                      >
                        Revised ({doc.revised_count})
                      </button>
                    </div>
                    <button
                      className="delete-btn"
                      onClick={() => handleDelete(doc.id)}
                      title="Delete"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Built-in PDF Preview Modal */}
      {previewDoc && (
        <div className="modal-backdrop" onClick={() => setPreviewDoc(null)}>
          <div className="modal modal-wide" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{previewDoc.title}</h2>
                <p className="muted small">
                  {previewDoc.subject_name} {previewDoc.unit ? `· ${previewDoc.unit}` : ""}
                </p>
              </div>
              <div className="modal-header-actions">
                <a
                  href={previewDoc.pdf_url}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Open Tab ↗
                </a>
                <button className="btn btn-secondary btn-sm" onClick={() => setPreviewDoc(null)}>
                  Close
                </button>
              </div>
            </div>
            <iframe
              src={previewDoc.pdf_url}
              title={previewDoc.title}
              className="pdf-frame"
              allow="autoplay"
            />
          </div>
        </div>
      )}

      {/* Add PDF Modal */}
      {showAddPdf && (
        <div className="modal-backdrop" onClick={() => setShowAddPdf(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add PDF Material</h2>
            <form onSubmit={handleAddPdf} className="form">
              <label>
                Subject
                <select
                  required
                  value={pdfForm.subject_id}
                  onChange={(e) => setPdfForm({ ...pdfForm, subject_id: e.target.value })}
                >
                  <option value="">Select subject</option>
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.semester})
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Title
                <input
                  required
                  type="text"
                  placeholder="e.g., Unit 3 - Normalization Notes"
                  value={pdfForm.title}
                  onChange={(e) => setPdfForm({ ...pdfForm, title: e.target.value })}
                />
              </label>

              <div className="row">
                <label>
                  Category
                  <select
                    value={pdfForm.category}
                    onChange={(e) => setPdfForm({ ...pdfForm, category: e.target.value })}
                  >
                    {CATEGORIES.filter((c) => c !== "All").map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Unit / CO (optional)
                  <input
                    type="text"
                    placeholder="e.g., CO1 / Unit 2"
                    value={pdfForm.unit}
                    onChange={(e) => setPdfForm({ ...pdfForm, unit: e.target.value })}
                  />
                </label>
              </div>

              <label>
                Google Drive Share Link
                <input
                  required
                  type="url"
                  placeholder="https://drive.google.com/file/d/.../view?usp=sharing"
                  value={pdfForm.pdf_url}
                  onChange={(e) => setPdfForm({ ...pdfForm, pdf_url: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddPdf(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save PDF
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Subject Modal */}
      {showAddSubject && (
        <div className="modal-backdrop" onClick={() => setShowAddSubject(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h2>Add Subject</h2>
            <form onSubmit={handleAddSubject} className="form">
              <label>
                Semester
                <select
                  value={subjectForm.semester}
                  onChange={(e) => setSubjectForm({ ...subjectForm, semester: e.target.value })}
                >
                  {SEMESTERS.map((sem) => (
                    <option key={sem} value={sem}>
                      {sem}
                    </option>
                  ))}
                </select>
              </label>

              <label>
                Subject Name
                <input
                  required
                  type="text"
                  placeholder="e.g., Operating Systems"
                  value={subjectForm.name}
                  onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })}
                />
              </label>

              <label>
                Course Code (optional)
                <input
                  type="text"
                  placeholder="e.g., 25CS2201"
                  value={subjectForm.course_code}
                  onChange={(e) => setSubjectForm({ ...subjectForm, course_code: e.target.value })}
                />
              </label>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowAddSubject(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Subject
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}