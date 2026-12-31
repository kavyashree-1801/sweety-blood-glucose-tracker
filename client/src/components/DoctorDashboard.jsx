import { useEffect, useState } from "react";
import API from "../services/api";
import "./DoctorDashboard.css";


function DashboardIcon({ name, size = 22, strokeWidth = 1.8 }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
  };

  const paths = {
    heart: <><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    activity: <><path d="M3 12h4l3-8 4 16 3-8h4"/></>,
    chart: <><path d="M3 3v18h18"/><path d="m7 14 4-4 4 3 5-7"/></>,
    calendar: <><rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></>,
    droplet: <><path d="M12 22a7 7 0 0 0 7-7c0-4-7-13-7-13S5 11 5 15a7 7 0 0 0 7 7Z"/></>,
    shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/></>,
    clock: <><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/></>,
    refresh: <><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 17.5 6L20 12M4 12l2.5 6A7 7 0 0 0 18.4 15"/></>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
  };
  return <svg {...common}>{paths[name] || paths.activity}</svg>;
}

function DoctorHeroArtwork() {
  return (
    <div className="doctor-hero-art" aria-hidden="true">
      <svg viewBox="0 0 320 250" className="doctor-hero-illustration">
        <defs>
          <linearGradient id="heroCard" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f9e4f2" />
          </linearGradient>
          <linearGradient id="heroHeart" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#e987b8" />
            <stop offset="100%" stopColor="#bd4f91" />
          </linearGradient>
        </defs>
        <circle cx="164" cy="124" r="105" fill="#e8c9f2" opacity=".34" />
        <circle cx="245" cy="46" r="18" fill="#f3c9e1" opacity=".8" />
        <circle cx="52" cy="190" r="12" fill="#d9c5f4" opacity=".9" />
        <rect x="60" y="40" width="204" height="166" rx="25" fill="url(#heroCard)" stroke="#f0d7e9" strokeWidth="2" />
        <rect x="80" y="60" width="82" height="12" rx="6" fill="#e8d7e9" />
        <rect x="80" y="82" width="128" height="7" rx="3.5" fill="#f1e3ed" />
        <rect x="80" y="98" width="96" height="7" rx="3.5" fill="#f1e3ed" />
        <path d="M82 157 C103 157 105 126 126 126 S149 169 169 147 S191 117 211 132 S229 146 244 112" fill="none" stroke="#c65b98" strokeWidth="4" strokeLinecap="round" />
        <circle cx="126" cy="126" r="5" fill="#fff" stroke="#c65b98" strokeWidth="3" />
        <circle cx="169" cy="147" r="5" fill="#fff" stroke="#c65b98" strokeWidth="3" />
        <circle cx="211" cy="132" r="5" fill="#fff" stroke="#c65b98" strokeWidth="3" />
        <rect x="195" y="150" width="83" height="70" rx="20" fill="#fff" stroke="#f0d7e9" strokeWidth="2" />
        <path d="M236 166c-6-8-19-4-19 6 0 12 19 24 19 24s19-12 19-24c0-10-13-14-19-6Z" fill="url(#heroHeart)" />
        <path d="M208 203h56" stroke="#f0d7e9" strokeWidth="5" strokeLinecap="round" />
        <path d="M224 211h24" stroke="#f0d7e9" strokeWidth="5" strokeLinecap="round" />
      </svg>
      <span className="doctor-hero-art-caption"><DashboardIcon name="shield" size={15}/> Care • Track • Support</span>
    </div>
  );
}

