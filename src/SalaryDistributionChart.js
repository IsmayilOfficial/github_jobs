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
} from 'recharts';
import { buildSalaryDistribution, formatAnnualCompact } from './jobUtils';

function SalaryTooltip({ active, payload }) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0].payload;

  return (
    <div className="salary-tooltip" role="presentation">
      <div className="salary-tooltip-title">{data.fullLabel}</div>
      <div className="salary-tooltip-metric">
        <span className="salary-tooltip-count">{data.count}</span>{' '}
        {data.count === 1 ? 'role' : 'roles'}
        {data.count > 0 && (
          <span className="salary-tooltip-share"> · {data.share}% of listed pay</span>
        )}
      </div>
      {data.samples.length > 0 && (
        <div className="salary-tooltip-samples">
          {data.samples.map((sample, idx) => (
            <div className="salary-tooltip-sample" key={`${sample.title}-${idx}`}>
              <span className="salary-tooltip-role">{sample.title}</span>
              <span className="salary-tooltip-salary">{sample.salary}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function getPrefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function SalaryDistributionChart({
  jobs,
  theme,
  minSalary,
  onSelectMinSalary,
  hasActiveFilters,
  onClearFilters,
}) {
  const [expanded, setExpanded] = useState(true);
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

  const stats = useMemo(() => buildSalaryDistribution(jobs), [jobs]);
  const isDark = theme === 'dark';

  const palette = useMemo(
    () => ({
      grid: isDark ? '#243247' : '#e2e8f0',
      axisText: isDark ? '#94a3b8' : '#64748b',
      barDefault: isDark ? '#3b82f6' : '#1d4ed8',
      barMuted: isDark ? '#263449' : '#e2e8f0',
      barActive: isDark ? '#60a5fa' : '#1e40af',
      barDimmed: isDark ? '#1e3a5f' : '#bfdbfe',
      cursor: isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(29, 78, 216, 0.06)',
    }),
    [isDark]
  );

  const handleBarClick = (entry) => {
    if (!entry || !onSelectMinSalary) return;
    if (!entry.filterValue) {
      onSelectMinSalary('');
      return;
    }
    const nextValue = minSalary === entry.filterValue ? '' : entry.filterValue;
    onSelectMinSalary(nextValue);
  };

  const disclosedPercent =
    stats.totalJobs > 0 ? Math.round((stats.parsedCount / stats.totalJobs) * 100) : 0;

  return (
    <section className="salary-chart-panel" aria-labelledby="salary-dist-heading">
      <div className="salary-chart-header">
        <div className="salary-chart-heading-group">
          <h2 id="salary-dist-heading" className="salary-chart-title">
            Salary distribution
          </h2>
          <p className="salary-chart-subtitle">
            Estimated annual midpoints across current listings
            {stats.unlistedCount > 0 && stats.parsedCount > 0
              ? ` · ${stats.unlistedCount} without listed pay`
              : ''}
          </p>
        </div>

        <button
          type="button"
          className="salary-chart-toggle"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          aria-controls="salary-dist-body"
        >
          {expanded ? 'Hide chart' : 'Show chart'}
        </button>
      </div>

      {expanded && (
        <div id="salary-dist-body" className="salary-chart-body">
          {stats.parsedCount === 0 ? (
            <div className="salary-chart-empty">
              <p className="salary-chart-empty-text">
                {stats.totalJobs === 0
                  ? 'No job listings match your current filters.'
                  : `None of the ${stats.totalJobs} current ${
                      stats.totalJobs === 1 ? 'listing includes' : 'listings include'
                    } parseable salary information.`}
              </p>
              {hasActiveFilters && onClearFilters && (
                <button
                  type="button"
                  className="btn-secondary-action"
                  onClick={onClearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <>
              <dl className="salary-stats-strip">
                <div className="salary-stat-item">
                  <dt className="salary-stat-label">With salary data</dt>
                  <dd className="salary-stat-value">
                    {stats.parsedCount}
                    <span className="salary-stat-meta">
                      {' '}
                      of {stats.totalJobs} ({disclosedPercent}%)
                    </span>
                  </dd>
                </div>

                <div className="salary-stat-item">
                  <dt className="salary-stat-label">Median midpoint</dt>
                  <dd className="salary-stat-value">
                    {formatAnnualCompact(stats.medianMidpoint)}
                    <span className="salary-stat-meta"> / yr</span>
                  </dd>
                </div>

                <div className="salary-stat-item">
                  <dt className="salary-stat-label">Observed range</dt>
                  <dd className="salary-stat-value">
                    {formatAnnualCompact(stats.minValue)} – {formatAnnualCompact(stats.maxValue)}
                  </dd>
                </div>
              </dl>

              <div className="salary-chart-canvas" role="img" aria-label={`Bar chart showing salary distribution for ${stats.parsedCount} jobs with listed annual, monthly, or hourly pay`}>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={stats.buckets}
                    margin={{ top: 10, right: 8, left: -18, bottom: 0 }}
                    barCategoryGap="22%"
                  >
                    <CartesianGrid
                      vertical={false}
                      stroke={palette.grid}
                      strokeDasharray="3 3"
                    />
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
                      content={<SalaryTooltip />}
                      cursor={{ fill: palette.cursor, radius: 6 }}
                    />
                    <Bar
                      dataKey="count"
                      radius={[6, 6, 0, 0]}
                      maxBarSize={56}
                      isAnimationActive={!reducedMotion}
                      animationDuration={280}
                      onClick={(entry) => handleBarClick(entry)}
                      style={{ cursor: 'pointer' }}
                    >
                      {stats.buckets.map((bucket) => {
                        const isZero = bucket.count === 0;
                        const isSelected = Boolean(minSalary && bucket.filterValue === minSalary);
                        const hasThreshold =
                          Boolean(minSalary) && minSalary !== 'disclosed';
                        const meetsThreshold =
                          hasThreshold &&
                          bucket.filterValue !== '' &&
                          Number(bucket.filterValue) >= Number(minSalary);

                        let fill = isZero ? palette.barMuted : palette.barDefault;
                        if (!isZero && hasThreshold) {
                          fill = isSelected
                            ? palette.barActive
                            : meetsThreshold
                            ? palette.barDefault
                            : palette.barDimmed;
                        }

                        return <Cell key={bucket.key} fill={fill} />;
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="salary-chart-caption">
                <span>
                  Click any $50k+ bar to toggle the minimum salary filter. Hourly, monthly, and daily rates are annualized.
                </span>
                {minSalary && minSalary !== 'disclosed' && (
                  <button
                    type="button"
                    className="salary-chart-reset"
                    onClick={() => onSelectMinSalary('')}
                  >
                    Reset salary filter
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
