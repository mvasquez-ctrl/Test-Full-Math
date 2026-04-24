import { useState, useMemo } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, Legend } from "recharts";

// ── Synthetic Data ──────────────────────────────────────────────────────
const SCHOOLS = [
  { code: "HTH", name: "High Tech High", region: "Point Loma", band: "9-12" },
  { code: "HTMA", name: "HTH Media Arts", region: "Point Loma", band: "9-12" },
  { code: "HTHI", name: "HTH International", region: "Point Loma", band: "9-12" },
  { code: "HTHNC", name: "HTH North County", region: "North County", band: "9-12" },
  { code: "HTHCV", name: "HTH Chula Vista", region: "Chula Vista", band: "9-12" },
  { code: "HTM", name: "HT Middle", region: "Point Loma", band: "6-8" },
  { code: "HTMMA", name: "HT Middle Media Arts", region: "Point Loma", band: "6-8" },
  { code: "HTMNC", name: "HT Middle North County", region: "North County", band: "6-8" },
  { code: "HTMCV", name: "HT Middle Chula Vista", region: "Chula Vista", band: "6-8" },
  { code: "HTE", name: "HT Elementary", region: "Point Loma", band: "K-5" },
  { code: "HTEX", name: "HT Elem Explorer", region: "Point Loma", band: "K-5" },
  { code: "HTENC", name: "HT Elem North County", region: "North County", band: "K-5" },
  { code: "HTECV", name: "HT Elem Chula Vista", region: "Chula Vista", band: "K-5" },
];

const GRADES_BY_BAND = { "K-5": [3,4,5], "6-8": [6,7,8], "9-12": [9,10,11,12] };

// Domain 1: CAASPP
const CAASPP = [
  { school: "HTH", grade: 11, year: 2025, exceeded: 12, met: 22, nearlyMet: 35, notMet: 31 },
  { school: "HTH", grade: 11, year: 2024, exceeded: 11, met: 21, nearlyMet: 36, notMet: 32 },
  { school: "HTMA", grade: 11, year: 2025, exceeded: 10, met: 20, nearlyMet: 38, notMet: 32 },
  { school: "HTHI", grade: 11, year: 2025, exceeded: 14, met: 25, nearlyMet: 33, notMet: 28 },
  { school: "HTHNC", grade: 11, year: 2025, exceeded: 11, met: 19, nearlyMet: 36, notMet: 34 },
  { school: "HTHCV", grade: 11, year: 2025, exceeded: 9, met: 18, nearlyMet: 37, notMet: 36 },
  { school: "HTM", grade: 8, year: 2025, exceeded: 15, met: 24, nearlyMet: 30, notMet: 31 },
  { school: "HTM", grade: 7, year: 2025, exceeded: 13, met: 22, nearlyMet: 32, notMet: 33 },
  { school: "HTM", grade: 6, year: 2025, exceeded: 11, met: 20, nearlyMet: 34, notMet: 35 },
  { school: "HTMMA", grade: 8, year: 2025, exceeded: 14, met: 23, nearlyMet: 31, notMet: 32 },
  { school: "HTMNC", grade: 8, year: 2025, exceeded: 13, met: 21, nearlyMet: 32, notMet: 34 },
  { school: "HTMCV", grade: 7, year: 2025, exceeded: 10, met: 19, nearlyMet: 35, notMet: 36 },
  { school: "HTE", grade: 5, year: 2025, exceeded: 16, met: 26, nearlyMet: 28, notMet: 30 },
  { school: "HTE", grade: 4, year: 2025, exceeded: 14, met: 24, nearlyMet: 30, notMet: 32 },
  { school: "HTE", grade: 3, year: 2025, exceeded: 13, met: 22, nearlyMet: 32, notMet: 33 },
  { school: "HTEX", grade: 5, year: 2025, exceeded: 15, met: 25, nearlyMet: 29, notMet: 31 },
  { school: "HTENC", grade: 4, year: 2025, exceeded: 12, met: 21, nearlyMet: 32, notMet: 35 },
  { school: "HTECV", grade: 3, year: 2025, exceeded: 10, met: 19, nearlyMet: 34, notMet: 37 },
];