function DoctorDashboard({ onLogout }) {
  const [patients, setPatients] = useState([]);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const [readings, setReadings] = useState([]);
  const [allPatientReadings, setAllPatientReadings] = useState([]);

  const [loadingPatients, setLoadingPatients] = useState(true);
  const [loadingReadings, setLoadingReadings] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);

  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const limit = 20;

  // Fetch assigned patients
  const fetchPatients = async () => {
    try {
      setLoadingPatients(true);
      setError("");

      const response = await API.get("/doctor/patients");
      setPatients(response.data.patients || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load assigned patients."
      );
    } finally {
      setLoadingPatients(false);
    }
  };

  // Fetch readings for the table page
  const fetchPatientReadings = async (patientId, currentPage = 1) => {
    try {
      setLoadingReadings(true);
      setError("");

      const response = await API.get(
        `/doctor/patients/${patientId}/readings`,
        {
          params: {
            page: currentPage,
            limit,
          },
        }
      );

      setReadings(response.data.readings || []);
      setPage(response.data.page || 1);
      setTotalPages(response.data.totalPages || 1);
      setTotalCount(response.data.totalCount || 0);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Failed to load patient readings."
      );
      setReadings([]);
    } finally {
      setLoadingReadings(false);
    }
  };

  // Fetch complete reading history for report calculations
  const fetchAllPatientReadings = async (patientId) => {
    try {
      setLoadingReport(true);

      const firstResponse = await API.get(
        `/doctor/patients/${patientId}/readings`,
        {
          params: {
            page: 1,
            limit: 100,
          },
        }
      );

      const firstData = firstResponse.data;
      const completeReadings = [...(firstData.readings || [])];
      const pages = firstData.totalPages || 1;

      // Fetch remaining pages if needed
      for (let currentPage = 2; currentPage <= pages; currentPage++) {
        const response = await API.get(
          `/doctor/patients/${patientId}/readings`,
          {
            params: {
              page: currentPage,
              limit: 100,
            },
          }
        );

        completeReadings.push(...(response.data.readings || []));
      }

      setAllPatientReadings(completeReadings);
    } catch (err) {
      setAllPatientReadings([]);
      setError(
        err.response?.data?.message ||
          "Failed to load patient report summary."
      );
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  const handlePatientSelect = async (patient) => {
    setSelectedPatient(patient);
    setPage(1);
    setReadings([]);
    setAllPatientReadings([]);

    await Promise.all([
      fetchPatientReadings(patient.id, 1),
      fetchAllPatientReadings(patient.id),
    ]);
  };

  const handlePageChange = (newPage) => {
    if (!selectedPatient) return;
    if (newPage < 1 || newPage > totalPages) return;

    fetchPatientReadings(selectedPatient.id, newPage);
  };

  const getReadingStatus = (value) => {
    const glucose = Number(value);

    if (glucose < 70) return "Low";
    if (glucose > 180) return "High";

    return "In Range";
  };

  // Calculate report summary using complete history
  const numericValues = allPatientReadings
    .map((reading) => Number(reading.value))
    .filter((value) => Number.isFinite(value));

  const reportCount = numericValues.length;

  const average =
    reportCount > 0
      ? (
          numericValues.reduce((sum, value) => sum + value, 0) /
          reportCount
        ).toFixed(1)
      : "—";

  const maximum =
    reportCount > 0 ? Math.max(...numericValues) : "—";

  const minimum =
    reportCount > 0 ? Math.min(...numericValues) : "—";

  const lowCount = numericValues.filter((value) => value < 70).length;
  const highCount = numericValues.filter((value) => value > 180).length;
  const inRangeCount = numericValues.filter(
    (value) => value >= 70 && value <= 180
  ).length;

  // Group readings by date for the chart
  const chartData = Object.values(
    allPatientReadings.reduce((groups, reading) => {
      const date = String(reading.reading_date || "").slice(0, 10);
      const value = Number(reading.value);

      if (!date || !Number.isFinite(value)) return groups;

      if (!groups[date]) {
        groups[date] = {
          date,
          values: [],
        };
      }

      groups[date].values.push(value);
      return groups;
    }, {})
  )
    .map((item) => ({
      date: item.date,
      average:
        item.values.reduce((sum, value) => sum + value, 0) /
        item.values.length,
      minimum: Math.min(...item.values),
      maximum: Math.max(...item.values),
      count: item.values.length,
    }))
    .sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="doctor-dashboard">
      {/* Header */}
      <header className="doctor-header">
        <div className="doctor-brand">
          <div className="doctor-logo"><DashboardIcon name="heart" size={26} /></div>

          <div>
            <h1>Sweety</h1>
            <p>Doctor Dashboard</p>
          </div>
        </div>

        <div className="doctor-header-actions">
          <span className="doctor-role-badge">Doctor</span>

          <button
            className="doctor-logout-button"
            onClick={onLogout}
          >
            Logout
          </button>
        </div>
      </header>

      <main className="doctor-main">
        {/* Welcome section */}
        <section className="doctor-welcome">
          <div>
            <span className="doctor-eyebrow">
              PATIENT CARE OVERVIEW
            </span>

            <h2>Welcome, Doctor 👋</h2>

            <p>
              View your assigned patients and monitor their
              blood glucose reports.
            </p>
          </div>

          <div className="doctor-patient-count">
            <span>Assigned Patients</span>
            <strong>
              {loadingPatients ? "..." : patients.length}
            </strong>
          </div>
          <DoctorHeroArtwork />
        </section>

        {error && (
          <div className="doctor-error">
            {error}
          </div>
        )}

        {/* Assigned patients */}
        <section className="doctor-section">
          <div className="doctor-section-heading">
            <div>
              <h3><span className="doctor-heading-icon"><DashboardIcon name="users" size={19} /></span> My Patients</h3>
              <p>Select a patient to view their reports.</p>
            </div>

            <button
              className="doctor-refresh-button"
              onClick={fetchPatients}
              disabled={loadingPatients}
            >
              {loadingPatients ? "Loading..." : <><DashboardIcon name="refresh" size={16} /> Refresh</>}
            </button>
          </div>

          {loadingPatients ? (
            <div className="doctor-empty-state">
              Loading assigned patients...
            </div>
          ) : patients.length === 0 ? (
            <div className="doctor-empty-state">
              <div className="doctor-empty-icon">♡</div>
              <h4>No assigned patients</h4>
              <p>
                Patients assigned to you will appear here.
              </p>
            </div>
          ) : (
            <div className="doctor-patient-grid">
              {patients.map((patient) => (
                <button
                  key={patient.id}
                  className={`doctor-patient-card ${
                    selectedPatient?.id === patient.id
                      ? "selected"
                      : ""
                  }`}
                  onClick={() => handlePatientSelect(patient)}
                >
                  <div className="doctor-patient-avatar">
                    {patient.name?.charAt(0)?.toUpperCase() || "P"}
                  </div>

                  <div className="doctor-patient-info">
                    <h4>{patient.name}</h4>
                    <p>{patient.email}</p>
                    <span>Patient ID: {patient.id}</span>
                  </div>

                  <div className="doctor-patient-arrow">→</div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Selected patient report */}
        {selectedPatient && (
          <section className="doctor-section doctor-readings-section">
            <div className="doctor-section-heading">
              <div>
                <span className="doctor-eyebrow">
                  PATIENT REPORT
                </span>

                <h3>{selectedPatient.name}</h3>
                <p>{selectedPatient.email}</p>
              </div>

              <div className="doctor-reading-total">
                <span>Total Readings</span>
                <strong>{totalCount}</strong>
              </div>
            </div>

            {/* Summary cards */}
            <div className="doctor-report-summary">
              <div className="doctor-summary-card">
                <span className="doctor-metric-label"><DashboardIcon name="activity" size={17} /> Average Glucose</span>
                <strong>{loadingReport ? "..." : average}</strong>
                <small>mg/dL</small>
              </div>

              <div className="doctor-summary-card">
                <span className="doctor-metric-label"><DashboardIcon name="chart" size={17} /> Maximum Glucose</span>
                <strong>{loadingReport ? "..." : maximum}</strong>
                <small>mg/dL</small>
              </div>

              <div className="doctor-summary-card">
                <span className="doctor-metric-label"><DashboardIcon name="droplet" size={17} /> Minimum Glucose</span>
                <strong>{loadingReport ? "..." : minimum}</strong>
                <small>mg/dL</small>
              </div>

              <div className="doctor-summary-card">
                <span className="doctor-metric-label"><DashboardIcon name="calendar" size={17} /> Readings Analyzed</span>
                <strong>{loadingReport ? "..." : reportCount}</strong>
                <small>records</small>
              </div>
            </div>

            {/* Status counts */}
            <div className="doctor-status-summary">
              <div className="doctor-status-summary-item low">
                <span className="doctor-status-dot"></span>
                <div>
                  <span>Low readings (&lt;70)</span>
                  <strong>{loadingReport ? "..." : lowCount}</strong>
                </div>
              </div>

              <div className="doctor-status-summary-item in-range">
                <span className="doctor-status-dot"></span>
                <div>
                  <span>In-range readings (70–180)</span>
                  <strong>{loadingReport ? "..." : inRangeCount}</strong>
                </div>
              </div>

              <div className="doctor-status-summary-item high">
                <span className="doctor-status-dot"></span>
                <div>
                  <span>High readings (&gt;180)</span>
                  <strong>{loadingReport ? "..." : highCount}</strong>
                </div>
              </div>
            </div>

            {/* Trend chart */}
            <section className="doctor-chart-panel">
              <div className="doctor-chart-heading">
                <div>
                  <span className="doctor-eyebrow">
                    GLUCOSE TREND
                  </span>
                  <h3><span className="doctor-heading-icon"><DashboardIcon name="chart" size={19} /></span> Reading Trend by Date</h3>
                  <p>
                    Daily average glucose values from the patient's
                    recorded history.
                  </p>
                </div>
              </div>

              {loadingReport ? (
                <div className="doctor-empty-state">
                  Loading report chart...
                </div>
              ) : chartData.length === 0 ? (
                <div className="doctor-empty-state">
                  No data available to display the chart.
                </div>
              ) : (
                <GlucoseTrendChart data={chartData} />
              )}

              <p className="doctor-chart-note">
                This chart is for tracking recorded values only and
                does not provide a medical diagnosis.
              </p>
            </section>

            {/* Reading history table */}
            <div className="doctor-table-heading">
              <div>
                <span className="doctor-eyebrow">
                  READING HISTORY
                </span>
                <h3><span className="doctor-heading-icon"><DashboardIcon name="activity" size={19} /></span> Glucose Readings</h3>
              </div>
              <span>{totalCount} records</span>
            </div>

            {loadingReadings ? (
              <div className="doctor-empty-state">
                Loading glucose readings...
              </div>
            ) : readings.length === 0 ? (
              <div className="doctor-empty-state">
                <div className="doctor-empty-icon">📊</div>
                <h4>No readings available</h4>
                <p>
                  This patient has not recorded any glucose readings yet.
                </p>
              </div>
            ) : (
              <>
                <div className="doctor-table-wrapper">
                  <table className="doctor-readings-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Time Slot</th>
                        <th>Glucose Value</th>
                        <th>Status</th>
                      </tr>
                    </thead>

                    <tbody>
                      {readings.map((reading) => {
                        const status = getReadingStatus(reading.value);

                        return (
                          <tr key={reading.id}>
                            <td>{reading.reading_date}</td>
                            <td>{reading.time_slot}</td>

                            <td>
                              <strong>
                                {reading.value} mg/dL
                              </strong>
                            </td>

                            <td>
                              <span
                                className={`doctor-status ${status
                                  .toLowerCase()
                                  .replace(" ", "-")}`}
                              >
                                {status}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination */}
                <div className="doctor-pagination">
                  <span>
                    Page {page} of {totalPages}
                  </span>

                  <div className="doctor-pagination-buttons">
                    <button
                      onClick={() => handlePageChange(page - 1)}
                      disabled={page <= 1 || loadingReadings}
                    >
                      ← Previous
                    </button>

                    <button
                      onClick={() => handlePageChange(page + 1)}
                      disabled={
                        page >= totalPages || loadingReadings
                      }
                    >
                      Next →
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

// SVG trend chart - no external chart library required
function GlucoseTrendChart({ data }) {
  const width = 760;
  const height = 300;

  const paddingLeft = 55;
  const paddingRight = 25;
  const paddingTop = 25;
  const paddingBottom = 55;

  const plotWidth = width - paddingLeft - paddingRight;
  const plotHeight = height - paddingTop - paddingBottom;

  const values = data.map((item) => item.average);

  const minValue = Math.min(0, ...values);
  const maxValue = Math.max(200, ...values);
  const valueRange = maxValue - minValue || 1;

  const xPosition = (index) => {
    if (data.length === 1) return paddingLeft + plotWidth / 2;

    return paddingLeft + (index / (data.length - 1)) * plotWidth;
  };

  const yPosition = (value) => {
    return (
      paddingTop +
      ((maxValue - value) / valueRange) * plotHeight
    );
  };

  const points = data.map((item, index) => ({
    x: xPosition(index),
    y: yPosition(item.average),
    ...item,
  }));

  const linePath = points
    .map((point, index) => {
      return `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`;
    })
    .join(" ");

  const yTicks = [0, 50, 100, 150, 200].filter(
    (value) => value >= minValue && value <= maxValue
  );

  return (
    <div className="doctor-chart-wrapper">
      <svg
        className="doctor-trend-chart"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Patient glucose trend chart"
      >
        {/* Horizontal grid lines */}
        {yTicks.map((tick) => (
          <g key={tick}>
            <line
              x1={paddingLeft}
              y1={yPosition(tick)}
              x2={width - paddingRight}
              y2={yPosition(tick)}
              className="doctor-chart-grid-line"
            />

            <text
              x={paddingLeft - 10}
              y={yPosition(tick) + 4}
              textAnchor="end"
              className="doctor-chart-axis-label"
            >
              {tick}
            </text>
          </g>
        ))}

        {/* Axis lines */}
        <line
          x1={paddingLeft}
          y1={paddingTop}
          x2={paddingLeft}
          y2={height - paddingBottom}
          className="doctor-chart-axis"
        />

        <line
          x1={paddingLeft}
          y1={height - paddingBottom}
          x2={width - paddingRight}
          y2={height - paddingBottom}
          className="doctor-chart-axis"
        />

        {/* Trend line */}
        {points.length > 1 && (
          <path
            d={linePath}
            className="doctor-chart-line"
          />
        )}

        {/* Data points and date labels */}
        {points.map((point, index) => (
          <g key={point.date}>
            <circle
              cx={point.x}
              cy={point.y}
              r="5"
              className="doctor-chart-point"
            >
              <title>
                {point.date}: {point.average.toFixed(1)} mg/dL
                (min {point.minimum}, max {point.maximum})
              </title>
            </circle>

            {(data.length <= 12 ||
              index === 0 ||
              index === data.length - 1 ||
              index % Math.ceil(data.length / 8) === 0) && (
              <text
                x={point.x}
                y={height - paddingBottom + 22}
                textAnchor="middle"
                className="doctor-chart-date-label"
              >
                {point.date.slice(5)}
              </text>
            )}
          </g>
        ))}

        {/* Axis title */}
        <text
          x="15"
          y={height / 2}
          transform={`rotate(-90 15 ${height / 2})`}
          textAnchor="middle"
          className="doctor-chart-axis-title"
        >
          Glucose (mg/dL)
        </text>
      </svg>

      <div className="doctor-chart-legend">
        <span className="doctor-chart-legend-line"></span>
        Daily average glucose
      </div>
    </div>
  );
}

export default DoctorDashboard;
