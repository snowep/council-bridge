'use client';

import React, { useMemo, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { ShowChart as ShowChartIcon, AutoGraph as LiveIcon } from '@mui/icons-material';

export interface DataPoint {
  time: string;
  approvals: number;
  executions: number;
  timestamp: number;
}

export interface ThroughputChartProps {
  data: DataPoint[];
  error?: string | null;
  onRefresh?: () => void;
  height?: number;
}

const COBALT = '#90caf9';
const TEAL = '#4db6ac';
const GRID_COLOR = 'rgba(238,240,245,0.08)';
const TEXT_MUTED = '#6b7487';

function generateMockData(): DataPoint[] {
  const now = Date.now();
  const points: DataPoint[] = [];
  for (let i = 23; i >= 0; i--) {
    const t = new Date(now - i * 60 * 60 * 1000);
    const baseApprovals = 12 + Math.sin(i * 0.3) * 8 + Math.random() * 4;
    const baseExecutions = 8 + Math.cos(i * 0.4) * 5 + Math.random() * 3;
    points.push({
      time: t.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      approvals: Math.max(0, Math.round(baseApprovals)),
      executions: Math.max(0, Math.round(baseExecutions)),
      timestamp: t.getTime(),
    });
  }
  return points;
}

export function ThroughputChart({ data: propData, error, onRefresh, height = 280 }: ThroughputChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);

  const data = useMemo(() => {
    if (propData.length > 0) return propData;
    return generateMockData();
  }, [propData]);

  const { width } = useMemo(() => {
    if (svgRef.current) {
      const rect = svgRef.current.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }
    return { width: 800, height };
  }, [height]);

  const maxValue = useMemo(() => Math.max(...data.map(d => Math.max(d.approvals, d.executions)), 1), [data]);
  const minValue = useMemo(() => Math.min(...data.map(d => Math.min(d.approvals, d.executions)), 0), [data]);

  const xScale = (i: number) => (i / (data.length - 1)) * (width - 80) + 40;
  const yScale = (val: number) => height - 40 - ((val - minValue) / (maxValue - minValue || 1)) * (height - 80);

  const pathApprovals = useMemo(() => {
    return data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i)} ${yScale(d.approvals)}`).join(' ');
  }, [data, width, height, maxValue, minValue]);

  const pathExecutions = useMemo(() => {
    return data.map((d, i) => `${i === 0 ? 'M' : 'L'} ${xScale(i)} ${yScale(d.executions)}`).join(' ');
  }, [data, width, height, maxValue, minValue]);

  const areaApprovals = useMemo(() => {
    const points = data.map((d, i) => `${xScale(i)} ${yScale(d.approvals)}`);
    return `M ${xScale(0)} ${height - 40} L ${points.join(' L ')} L ${xScale(data.length - 1)} ${height - 40} Z`;
  }, [data, width, height, maxValue, minValue]);

  const areaExecutions = useMemo(() => {
    const points = data.map((d, i) => `${xScale(i)} ${yScale(d.executions)}`);
    return `M ${xScale(0)} ${height - 40} L ${points.join(' L ')} L ${xScale(data.length - 1)} ${height - 40} Z`;
  }, [data, width, height, maxValue, minValue]);

  const latest = data[data.length - 1];

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: height + 60,
        backgroundColor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        borderRadius: 12,
        padding: '16px 20px 20px',
        position: 'relative',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <ShowChartIcon sx={{ fontSize: 20, color: 'text.secondary' }} />
          <Typography variant="h6" sx={{ fontWeight: 500, fontSize: '1rem' }}>
            Throughput (24h)
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem', color: 'text.secondary' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: COBALT, opacity: 0.3 }} />
            <span>Approvals</span>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem', color: 'text.secondary' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: TEAL, opacity: 0.3 }} />
            <span>Executions</span>
          </Box>
          {onRefresh && (
            <Box
              component="button"
              onClick={onRefresh}
              sx={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: 32,
                height: 32,
                borderRadius: 8,
                color: 'text.secondary',
                '&:hover': { backgroundColor: 'rgba(144,202,249,0.12)', color: COBALT },
                '&:focus-visible': { outline: `2px solid ${COBALT}`, outlineOffset: 2 },
              }}
              tabIndex={0}
              aria-label="Refresh chart data"
            >
              <LiveIcon fontSize="small" />
            </Box>
          )}
        </Box>
      </Box>

      {error && (
        <Box sx={{ py: 3, textAlign: 'center', color: 'error.main' }}>
          <Typography variant="body2">Failed to load chart data</Typography>
        </Box>
      )}

      <Box
        sx={{
          position: 'relative',
          flexGrow: 1,
          display: 'flex',
          alignItems: 'flex-end',
          minHeight: height,
        }}
      >
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gradApprovals" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={COBALT} stopOpacity={0.15} />
              <stop offset="100%" stopColor={COBALT} stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradExecutions" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={TEAL} stopOpacity={0.1} />
              <stop offset="100%" stopColor={TEAL} stopOpacity={0} />
            </linearGradient>
            <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <g className="grid">
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => (
              <line
                key={idx}
                x1={40}
                y1={height - 40 - ratio * (height - 80)}
                x2={width - 40}
                y2={height - 40 - ratio * (height - 80)}
                stroke={GRID_COLOR}
                strokeWidth={1}
                strokeDasharray={idx === 0 || idx === 4 ? 'none' : '4 4'}
              />
            ))}
            {data.map((_, i) => (
              i % 4 === 0 && (
                <line
                  key={`v-${i}`}
                  x1={xScale(i)}
                  y1={40}
                  x2={xScale(i)}
                  y2={height - 40}
                  stroke={GRID_COLOR}
                  strokeWidth={1}
                  strokeDasharray="4 4"
                />
              )
            ))}
          </g>

          <path d={areaExecutions} fill="url(#gradExecutions)" />
          <path d={areaApprovals} fill="url(#gradApprovals)" />

          <path
            d={pathExecutions}
            stroke={TEAL}
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
          />
          <path
            d={pathApprovals}
            stroke={COBALT}
            strokeWidth={2.5}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
          />

          {data.map((d, i) => (
            <g key={i}>
              <circle
                cx={xScale(i)}
                cy={yScale(d.approvals)}
                r={hoverIndex === i ? 5 : 0}
                fill={COBALT}
                stroke="#0f1115"
                strokeWidth={2}
                style={{ pointerEvents: 'all' }}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
              />
              <circle
                cx={xScale(i)}
                cy={yScale(d.executions)}
                r={hoverIndex === i ? 5 : 0}
                fill={TEAL}
                stroke="#0f1115"
                strokeWidth={2}
                style={{ pointerEvents: 'all' }}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            </g>
          ))}

          <g className="y-axis" style={{ fontSize: 11, fill: TEXT_MUTED, fontFamily: 'monospace' }}>
            {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => (
              <text
                key={idx}
                x={32}
                y={height - 40 - ratio * (height - 80) + 4}
                textAnchor="end"
                dominantBaseline="middle"
              >
                {Math.round(maxValue * ratio)}
              </text>
            ))}
          </g>

          <g className="x-axis" style={{ fontSize: 11, fill: TEXT_MUTED, fontFamily: 'monospace' }}>
            {data.map((d, i) =>
              i % 4 === 0 && (
                <text
                  key={i}
                  x={xScale(i)}
                  y={height - 24}
                  textAnchor="middle"
                  dominantBaseline="hanging"
                >
                  {d.time}
                </text>
              )
            )}
          </g>
        </svg>

        {hoverIndex !== null && tooltipRef.current && (
          <Box
            ref={tooltipRef}
            sx={{
              position: 'absolute',
              pointerEvents: 'none',
              zIndex: 10,
              padding: '8px 12px',
              backgroundColor: '#1f232b',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 8,
              boxShadow: '0 8px 24px rgba(0,0,0,0.24)',
              fontSize: '0.75rem',
              lineHeight: 1.5,
              fontFamily: 'var(--font-family-mono, monospace)',
              transform: `translate(${xScale(hoverIndex) - 60}px, ${Math.min(yScale(data[hoverIndex].approvals), yScale(data[hoverIndex].executions)) - 80}px)`,
            }}
          >
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {data[hoverIndex].time}
            </Typography>
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: COBALT }} />
                <Typography variant="caption" color={COBALT} sx={{ fontWeight: 500 }}>
                  {data[hoverIndex].approvals}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: TEAL }} />
                <Typography variant="caption" color={TEAL} sx={{ fontWeight: 500 }}>
                  {data[hoverIndex].executions}
                </Typography>
              </Box>
            </Box>
          </Box>
        )}
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 2, pt: 1, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <LiveIcon sx={{ fontSize: 16, color: '#4cc38a', animation: 'pulse 2s ease-in-out infinite' }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            Live
          </Typography>
          <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.75rem' }}>
            Updated {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, fontFamily: 'var(--font-family-mono, monospace)', fontSize: '0.875rem', fontWeight: 500 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: COBALT }}>
            <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: COBALT }} />
            <span>{latest.approvals}/min</span>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: TEAL }}>
            <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: TEAL }} />
            <span>{latest.executions}/min</span>
          </Box>
        </Box>
      </Box>

      <style jsx global>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </Box>
  );
}

export default ThroughputChart;