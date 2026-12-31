import { useEffect, useState } from "react";
import API from "../services/api";
import "./Dashboard.css";

const TIME_SLOTS = [
  "Morning",
  "After breakfast",
  "After lunch",
  "After dinner",
];

const today = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getTokenConfig = () => ({
  headers: {
    Authorization: `Bearer ${localStorage.getItem("token")}`,
  },
});

const formatDate = (date) => {
  if (!date) return "—";
  return new Date(`${String(date).slice(0, 10)}T00:00:00`).toLocaleDateString(
    "en-IN",
    {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }
  );
};

function Dashboard({ onLogout }) {
  const [activePage, setActivePage] = useState("Dashboard");
  const [date, setDate] = useState(today());
  const [timeSlot, setTimeSlot] = useState("Morning");
  const [value, setValue] = useState("");
  const [readings, setReadings] = useState([]);
  const [readingPage, setReadingPage] = useState(1);
  const [readingLimit] = useState(20);
  const [totalReadingPages, setTotalReadingPages] = useState(1);
  const [totalReadingCount, setTotalReadingCount] = useState(0);
  const [report, setReport] = useState(null);
  const [monthlyChartReadings, setMonthlyChartReadings] = useState([]);
  const [chartMonth, setChartMonth] = useState("current");
  const [reportType, setReportType] = useState("daily");
  const [reportDate, setReportDate] = useState(today());
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [editSlot, setEditSlot] = useState("");
  const [editDate, setEditDate] = useState("");

  const showMessage = (text, type = "success") => {
    setMessage(text);
    setMessageType(type);
  };

  // Fetch a page of the patient's reading history from the backend.
  const loadReadings = async (requestedPage = readingPage) => {
    try {
      const safePage = Math.max(1, Number(requestedPage) || 1);
      const response = await API.get(
        `/readings?page=${safePage}&limit=${readingLimit}`,
        getTokenConfig()
      );

      const data = response.data;
      const list = Array.isArray(data)
        ? data
        : data.readings || data.data || [];

      setReadings(list);
      setReadingPage(Number(data.page) || safePage);
      setTotalReadingCount(
        Number(data.totalCount ?? data.count ?? list.length) || 0
      );
      setTotalReadingPages(Math.max(1, Number(data.totalPages) || 1));
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Unable to load readings.",
        "error"
      );
    }
  };

  useEffect(() => {
    loadReadings(1);
    // Initial history load only; page changes are handled by pagination buttons.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddReading = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      await API.post(
        "/readings",
        {
          reading_date: date,
          time_slot: timeSlot,
          value: Number(value),
        },
        getTokenConfig()
      );

      showMessage("Reading added successfully!");
      setValue("");
      await loadReadings(1);
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Failed to add reading.",
        "error"
      );
    } finally {
      setLoading(false);
    }
  };

  const startEdit = (reading) => {
    setEditingId(reading.id);
    setEditValue(String(reading.value));
    setEditSlot(reading.time_slot);
    setEditDate(String(reading.reading_date).slice(0, 10));
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
    setEditSlot("");
    setEditDate("");
  };

  const handleUpdate = async (id) => {
    try {
      await API.put(
        `/readings/${id}`,
        {
          reading_date: editDate,
          time_slot: editSlot,
          value: Number(editValue),
        },
        getTokenConfig()
      );

      showMessage("Reading updated successfully!");
      setEditingId(null);
      await loadReadings();
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Failed to update reading.",
        "error"
      );
    }
  };

  const handleDelete = async (id) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this reading?"
    );

    if (!confirmed) return;

    try {
      await API.delete(`/readings/${id}`, getTokenConfig());
      showMessage("Reading deleted successfully!");
      await loadReadings();
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Failed to delete reading.",
        "error"
      );
    }
  };

  const loadReport = async () => {
    try {
      setLoading(true);

      let endpoint = "";

      if (reportType === "daily") {
        endpoint = `/reports/daily?date=${reportDate}`;
      } else if (reportType === "month-to-date") {
        endpoint = `/reports/month-to-date?date=${reportDate}`;
      } else {
        endpoint = "/reports/previous-month";
      }

      const response = await API.get(endpoint, getTokenConfig());
      setReport(response.data);
    } catch (error) {
      showMessage(
        error.response?.data?.message || "Unable to load report.",
        "error"
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activePage === "Reports") {
      loadReport();
    }
  }, [activePage, reportType, reportDate]);

  useEffect(() => {
    const loadMonthlyChart = async () => {
      try {
        const endpoint = chartMonth === "current"
          ? `/reports/month-to-date?date=${today()}`
          : "/reports/previous-month";
        const response = await API.get(endpoint, getTokenConfig());
        const data = response.data;
        const list = Array.isArray(data) ? data : data.readings || data.data?.readings || data.data || [];
        setMonthlyChartReadings(Array.isArray(list) ? list : []);
      } catch (error) {
        setMonthlyChartReadings([]);
      }
    };
    if (activePage === "Dashboard") loadMonthlyChart();
  }, [activePage, chartMonth]);

  // Normalize the date safely so date-only strings and ISO timestamps
  // compare consistently with today's local date.
  const todaysReadings = readings.filter((reading) => {
    if (!reading.reading_date) return false;

    const dateText = String(reading.reading_date).slice(0, 10);
    // PostgreSQL date values usually arrive as YYYY-MM-DD. Compare this
    // directly to today's local YYYY-MM-DD to avoid timezone shifts.
    return dateText === today();
  });

  const todayValues = todaysReadings.map((reading) => Number(reading.value));

  const todayAverage =
    todayValues.length > 0
      ? (
          todayValues.reduce((sum, number) => sum + number, 0) /
          todayValues.length
        ).toFixed(1)
      : "—";

  const todayHighest =
    todayValues.length > 0 ? Math.max(...todayValues) : "—";

  const todayLowest =
    todayValues.length > 0 ? Math.min(...todayValues) : "—";

  const reportReadings = report?.readings || [];
  const reportSummary = report?.summary || {};

  const logout = () => {
    localStorage.removeItem("token");
    if (onLogout) onLogout();
  };

  return (
    <div className="sweety-layout">
      <aside className="sweety-sidebar">
        <div className="brand">
          <div className="brand-icon">♡</div>
          <div>
            <h2>Sweety</h2>
            <span>Glucose Tracker</span>
          </div>
        </div>

        <div className="sidebar-label">MENU</div>

        <nav className="sidebar-nav">
          <button
            className={activePage === "Dashboard" ? "active" : ""}
            onClick={() => setActivePage("Dashboard")}
          >
            <span>▦</span> Dashboard
          </button>

          <button
            className={activePage === "Readings" ? "active" : ""}
            onClick={() => setActivePage("Readings")}
          >
            <span>♡</span> My Readings
          </button>

          <button
            className={activePage === "Reports" ? "active" : ""}
            onClick={() => setActivePage("Reports")}
          >
            <span>▤</span> Reports
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-illustration">🌷</div>
          <p>Small steps, healthier days.</p>
          <button className="logout-button" onClick={logout}>
            ↪ Logout
          </button>
        </div>
      </aside>

      <main className="sweety-main">
        <header className="topbar">
          <div>
            <p className="topbar-caption">YOUR HEALTH SPACE</p>
            <h1>
              {activePage === "Dashboard"
                ? "Good day! 🌸"
                : activePage === "Readings"
                ? "My Readings"
                : "Health Reports"}
            </h1>
            <p className="topbar-subtitle">
              {activePage === "Dashboard"
                ? "Let's take care of you, one reading at a time."
                : activePage === "Readings"
                ? "Review and manage your glucose readings."
                : "Explore your glucose reading summaries."}
            </p>
          </div>

          <div className="today-pill">
            <span>📅</span> {formatDate(today())}
          </div>
        </header>

        {message && (
          <div className={`notice ${messageType}`}>
            {message}
            <button onClick={() => setMessage("")}>×</button>
          </div>
        )}

        {activePage === "Dashboard" && (
          <>
            <section className="welcome-banner">
              <div className="welcome-content">
                <span className="banner-tag">YOUR DAILY WELLNESS</span>
                <h2>Your health journey<br />starts with a little care.</h2>
                <p>
                  Keep track of your readings and stay mindful of your daily
                  wellness.
                </p>
                <button
                  className="banner-button"
                  onClick={() =>
                    document
                      .getElementById("add-reading")
                      ?.scrollIntoView({ behavior: "smooth" })
                  }
                >
                  + Add a reading
                </button>
              </div>

              <div className="welcome-art" aria-hidden="true">
                <div className="art-circle"></div>
                <div className="art-heart">♡</div>
                <div className="art-flower">🌼</div>
                <div className="art-leaf">🌿</div>
              </div>
            </section>

            <section className="stats-grid">
              <div className="stat-card stat-purple">
                <div className="stat-icon">♡</div>
                <p>Today's Readings</p>
                <h3>{todaysReadings.length}</h3>
                <span>Recorded today</span>
              </div>

              <div className="stat-card stat-pink">
                <div className="stat-icon">⌁</div>
                <p>Today's Average</p>
                <h3>{todayAverage}</h3>
                <span>mg/dl</span>
              </div>

              <div className="stat-card stat-peach">
                <div className="stat-icon">↑</div>
                <p>Today's Highest</p>
                <h3>{todayHighest}</h3>
                <span>mg/dl</span>
              </div>

              <div className="stat-card stat-blue">
                <div className="stat-icon">↓</div>
                <p>Today's Lowest</p>
                <h3>{todayLowest}</h3>
                <span>mg/dl</span>
              </div>
            </section>

            <section className="panel monthly-chart-panel">
              <div className="panel-heading monthly-chart-heading">
                <div>
                  <span className="panel-eyebrow">MONTHLY TREND</span>
                  <h2>Glucose Line Chart</h2>
                  <p className="monthly-chart-subtitle">Daily average glucose values (mg/dl)</p>
                </div>
                <div className="form-field chart-month-picker">
                  <label htmlFor="chart-month">Month</label>
                  <select id="chart-month" value={chartMonth} onChange={(e) => setChartMonth(e.target.value)}>
                    <option value="current">Current month</option>
                    <option value="previous">Previous month</option>
                  </select>
                </div>
              </div>
              <MonthlyGlucoseChart readings={monthlyChartReadings} />
            </section>

            <section className="content-grid">
              <div className="panel add-panel" id="add-reading">
                <div className="panel-heading">
                  <div>
                    <span className="panel-eyebrow">TRACK YOUR DAY</span>
                    <h2>Add Glucose Reading</h2>
                  </div>
                  <div className="panel-icon">✚</div>
                </div>

                <form onSubmit={handleAddReading} className="reading-form">
                  <div className="form-field">
                    <label htmlFor="reading-date">Reading Date</label>
                    <input
                      id="reading-date"
                      type="date"
                      value={date}
                      max={today()}
                      onChange={(e) => setDate(e.target.value)}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="reading-slot">Time Slot</label>
                    <select
                      id="reading-slot"
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      required
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-field">
                    <label htmlFor="reading-value">Glucose Value (mg/dl)</label>
                    <input
                      id="reading-value"
                      type="number"
                      min="40"
                      max="600"
                      step="1"
                      placeholder="Enter value (40–600)"
                      value={value}
                      onChange={(e) => setValue(e.target.value)}
                      required
                    />
                  </div>

                  <button className="primary-button" type="submit" disabled={loading}>
                    {loading ? "Saving..." : "+ Save Reading"}
                  </button>
                </form>
              </div>

              <div className="panel overview-panel">
                <div className="panel-heading">
                  <div>
                    <span className="panel-eyebrow">QUICK OVERVIEW</span>
                    <h2>Today's Progress</h2>
                  </div>
                  <div className="panel-icon">✿</div>
                </div>

                <div className="progress-illustration">
                  <div className="progress-heart">♡</div>
                  <div className="progress-sparkle">✦</div>
                  <div className="progress-flower">🌸</div>
                </div>

                <p className="progress-title">
                  {todaysReadings.length === 0
                    ? "Your day is a fresh start!"
                    : `${todaysReadings.length} reading${
                        todaysReadings.length > 1 ? "s" : ""
                      } recorded today`}
                </p>

                <p className="progress-text">
                  {todaysReadings.length === 4
                    ? "You've recorded all four daily time slots."
                    : "Remember to record readings in the required time slots."}
                </p>

                <div className="slot-progress">
                  {TIME_SLOTS.map((slot) => {
                    const recorded = todaysReadings.some(
                      (reading) => reading.time_slot === slot
                    );

                    return (
                      <div
                        key={slot}
                        className={`slot-item ${recorded ? "recorded" : ""}`}
                      >
                        <span>{recorded ? "✓" : "○"}</span>
                        <small>{slot}</small>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>

            <ReadingsTable
              readings={todaysReadings}
              formatDate={formatDate}
              editingId={editingId}
              editValue={editValue}
              editSlot={editSlot}
              editDate={editDate}
              setEditValue={setEditValue}
              setEditSlot={setEditSlot}
              setEditDate={setEditDate}
              startEdit={startEdit}
              cancelEdit={cancelEdit}
              handleUpdate={handleUpdate}
              handleDelete={handleDelete}
            />
          </>
        )}

        {activePage === "Readings" && (
          <>
            <ReadingsTable
              readings={readings}
              formatDate={formatDate}
              editingId={editingId}
              editValue={editValue}
              editSlot={editSlot}
              editDate={editDate}
              setEditValue={setEditValue}
              setEditSlot={setEditSlot}
              setEditDate={setEditDate}
              startEdit={startEdit}
              cancelEdit={cancelEdit}
              handleUpdate={handleUpdate}
              handleDelete={handleDelete}
            />

            <div className="pagination-controls" aria-label="Reading history pagination">
              <button
                type="button"
                className="pagination-button"
                onClick={() => loadReadings(readingPage - 1)}
                disabled={readingPage <= 1 || loading}
              >
                ← Previous
              </button>

              <span className="pagination-info">
                Page <strong>{readingPage}</strong> of <strong>{totalReadingPages}</strong>
                <span className="pagination-total"> · {totalReadingCount} total readings</span>
              </span>

              <button
                type="button"
                className="pagination-button"
                onClick={() => loadReadings(readingPage + 1)}
                disabled={readingPage >= totalReadingPages || loading}
              >
                Next →
              </button>
            </div>
          </>
        )}

        {activePage === "Reports" && (
          <section className="panel reports-panel">
            <div className="panel-heading">
              <div>
                <span className="panel-eyebrow">YOUR HEALTH SUMMARY</span>
                <h2>Glucose Reports</h2>
              </div>
              <div className="panel-icon">▤</div>
            </div>

            <div className="report-controls">
              <div className="form-field">
                <label>Report Type</label>
                <select
                  value={reportType}
                  onChange={(e) => setReportType(e.target.value)}
                >
                  <option value="daily">Daily Report</option>
                  <option value="month-to-date">Month-to-Date</option>
                  <option value="previous-month">Previous Month</option>
                </select>
              </div>

              {reportType !== "previous-month" && (
                <div className="form-field">
                  <label>Select Date</label>
                  <input
                    type="date"
                    max={today()}
                    value={reportDate}
                    onChange={(e) => setReportDate(e.target.value)}
                  />
                </div>
              )}

              <button className="primary-button" onClick={loadReport}>
                Refresh Report
              </button>
            </div>

            <div className="report-stats">
              <ReportStat label="Maximum" value={reportSummary.maximum} />
              <ReportStat label="Minimum" value={reportSummary.minimum} />
              <ReportStat label="Average" value={reportSummary.average} />
              <ReportStat label="Readings Count" value={reportSummary.count ?? 0} />
            </div>

            <ReadingsTable
              readings={reportReadings}
              formatDate={formatDate}
              editingId={editingId}
              editValue={editValue}
              editSlot={editSlot}
              editDate={editDate}
              setEditValue={setEditValue}
              setEditSlot={setEditSlot}
              setEditDate={setEditDate}
              startEdit={startEdit}
              cancelEdit={cancelEdit}
              handleUpdate={handleUpdate}
              handleDelete={handleDelete}
              showDate
            />

            {reportReadings.length === 0 && (
              <div className="empty-report">
                <div>🌷</div>
                <h3>No readings found</h3>
                <p>There are no glucose readings for this report period.</p>
              </div>
            )}
          </section>
        )}

        <footer className="sweety-footer">
          Made with ♡ for your wellness · Sweety Blood Glucose Tracker
        </footer>
      </main>
    </div>
  );
}

function MonthlyGlucoseChart({ readings }) {
  const byDate = {};
  readings.forEach((reading) => {
    const date = String(reading.reading_date || reading.date || "").slice(0, 10);
    const value = Number(reading.value ?? reading.glucose_value);
    if (!date || !Number.isFinite(value)) return;
    if (!byDate[date]) byDate[date] = [];
    byDate[date].push(value);
  });
  const pointsData = Object.keys(byDate).sort().map((date) => ({
    date, value: byDate[date].reduce((sum, v) => sum + v, 0) / byDate[date].length,
  }));
  if (!pointsData.length) return <div className="chart-empty">No readings available for this month yet.</div>;
  const width = 700, height = 280, left = 52, right = 20, top = 20, bottom = 42;
  const values = pointsData.map((p) => p.value);
  const min = Math.min(...values) - 10;
  const max = Math.max(...values) + 10;
  const range = Math.max(max - min, 1);
  const x = (i) => left + (pointsData.length === 1 ? (width-left-right)/2 : i * (width-left-right)/(pointsData.length-1));
  const y = (v) => top + (max-v) * (height-top-bottom)/range;
  const line = pointsData.map((p,i) => `${i===0 ? "M" : "L"}${x(i)},${y(p.value)}`).join(" ");
  return (
    <div className="monthly-chart-scroll">
      <svg className="monthly-glucose-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Monthly glucose daily average line chart">
        {[0,1,2,3,4].map((tick) => { const v=min+range*tick/4; return <g key={tick}><line className="chart-grid-line" x1={left} x2={width-right} y1={y(v)} y2={y(v)} /><text className="chart-axis-label" x={left-8} y={y(v)+4} textAnchor="end">{Math.round(v)}</text></g>; })}
        <path className="glucose-chart-line" d={line} />
        {pointsData.map((p,i) => <g key={p.date}><circle className="glucose-chart-point" cx={x(i)} cy={y(p.value)} r="4" /><text className="chart-axis-label" x={x(i)} y={height-bottom+18} textAnchor="middle">{Number(p.date.slice(8,10))}</text><title>{p.date}: {p.value.toFixed(1)} mg/dl</title></g>)}
      </svg>
      <p className="chart-footnote">X-axis: day of month · Y-axis: average glucose (mg/dl)</p>
    </div>
  );
}

function ReportStat({ label, value }) {
  return (
    <div className="report-stat-card">
      <span>{label}</span>
      <strong>{value ?? "—"}</strong>
      {label !== "Readings Count" && <small>mg/dl</small>}
    </div>
  );
}

function ReadingsTable({
  readings,
  formatDate,
  editingId,
  editValue,
  editSlot,
  editDate,
  setEditValue,
  setEditSlot,
  setEditDate,
  startEdit,
  cancelEdit,
  handleUpdate,
  handleDelete,
  showDate = false,
}) {
  return (
    <section className="panel table-panel">
      <div className="panel-heading">
        <div>
          <span className="panel-eyebrow">READING HISTORY</span>
          <h2>{showDate ? "Report Readings" : "Glucose Readings"}</h2>
        </div>
        <div className="table-count">{readings.length} records</div>
      </div>

      <div className="table-wrapper">
        <table className="readings-table">
          <thead>
            <tr>
              {showDate && <th>Date</th>}
              <th>Time Slot</th>
              <th>Glucose Value</th>
              <th>Unit</th>
              <th>Actions</th>
            </tr>
          </thead>

          <tbody>
            {readings.length === 0 ? (
              <tr>
                <td colSpan={showDate ? 5 : 4} className="empty-cell">
                  <div className="empty-icon">♡</div>
                  No readings recorded yet.
                </td>
              </tr>
            ) : (
              readings.map((reading) => (
                <tr key={reading.id}>
                  {showDate && (
                    <td>
                      {editingId === reading.id ? (
                        <input
                          type="date"
                          value={editDate}
                          max={today()}
                          onChange={(e) => setEditDate(e.target.value)}
                        />
                      ) : (
                        formatDate(reading.reading_date)
                      )}
                    </td>
                  )}

                  <td>
                    {editingId === reading.id ? (
                      <select
                        value={editSlot}
                        onChange={(e) => setEditSlot(e.target.value)}
                      >
                        {TIME_SLOTS.map((slot) => (
                          <option key={slot}>{slot}</option>
                        ))}
                      </select>
                    ) : (
                      <span className="slot-badge">{reading.time_slot}</span>
                    )}
                  </td>

                  <td>
                    {editingId === reading.id ? (
                      <input
                        type="number"
                        min="40"
                        max="600"
                        step="1"
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                      />
                    ) : (
                      <strong className="reading-number">{reading.value}</strong>
                    )}
                  </td>

                  <td>mg/dl</td>

                  <td>
                    <div className="action-buttons">
                      {editingId === reading.id ? (
                        <>
                          <button
                            className="action-save"
                            onClick={() => handleUpdate(reading.id)}
                          >
                            Save
                          </button>
                          <button
                            className="action-cancel"
                            onClick={cancelEdit}
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            className="action-edit"
                            onClick={() => startEdit(reading)}
                            title="Edit reading"
                          >
                            ✎
                          </button>
                          <button
                            className="action-delete"
                            onClick={() => handleDelete(reading.id)}
                            title="Delete reading"
                          >
                            ×
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default Dashboard;
