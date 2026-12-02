'use client';

import React, { useMemo, useRef } from 'react';
import { Box, Typography } from '@mui/material';
import { ShowChart as ShowChartIcon } from '@mui/icons-material';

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

export function ThroughputChart({ data: propData, error, onRefresh, height = 280 }: ThroughputChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [hoverIndex, setHoverIndex] = React.useState<number | null>(null);

  const data = useMemo(() => propData, [propData]);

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
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#90caf9', opacity: 0.3 }} />
            <span>Approvals</span>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, fontSize: '0.75rem', color: 'text.secondary' }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#4db6ac', opacity: 0.3 }} />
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
                '&:hover': { backgroundColor: 'rgba(144,202,249,0.12)', color: '#90caf9' },
                '&:focus-visible': { outline: `2px solid #90caf9`, outlineOffset: 2 },
              }}
              tabIndex={0}
              aria-label="Refresh chart data"
            >
              <ShowChartIcon fontSize="small" />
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
              <stop offset="0%" stopColor="#90caf9" stopOpacity={0.15} />
              <stop offset="100%" stopColor="#90caf9" stopOpacity={0} />
            </linearGradient>
            <linearGradient id="gradExecutions" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4db6ac" stopOpacity={0.1} />
              <stop offset="100%" stopColor="#4db6ac" stopOpacity={0} />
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
                stroke={ 'rgba(238,240,245,0.08)' }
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
                  stroke={ 'rgba(238,240,245,0.08)' }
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
            stroke="#4db6ac"
            strokeWidth={2}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#glow)"
          />
          <path
            d={pathApprovals}
            stroke="#90caf9"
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
                fill="#90caf9"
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
                fill="#4db6ac"
                stroke="#0f1115"
                strokeWidth={2}
                style={{ pointerEvents: 'all' }}
                onMouseEnter={() => setHoverIndex(i)}
                onMouseLeave={() => setHoverIndex(null)}
              />
            </g>
          ))}

          <g className="y-axis" style={{ fontSize: 11, fill: '#6b7487', fontFamily: 'monospace' }}>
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
          <g className="x-axis" style={{ fontSize: 11, fill: '#6b7487', fontFamily: 'monospace' }}>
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
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mt: 2, pt: 1, borderTop: 1, borderColor: 'divider' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <ShowChartIcon sx={{ fontSize: 16, color: '#90caf9' }} />
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 500 }}>
            Throughput (24h)
          </Typography>
          <Typography variant="caption" color="text.disabled" sx={{ fontSize: '0.75rem' }}>
            Refreshed {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, fontFamily: 'var(--font-family-mono, monospace)', fontSize: '0.875rem', fontWeight: 500 }}>
            {latest && (
              <>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#90caf9' }}>
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#90caf9' }} />
                  <span>{latest.approvals}/min</span>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, color: '#4db6ac' }}>
                  <Box sx={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#4db6ac' }} />
                  <span>{latest.executions}/min</span>
                </Box>
              </>
            )}
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default ThroughputChart;