// Domain 2 & 4: YouthTruth / Math Identity
const SURVEY_ITEMS = {
  identity: [
    "I can ask questions when I don't understand",
    "I keep trying when the work gets hard",
    "We work on interesting problems",
    "I can be good at math if I work hard",
    "It is important for everyone to learn math",
  ],
  engagement: [
    "My math teacher believes I can learn",
    "I feel like I belong in my math class",
    "Math class is where I feel respected",
  ],
};

const genSurvey = (school, band) => {
  const seed = school.charCodeAt(2) + school.length;
  return Object.entries(SURVEY_ITEMS).flatMap(([domain, items]) =>
    items.map((item, i) => ({
      school, domain, item,
      score: +(3.4 + ((seed * (i+1) * 7) % 80) / 100).toFixed(2),
      percentile: 55 + ((seed * (i+1) * 13) % 45),
      networkAvg: +(3.4 + ((i * 11 + 5) % 65) / 100).toFixed(2),
    }))
  );
};

const SURVEY_DATA = SCHOOLS.flatMap(s => genSurvey(s.code, s.band));

// Domain 3: Off-Track
const OFF_TRACK = SCHOOLS.flatMap(s => {
  const grades = GRADES_BY_BAND[s.band];
  return grades.flatMap(g =>
    ["Q1", "Q2"].map((q, qi) => {
      const base = 15 + ((s.code.charCodeAt(2) * g) % 18);
      const pct = +(base - qi * (2 + (g % 3))).toFixed(1);
      return {
        school: s.code, grade: g, period: q,
        nEnrolled: 75 + (g * 3) + ((s.code.length * 7) % 30),
        pctOffTrack: Math.max(5, pct),
        metricType: s.band === "9-12" ? "D/F Marks" : "Level 1-2",
      };
    })
  );
});

// Domain 5: MAP Growth
const MAP_DATA = SCHOOLS.filter(s => s.band !== "K-5" || true).flatMap(s => {
  const grades = GRADES_BY_BAND[s.band];
  return grades.flatMap(g =>
    ["Fall", "Winter"].map(period => {
      const seed = s.code.charCodeAt(2) + g;
      const gp = 45 + (seed * 3) % 25;
      const ap = 40 + (seed * 5) % 30;
      return {
        school: s.code, grade: g, period,
        nTested: 65 + (g * 4) + ((s.code.length * 5) % 30),
        growthPercentile: gp,
        achievementPercentile: ap,
        achQ: [5 + (seed % 8), 15 + (seed % 10), 25 + (seed % 8), 25 + (seed * 2) % 10, 20 + (seed * 3) % 12],
        growthQ: [4 + (seed % 7), 18 + (seed % 12), 28 + (seed % 8), 30 + (seed * 2) % 8, 8 + (seed * 3) % 10],
      };
    })
  );
});

// Domain 2 supplement: Math Practices
const PRACTICES = ["Perseverance", "Reasoning", "Modeling", "Communication"];
const PRACTICE_DATA = SCHOOLS.flatMap(s => {
  const grades = GRADES_BY_BAND[s.band];
  return grades.slice(0, 2).flatMap(g =>
    ["Fall", "Winter"].flatMap(period =>
      PRACTICES.map((p, i) => {
        const seed = s.code.charCodeAt(2) + g + i;
        return {
          school: s.code, grade: g, period, practice: p,
          meanScore: +(2.3 + (seed % 12) / 10).toFixed(1),
          pctProficient: 42 + (seed * 3) % 35,
        };
      })
    )
  );
});

// ── Color Palette ───────────────────────────────────────────────────────
const C = {
  navy: "#1a3d5c",
  blue: "#2b6c9e",
  gold: "#d4952a",
  goldLight: "#f5d48b",
  amber: "#e8a838",
  teal: "#2a8c82",
  bg: "#f7f5f0",
  card: "#ffffff",
  border: "#e4dfd6",
  text: "#2c2825",
  textMid: "#6b6560",
  textLight: "#9b958e",
  exceeded: "#1a7a4c",
  met: "#6db86b",
  nearly: "#f0c94a",
  notMet: "#d45b3c",
  q1: "#c94a3a", q2: "#e89545", q3: "#f0c94a", q4: "#7bc87a", q5: "#2a8c4a",
};

