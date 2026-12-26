import React, { useMemo, useState, useEffect } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  PieChart,
  Pie,
} from 'recharts';
import SalaryDistributionChart from './SalaryDistributionChart';
import {
  buildTopSkills,
  buildWorkModelBreakdown,
  buildSourceBreakdown,
  buildPipelineFunnel,
  buildSalaryDistribution,
  formatAnnualCompact,
} from './jobUtils';

function getPrefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function SimpleTooltip({ active, payload, label, unit = 'roles' }) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const count = entry.value;
  const heading = label || (entry.payload && (entry.payload.label || entry.payload.name)) || '';

  return (
    <div className="salary-tooltip" role="presentation">
      <div className="salary-tooltip-title">{heading}</div>
      <div className="salary-tooltip-metric">
        <span className="salary-tooltip-count">{count}</span>{' '}
        {count === 1 ? unit.replace(/s$/, '') : unit}
      </div>
    </div>
  );
}

export default function InsightsView({
  jobs,
  savedJobs,
  theme,
  loading,
  minSalary,
  onSelectMinSalary,
  onSelectSkill,
  onSelectPipelineStage,
  onBrowseAll,
}) {
  const [reducedMotion, setReducedMotion] = useState(getPrefersReducedMotion);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event) => setReducedMotion(event.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', handleChange);
      return () => mq.removeEventListener('change', handleChange);
    }
    mq.addListener(handleChange);
    return () => mq.removeListener(handleChange);
  }, []);

  const isDark = theme === 'dark';

  const palette = useMemo(
    () => ({
      grid: isDark ? '#243247' : '#e2e8f0',
      axisText: isDark ? '#94a3b8' : '#64748b',
      primary: isDark ? '#3b82f6' : '#1d4ed8',
      secondary: isDark ? '#64748b' : '#94a3b8',
      cursor: isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(29, 78, 216, 0.06)',
      stages: {
        saved: isDark ? '#60a5fa' : '#2563eb',
        applied: isDark ? '#38bdf8' : '#0284c7',
        interview: isDark ? '#fbbf24' : '#d97706',
        offer: isDark ? '#4ade80' : '#16a34a',
        rejected: isDark ? '#f87171' : '#dc2626',
      },
      sources: isDark
        ? ['#3b82f6', '#38bdf8', '#818cf8', '#64748b']
        : ['#1d4ed8', '#0284c7', '#4f46e5', '#64748b'],
    }),
    [isDark]
  );

  const salaryStats = useMemo(() => buildSalaryDistribution(jobs), [jobs]);
  const topSkills = useMemo(() => buildTopSkills(jobs, 8), [jobs]);
  const workModel = useMemo(() => buildWorkModelBreakdown(jobs), [jobs]);
  const sourceData = useMemo(() => buildSourceBreakdown(jobs), [jobs]);
  const funnelData = useMemo(() => buildPipelineFunnel(savedJobs), [savedJobs]);

  const remoteCount = useMemo(() => {
    const match = workModel.find((item) => item.key === 'remote');
    return match ? match.value : 0;
  }, [workModel]);

  const remotePercent = jobs.length > 0 ? Math.round((remoteCount / jobs.length) * 100) : 0;
  const disclosedPercent =
    jobs.length > 0 ? Math.round((salaryStats.parsedCount / jobs.length) * 100) : 0;

  if (loading && jobs.length === 0) {
    return (
      <div className="state-panel" aria-busy="true">
        <h2 className="state-title">Loading market insights</h2>
        <p className="state-description">Fetching live listings to compute salary and skill distributions.</p>
      </div>
    );
  }

  return (
    <div className="insights-view">
      <section className="insights-kpi-row" aria-label="Market summary">
        <div className="insights-kpi-item">
          <div className="insights-kpi-label">Live listings</div>
          <div className="insights-kpi-value">{jobs.length}</div>
          <div className="insights-kpi-meta">Across {sourceData.length} active feeds</div>
        </div>
        <div className="insights-kpi-item">
          <div className="insights-kpi-label">Remote share</div>
          <div className="insights-kpi-value">{remotePercent}%</div>
          <div className="insights-kpi-meta">{remoteCount} remote roles</div>
        </div>
        <div className="insights-kpi-item">
          <div className="insights-kpi-label">Median listed pay</div>
          <div className="insights-kpi-value">
            {salaryStats.medianMidpoint ? formatAnnualCompact(salaryStats.medianMidpoint) : '—'}
          </div>
          <div className="insights-kpi-meta">
            {salaryStats.parsedCount} roles ({disclosedPercent}%) disclosed
          </div>
        </div>
        <div className="insights-kpi-item">
          <div className="insights-kpi-label">Tracked roles</div>
          <div className="insights-kpi-value">{savedJobs.length}</div>
          <div className="insights-kpi-meta">
            {savedJobs.filter((j) => j.status === 'interview').length} interview ·{' '}
            {savedJobs.filter((j) => j.status === 'offer').length} offer
          </div>
        </div>
      </section>

      <SalaryDistributionChart
        jobs={jobs}
        theme={theme}
        minSalary={minSalary}
        onSelectMinSalary={(value) => {
          onSelectMinSalary(value);
          onBrowseAll();
        }}
        hasActiveFilters={false}
      />

      <div className="insights-grid-two">
        <section className="insights-panel" aria-labelledby="skills-chart-heading">
          <div className="insights-panel-header">
            <h2 id="skills-chart-heading" className="salary-chart-title">
              Top skills &amp; categories
            </h2>
            <p className="salary-chart-subtitle">
              Most frequent tags in live listings — click a bar to filter
            </p>
          </div>

          {topSkills.length === 0 ? (
            <div className="salary-chart-empty">
              <p className="salary-chart-empty-text">No skill tags available in current listings.</p>
            </div>
          ) : (
            <div className="insights-chart-tall" role="img" aria-label="Horizontal bar chart of top skills and categories across live listings">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart
                  data={topSkills}
                  layout="vertical"
                  margin={{ top: 4, right: 18, left: 6, bottom: 0 }}
                >
                  <CartesianGrid horizontal={false} stroke={palette.grid} strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    allowDecimals={false}
                    axisLine={{ stroke: palette.grid }}
                    tickLine={false}
                    tick={{ fill: palette.axisText, fontSize: 12 }}
                  />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={118}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: palette.axisText, fontSize: 12 }}
                  />
                  <Tooltip
                    content={<SimpleTooltip unit="roles" />}
                    cursor={{ fill: palette.cursor }}
                  />
                  <Bar
                    dataKey="count"
                    fill={palette.primary}
                    radius={[0, 5, 5, 0]}
                    barSize={18}
                    isAnimationActive={!reducedMotion}
                    animationDuration={260}
                    onClick={(entry) => {
                      if (entry && entry.name) onSelectSkill(entry.name);
                    }}
                    style={{ cursor: 'pointer' }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="insights-panel" aria-labelledby="work-model-heading">
          <div className="insights-panel-header">
            <h2 id="work-model-heading" className="salary-chart-title">
              Work model &amp; sources
            </h2>
            <p className="salary-chart-subtitle">
              Remote vs on-site balance and listings per feed
            </p>
          </div>

          {workModel.length === 0 ? (
            <div className="salary-chart-empty">
              <p className="salary-chart-empty-text">No listings loaded yet.</p>
            </div>
          ) : (
            <div className="insights-donut-layout">
              <div className="insights-donut-wrap" role="img" aria-label="Donut chart comparing remote and on-site or hybrid roles">
                <ResponsiveContainer width="100%" height={180}>
                  <PieChart>
                    <Pie
                      data={workModel}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={76}
                      paddingAngle={2}
                      isAnimationActive={!reducedMotion}
                      animationDuration={260}
                    >
                      {workModel.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.key === 'remote' ? palette.primary : palette.secondary}
                          stroke="none"
                        />
                      ))}
                    </Pie>
                    <Tooltip content={<SimpleTooltip unit="roles" />} />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="insights-legend-list">
                {workModel.map((entry) => {
                  const pct = jobs.length > 0 ? Math.round((entry.value / jobs.length) * 100) : 0;
                  return (
                    <div className="insights-legend-row" key={entry.key}>
                      <span
                        className="insights-legend-swatch"
                        style={{
                          backgroundColor:
                            entry.key === 'remote' ? palette.primary : palette.secondary,
                        }}
                        aria-hidden="true"
                      />
                      <span className="insights-legend-name">{entry.name}</span>
                      <span className="insights-legend-value">
                        {entry.value} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {sourceData.length > 0 && (
            <div className="insights-source-bars">
              <div className="insights-sublabel">Listings by source</div>
              {sourceData.map((src, idx) => {
                const pct = jobs.length > 0 ? Math.round((src.value / jobs.length) * 100) : 0;
                return (
                  <div className="insights-source-row" key={src.name}>
                    <div className="insights-source-meta">
                      <span>{src.name}</span>
                      <span className="insights-source-count">
                        {src.value} ({pct}%)
                      </span>
                    </div>
                    <div className="insights-source-track">
                      <div
                        className="insights-source-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: palette.sources[idx % palette.sources.length],
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="insights-panel" aria-labelledby="funnel-chart-heading">
        <div className="insights-panel-header">
          <h2 id="funnel-chart-heading" className="salary-chart-title">
            Application pipeline
          </h2>
          <p className="salary-chart-subtitle">
            Roles currently tracked across each stage — click a stage to open it in Saved
          </p>
        </div>

        {savedJobs.length === 0 ? (
          <div className="salary-chart-empty">
            <p className="salary-chart-empty-text">
              Save roles or add external applications to track your pipeline funnel here.
            </p>
            <button type="button" className="btn-primary-action" onClick={onBrowseAll}>
              Browse jobs
            </button>
          </div>
        ) : (
          <div className="salary-chart-canvas" role="img" aria-label="Bar chart showing application counts by status stage">
            <ResponsiveContainer width="100%" height={220}>
              <BarChart
                data={funnelData}
                margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                barCategoryGap="24%"
              >
                <CartesianGrid vertical={false} stroke={palette.grid} strokeDasharray="3 3" />
                <XAxis
                  dataKey="label"
                  axisLine={{ stroke: palette.grid }}
                  tickLine={false}
                  tick={{ fill: palette.axisText, fontSize: 12 }}
                />
                <YAxis
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: palette.axisText, fontSize: 12 }}
                />
                <Tooltip
                  content={<SimpleTooltip unit="roles" />}
                  cursor={{ fill: palette.cursor, radius: 6 }}
                />
                <Bar
                  dataKey="count"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={64}
                  isAnimationActive={!reducedMotion}
                  animationDuration={260}
                  onClick={(entry) => {
                    if (entry && entry.status) onSelectPipelineStage(entry.status);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  {funnelData.map((item) => (
                    <Cell
                      key={item.status}
                      fill={item.count === 0 ? (isDark ? '#263449' : '#e2e8f0') : palette.stages[item.status]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