const TABS = [
  { id: "proficiency", label: "Math Milestones", icon: "📊" },
  { id: "engagement", label: "Practice & Engagement", icon: "🔥" },
  { id: "offtrack", label: "Off-Track Alerts", icon: "⚠️" },
  { id: "identity", label: "Math Identity", icon: "🧠" },
  { id: "growth", label: "Growth (MAP)", icon: "📈" },
];

// ── Shared Components ───────────────────────────────────────────────────
const PercentileGauge = ({ score, percentile, networkAvg, label, maxScore = 5 }) => {
  const pct = (percentile / 100) * 100;
  const netPct = networkAvg ? ((networkAvg - 2.5) / (maxScore - 2.5)) * 100 : null;
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ fontSize: 13, fontWeight: 600, color: C.text, marginBottom: 6, fontFamily: "inherit" }}>{label}</div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <div style={{ flex: 1, position: "relative", height: 28, background: `linear-gradient(90deg, ${C.border} 0%, ${C.goldLight} 50%, ${C.gold} 100%)`, borderRadius: 4, overflow: "hidden" }}>
          <div style={{ position: "absolute", left: `${pct}%`, top: 0, bottom: 0, width: 3, background: C.navy, transform: "translateX(-50%)", zIndex: 2 }} />
          {netPct !== null && (
            <div style={{ position: "absolute", left: `${(((networkAvg - 2.5) / (maxScore - 2.5)) * 100)}%`, top: 2, bottom: 2, width: 2, background: C.textLight, transform: "translateX(-50%)", opacity: 0.6 }} />
          )}
        </div>
        <div style={{ minWidth: 70, textAlign: "right" }}>
          <span style={{ fontSize: 20, fontWeight: 700, color: C.navy }}>{score}</span>
          <div style={{ fontSize: 11, color: C.textMid }}>{percentile}th pctl</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, color: C.textLight, marginTop: 2 }}>
        <span>0th</span><span>25th</span><span>50th</span><span>75th</span><span>100th</span>
      </div>
    </div>
  );
};

const QuintileBar = ({ q, label, percentile }) => {
  const colors = [C.q1, C.q2, C.q3, C.q4, C.q5];
  const labels = ["Low", "Lo-Avg", "Avg", "Hi-Avg", "High"];
  const total = q.reduce((a, b) => a + b, 0);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 4 }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: C.text }}>{label}</span>
        <span style={{ fontSize: 13, fontWeight: 700, color: C.navy }}>{percentile}th pctl</span>
      </div>
      <div style={{ display: "flex", height: 24, borderRadius: 3, overflow: "hidden" }}>
        {q.map((v, i) => {
          const w = (v / total) * 100;
          return (
            <div key={i} title={`${labels[i]}: ${v}%`} style={{
              width: `${w}%`, background: colors[i], display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 10, fontWeight: 600, color: "#fff", textShadow: "0 1px 2px rgba(0,0,0,.3)",
              minWidth: w > 6 ? 0 : undefined,
            }}>
              {w > 8 ? `${v}%` : ""}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", marginTop: 2 }}>
        {labels.map((l, i) => (
          <div key={i} style={{ flex: q[i], fontSize: 9, color: C.textLight, textAlign: "center" }}>{l}</div>
        ))}
      </div>
    </div>
  );
};

const Card = ({ title, children, subtitle }) => (
  <div style={{ background: C.card, borderRadius: 10, padding: "22px 26px", border: `1px solid ${C.border}`, marginBottom: 18 }}>
    {title && <div style={{ fontSize: 15, fontWeight: 700, color: C.navy, marginBottom: subtitle ? 2 : 14 }}>{title}</div>}
    {subtitle && <div style={{ fontSize: 12, color: C.textMid, marginBottom: 14 }}>{subtitle}</div>}
    {children}
  </div>
);

const MetricBadge = ({ value, label, color, trend }) => (
  <div style={{ textAlign: "center", padding: "14px 18px", background: `${color}11`, borderRadius: 8, border: `1px solid ${color}33`, minWidth: 100 }}>
    <div style={{ fontSize: 28, fontWeight: 800, color, fontFamily: "'DM Mono', monospace" }}>{value}</div>
    <div style={{ fontSize: 11, color: C.textMid, marginTop: 2 }}>{label}</div>
    {trend !== undefined && (
      <div style={{ fontSize: 11, fontWeight: 600, color: trend < 0 ? C.exceeded : C.notMet, marginTop: 4 }}>
        {trend < 0 ? "▼" : "▲"} {Math.abs(trend)}pp
      </div>
    )}
  </div>
);

// ── Domain Views ────────────────────────────────────────────────────────
const ProficiencyView = ({ school, band }) => {
  const data = CAASPP.filter(d => d.school === school && d.year === 2025);
  if (!data.length) return <div style={{ color: C.textLight, padding: 20 }}>No CAASPP data available for this school.</div>;
  const chartData = data.map(d => ({
    grade: `Grade ${d.grade}`,
    "Exceeded": d.exceeded,
    "Met": d.met,
    "Nearly Met": d.nearlyMet,
    "Not Met": d.notMet,
  }));
  const totals = data.map(d => ({ grade: d.grade, metOrExceeded: d.exceeded + d.met }));
  return (
    <>
      <Card title="CAASPP Proficiency by Grade — 2024-25" subtitle="% of students at each performance level">
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 20 }}>
          {totals.map(t => (
            <MetricBadge key={t.grade} value={`${t.metOrExceeded}%`} label={`Gr ${t.grade} Met+`} color={t.metOrExceeded >= 35 ? C.exceeded : t.metOrExceeded >= 25 ? C.gold : C.notMet} />
          ))}
        </div>
        <ResponsiveContainer width="100%" height={Math.max(180, data.length * 55)}>
          <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 20 }} barSize={22}>
            <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
            <YAxis type="category" dataKey="grade" tick={{ fontSize: 12, fontWeight: 600 }} width={70} />
            <Tooltip formatter={(v) => `${v}%`} />
            <Bar dataKey="Exceeded" stackId="a" fill={C.exceeded} radius={[0,0,0,0]} />
            <Bar dataKey="Met" stackId="a" fill={C.met} />
            <Bar dataKey="Nearly Met" stackId="a" fill={C.nearly} />
            <Bar dataKey="Not Met" stackId="a" fill={C.notMet} radius={[0,4,4,0]} />
            <Legend wrapperStyle={{ fontSize: 11 }} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
      {band === "9-12" && (
        <Card title="Course Passage Rate (C- or better)" subtitle="Internal data — complements CAASPP for full 9-12 picture">
          <div style={{ padding: 20, background: `${C.gold}11`, borderRadius: 8, border: `1px dashed ${C.gold}55`, color: C.textMid, fontSize: 13, textAlign: "center" }}>
            ⏳ Awaiting PowerSchool course passage export — schema ready
          </div>
        </Card>
      )}
    </>
  );
};

const EngagementView = ({ school }) => {
  const data = PRACTICE_DATA.filter(d => d.school === school);
  const surveyData = SURVEY_DATA.filter(d => d.school === school && d.domain === "engagement");
  const practices = [...new Set(data.map(d => d.practice))];
  const periods = [...new Set(data.map(d => d.period))];
  const chartData = practices.map(p => {
    const row = { practice: p };
    periods.forEach(period => {
      const match = data.find(d => d.practice === p && d.period === period);
      if (match) row[period] = match.pctProficient;
    });
    return row;
  });

  return (
    <>
      <Card title="Math Practice Engagement" subtitle="YouthTruth survey items — student engagement in math">
        {surveyData.length ? surveyData.map((d, i) => (
          <PercentileGauge key={i} label={d.item} score={d.score} percentile={d.percentile} networkAvg={d.networkAvg} />
        )) : (
          <div style={{ color: C.textLight, fontSize: 13 }}>No engagement survey data for this school.</div>
        )}
      </Card>
      <Card title="HTH Math Practices Assessment" subtitle="% proficient by practice area — Fall vs Winter">
        {chartData.length ? (
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chartData} margin={{ left: 10, right: 20 }} barGap={4}>
              <XAxis dataKey="practice" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} tickFormatter={v => `${v}%`} />
              <Tooltip formatter={v => `${v}%`} />
              <Bar dataKey="Fall" fill={C.blue} radius={[3,3,0,0]} barSize={28} />
              <Bar dataKey="Winter" fill={C.teal} radius={[3,3,0,0]} barSize={28} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div style={{ color: C.textLight, fontSize: 13 }}>No practices data for this school.</div>
        )}
      </Card>
    </>
  );
};

const OffTrackView = ({ school, band }) => {
  const data = OFF_TRACK.filter(d => d.school === school);
  const grades = [...new Set(data.map(d => d.grade))].sort((a, b) => a - b);
  const periods = [...new Set(data.map(d => d.period))];
  const colorForPct = pct => pct > 25 ? C.notMet : pct > 18 ? C.gold : pct > 10 ? C.nearly : C.exceeded;
  const latest = data.filter(d => d.period === periods[periods.length - 1]);
  const totalOff = latest.reduce((s, d) => s + Math.round(d.nEnrolled * d.pctOffTrack / 100), 0);
  const totalN = latest.reduce((s, d) => s + d.nEnrolled, 0);

  return (
    <Card title={`Off-Track Warning System — ${band === "9-12" ? "D/F Marks" : "Level 1-2 (Standards-Based)"}`}
          subtitle="% of students off-track by grade and grading period">
      <div style={{ display: "flex", gap: 16, marginBottom: 20, flexWrap: "wrap" }}>
        <MetricBadge value={`${totalOff}`} label="Students off-track" color={C.notMet} />
        <MetricBadge value={`${totalN > 0 ? Math.round(totalOff / totalN * 100) : 0}%`} label="Overall rate" color={C.gold} />
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ borderBottom: `2px solid ${C.navy}` }}>
              <th style={{ textAlign: "left", padding: "8px 12px", color: C.navy, fontWeight: 700 }}>Grade</th>
              {periods.map(p => (
                <th key={p} style={{ textAlign: "center", padding: "8px 12px", color: C.navy, fontWeight: 700 }}>{p}</th>
              ))}
              <th style={{ textAlign: "center", padding: "8px 12px", color: C.navy, fontWeight: 700 }}>Trend</th>
            </tr>
          </thead>
          <tbody>
            {grades.map(g => {
              const rows = periods.map(p => data.find(d => d.grade === g && d.period === p));
              const trend = rows.length === 2 && rows[0] && rows[1] ? +(rows[1].pctOffTrack - rows[0].pctOffTrack).toFixed(1) : null;
              return (
                <tr key={g} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "10px 12px", fontWeight: 600 }}>Grade {g}</td>
                  {rows.map((r, i) => (
                    <td key={i} style={{ textAlign: "center", padding: "10px 12px" }}>
                      {r ? (
                        <span style={{
                          display: "inline-block", padding: "4px 14px", borderRadius: 6,
                          background: `${colorForPct(r.pctOffTrack)}18`,
                          color: colorForPct(r.pctOffTrack), fontWeight: 700,
                        }}>
                          {r.pctOffTrack}%
                        </span>
                      ) : "—"}
                    </td>
                  ))}
                  <td style={{ textAlign: "center", padding: "10px 12px" }}>
                    {trend !== null ? (
                      <span style={{ fontWeight: 700, color: trend < 0 ? C.exceeded : C.notMet }}>
                        {trend < 0 ? "▼" : trend > 0 ? "▲" : "—"} {trend !== 0 ? `${Math.abs(trend)}pp` : ""}
                      </span>
                    ) : "—"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

const IdentityView = ({ school }) => {
  const data = SURVEY_DATA.filter(d => d.school === school && d.domain === "identity");
  return (
    <Card title="Mathematical Identity & Agency" subtitle="YouthTruth + Student Math Survey — how students see themselves as mathematicians">
      {data.length ? (
        <>
          <div style={{ fontSize: 12, color: C.textMid, marginBottom: 16, display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ display: "inline-block", width: 12, height: 3, background: C.navy }} /> Your school
            <span style={{ display: "inline-block", width: 12, height: 3, background: C.textLight, opacity: 0.6 }} /> HTH network avg
          </div>
          {data.map((d, i) => (
            <PercentileGauge key={i} label={d.item} score={d.score} percentile={d.percentile} networkAvg={d.networkAvg} />
          ))}
        </>
      ) : (
        <div style={{ color: C.textLight, fontSize: 13 }}>No identity survey data for this school.</div>
      )}
      <div style={{ marginTop: 18, padding: 16, background: `${C.teal}11`, borderRadius: 8, border: `1px dashed ${C.teal}44` }}>
        <div style={{ fontSize: 12, fontWeight: 600, color: C.teal, marginBottom: 4 }}>Student Math Survey (supplemental)</div>
        <div style={{ fontSize: 12, color: C.textMid }}>
          School-administered survey capturing perceptions of math class experience, belonging, and agency. Data integrated when available.
        </div>
      </div>
    </Card>
  );
};

const GrowthView = ({ school }) => {
  const data = MAP_DATA.filter(d => d.school === school);
  const grades = [...new Set(data.map(d => d.grade))].sort((a, b) => a - b);
  if (!data.length) return <div style={{ color: C.textLight, padding: 20 }}>No MAP data for this school.</div>;

  return (
    <>
      {grades.map(g => {
        const gradeData = data.filter(d => d.grade === g);
        return (
          <Card key={g} title={`Grade ${g}`} subtitle="MAP Growth — Conditional Growth Index">
            <div style={{ fontSize: 13, fontWeight: 600, color: C.navy, marginBottom: 8 }}>Growth — Median & Distribution</div>
            {gradeData.filter(d => d.period === "Fall").map((d, i) => (
              <QuintileBar key={i} q={d.growthQ} label={`${d.period} 2025-26`} percentile={d.growthPercentile} />
            ))}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 12 }}>
              {["Fall", "Winter"].map(period => {
                const d = gradeData.find(r => r.period === period);
                return d ? (
                  <div key={period}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: C.navy, marginBottom: 8 }}>Achievement {period} 2025-26</div>
                    <QuintileBar q={d.achQ} label="" percentile={d.achievementPercentile} />
                  </div>
                ) : null;
              })}
            </div>
          </Card>
        );
      })}
      <Card title="Growth vs. Proficiency Quadrant" subtitle="Fall → Winter value-add analysis">
        <div style={{ padding: 24, background: `${C.blue}08`, borderRadius: 8, border: `1px dashed ${C.blue}33`, textAlign: "center", color: C.textMid, fontSize: 13 }}>
          📍 Scatter plot coming — each dot = a grade-level cohort positioned by proficiency (x) vs growth (y). Quadrants: High Growth / High Prof, High Growth / Low Prof, etc.
        </div>
      </Card>
    </>
  );
};

// ── Main App ────────────────────────────────────────────────────────────
export default function App() {
  const [activeTab, setActiveTab] = useState("proficiency");
  const [selectedSchool, setSelectedSchool] = useState("HTH");
  const [selectedBand, setSelectedBand] = useState("all");

  const filteredSchools = selectedBand === "all" ? SCHOOLS : SCHOOLS.filter(s => s.band === selectedBand);
  const school = SCHOOLS.find(s => s.code === selectedSchool);
  const band = school?.band || "9-12";

  const regions = [...new Set(SCHOOLS.map(s => s.region))];

  return (
    <div style={{ fontFamily: "'DM Sans', 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh", color: C.text }}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,500;0,9..40,700;0,9..40,800;1,9..40,400&family=DM+Mono:wght@400;500&display=swap" rel="stylesheet" />

      {/* Header */}
      <div style={{ background: `linear-gradient(135deg, ${C.navy} 0%, #24547a 100%)`, padding: "20px 28px 16px", color: "#fff" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: 2, textTransform: "uppercase", opacity: 0.7, marginBottom: 4 }}>
              High Tech High Network
            </div>
            <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.5 }}>
              Math Improvement Dashboard
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 6, background: "rgba(255,255,255,0.12)", borderRadius: 8, padding: "6px 14px" }}>
            <span style={{ fontSize: 11, opacity: 0.7 }}>SY</span>
            <span style={{ fontSize: 14, fontWeight: 700 }}>2025-26</span>
            <span style={{ fontSize: 10, background: C.gold, color: C.navy, borderRadius: 4, padding: "2px 6px", fontWeight: 700, marginLeft: 6 }}>DEMO DATA</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ padding: "12px 28px", background: "#fff", borderBottom: `1px solid ${C.border}`, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.textMid, display: "block", marginBottom: 3 }}>Grade Band</label>
          <select value={selectedBand} onChange={e => { setSelectedBand(e.target.value); }}
            style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, fontFamily: "inherit", background: "#fff", cursor: "pointer" }}>
            <option value="all">All Bands</option>
            <option value="K-5">K-5</option>
            <option value="6-8">6-8</option>
            <option value="9-12">9-12</option>
          </select>
        </div>
        <div>
          <label style={{ fontSize: 11, fontWeight: 600, color: C.textMid, display: "block", marginBottom: 3 }}>School</label>
          <select value={selectedSchool} onChange={e => setSelectedSchool(e.target.value)}
            style={{ padding: "6px 12px", borderRadius: 6, border: `1px solid ${C.border}`, fontSize: 13, fontFamily: "inherit", background: "#fff", minWidth: 200, cursor: "pointer" }}>
            {regions.map(r => (
              <optgroup key={r} label={r}>
                {filteredSchools.filter(s => s.region === r).map(s => (
                  <option key={s.code} value={s.code}>{s.name} ({s.band})</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div style={{ marginLeft: "auto", fontSize: 12, color: C.textLight }}>
          {school?.name} · {school?.region} · {band}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ padding: "0 28px", background: "#fff", borderBottom: `1px solid ${C.border}`, display: "flex", gap: 0, overflowX: "auto" }}>
        {TABS.map(tab => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            style={{
              padding: "12px 18px", fontSize: 13, fontWeight: activeTab === tab.id ? 700 : 500,
              color: activeTab === tab.id ? C.navy : C.textMid,
              background: "none", border: "none", cursor: "pointer",
              borderBottom: activeTab === tab.id ? `3px solid ${C.gold}` : "3px solid transparent",
              fontFamily: "inherit", whiteSpace: "nowrap", transition: "all 0.15s",
            }}>
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ padding: "20px 28px", maxWidth: 900, margin: "0 auto" }}>
        {/* Domain descriptions */}
        <div style={{ fontSize: 12, color: C.textMid, marginBottom: 16, lineHeight: 1.5 }}>
          {activeTab === "proficiency" && "Annual CAASPP results (grades 3-8, 11) showing % meeting or exceeding state standards. For 9-12, supplemented by course passage rates."}
          {activeTab === "engagement" && "Math practice engagement from YouthTruth surveys and internal HTH Math Practices observations (perseverance, reasoning, modeling, communication)."}
          {activeTab === "offtrack" && "Quarterly snapshots from PowerSchool. Grades 9-12: D/F marks in math. K-8: students at Level 1 or 2 on standards-based grading (1-4 scale)."}
          {activeTab === "identity" && "Student perceptions of belonging, agency, and mathematical identity from YouthTruth and the Student Math Survey."}
          {activeTab === "growth" && "NWEA MAP Growth — Conditional Growth Index measuring individual student progress from Fall to Winter, independent of starting point."}
        </div>

        {activeTab === "proficiency" && <ProficiencyView school={selectedSchool} band={band} />}
        {activeTab === "engagement" && <EngagementView school={selectedSchool} />}
        {activeTab === "offtrack" && <OffTrackView school={selectedSchool} band={band} />}
        {activeTab === "identity" && <IdentityView school={selectedSchool} />}
        {activeTab === "growth" && <GrowthView school={selectedSchool} />}

        {/* Footer */}
        <div style={{ marginTop: 30, padding: "16px 20px", background: `${C.navy}08`, borderRadius: 8, fontSize: 11, color: C.textMid, lineHeight: 1.6 }}>
          <strong style={{ color: C.navy }}>Data sources:</strong> CAASPP (CDE), NWEA MAP Growth, YouthTruth Student Survey, PowerSchool SIS, HTH Math Practices Assessment.
          All data shown is synthetic for prototype purposes. Production version will connect to BigQuery.
          <br/><strong style={{ color: C.navy }}>School list:</strong> 13 campuses shown — confirm full 16-campus roster for production.
        </div>
      </div>
    </div>
  );
}
