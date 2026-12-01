import React from 'react';
import { STRAIN_CONTOURS } from './tokimatsuSeed1987';

/**
 * SVG reconstruction of Figure 7.11 (Tokimatsu & Seed, 1987).
 * Curve coordinates are preliminary visual digitizations of the supplied scan.
 * Display is for visual review, NOT independent validation of the chart values.
 */
export default function TokimatsuSeedChart({ n160, csr75 }) {
    const left = 72;
    const top = 48;
    const plotWidth = 618;
    const plotHeight = 385;
    const xScale = value => left + (value / 50) * plotWidth;
    const yScale = value => top + plotHeight - (value / 0.6) * plotHeight;

    const pointValid = n160 !== '' && n160 != null && csr75 !== '' && csr75 != null &&
        Number.isFinite(Number(n160)) && Number.isFinite(Number(csr75));
    const n = Number(n160);
    const csr = Number(csr75);
    const inBounds = pointValid && n >= 0 && n <= 50 && csr >= 0 && csr <= 0.6;

    const curves = STRAIN_CONTOURS.map(({ percent, points }) => {
        // Original figure's contour lines originate near the plot origin.
        const polyline = [[0, 0], ...points.map(([stress, resistance]) => [resistance, stress])];
        const last = polyline[polyline.length - 1];
        return {
            percent,
            coordinates: polyline.map(([x, y]) => `${xScale(x)},${yScale(y)}`).join(' '),
            x: xScale(last[0]),
            y: yScale(last[1]),
        };
    });

    return (
        <div style={{ width: '100%', maxWidth: 840, margin: '20px auto' }}>
            <svg viewBox="0 0 760 520" role="img"
                aria-label="Tokimatsu and Seed volumetric strain chart with selected SPT and CSR point"
                style={{ width: '100%', height: 'auto', background: '#fff', border: '1px solid #d8dde6', borderRadius: 10 }}>
                <text x="380" y="26" textAnchor="middle" fontSize="16" fontWeight="700" fill="#27364b">
                    Tokimatsu–Seed Volumetric Strain Chart
                </text>

                {Array.from({ length: 11 }, (_, i) => i * 5).map(value => (
                    <g key={`x-${value}`}>
                        <line x1={xScale(value)} y1={top} x2={xScale(value)} y2={top + plotHeight}
                            stroke="#e8edf3" strokeWidth="1" />
                        <text x={xScale(value)} y={top + plotHeight + 22} fontSize="12" textAnchor="middle" fill="#475569">
                            {value}
                        </text>
                    </g>
                ))}
                {Array.from({ length: 7 }, (_, i) => i / 10).map(value => (
                    <g key={`y-${value}`}>
                        <line x1={left} y1={yScale(value)} x2={left + plotWidth} y2={yScale(value)}
                            stroke="#e8edf3" strokeWidth="1" />
                        <text x={left - 14} y={yScale(value) + 4} fontSize="12" textAnchor="end" fill="#475569">
                            {value.toFixed(1)}
                        </text>
                    </g>
                ))}

                <rect x={left} y={top} width={plotWidth} height={plotHeight}
                    fill="none" stroke="#516176" strokeWidth="1.8" />

                {curves.map(curve => (
                    <g key={curve.percent}>
                        <polyline points={curve.coordinates} fill="none"
                            stroke="#475569" strokeWidth="2"
                            strokeDasharray={curve.percent < 1 ? '7 5' : undefined}
                            strokeLinejoin="round" strokeLinecap="round" />
                        <text x={curve.x} y={curve.y - 11} textAnchor="middle"
                            fontSize="12" fontWeight="600" fill="#334155">
                            {curve.percent}%
                        </text>
                    </g>
                ))}

                {inBounds && (
                    <g>
                        <line x1={xScale(n)} y1={top} x2={xScale(n)} y2={top + plotHeight}
                            stroke="#d14343" strokeDasharray="5 5" strokeWidth="1.5" />
                        <line x1={left} y1={yScale(csr)} x2={left + plotWidth} y2={yScale(csr)}
                            stroke="#d14343" strokeDasharray="5 5" strokeWidth="1.5" />
                        <circle cx={xScale(n)} cy={yScale(csr)} r="9" fill="#fff" stroke="#bf2626" strokeWidth="3" />
                        <circle cx={xScale(n)} cy={yScale(csr)} r="3.5" fill="#bf2626" />
                    </g>
                )}

                <text x={left + plotWidth / 2} y="481" textAnchor="middle" fontSize="14" fill="#27364b">
                    Corrected SPT Resistance, (N₁)₆₀
                </text>
                <text x="20" y={top + plotHeight / 2} transform={`rotate(-90 20 ${top + plotHeight / 2})`}
                    textAnchor="middle" fontSize="14" fill="#27364b">
                    Magnitude-7.5-Equivalent CSR
                </text>
                <text x="380" y="505" textAnchor="middle" fontSize="11" fill="#64748b">
                    Approximate digitized contours · Saturated clean sands · Not validated for design
                </text>
            </svg>
            <div style={{ padding: '8px 4px', fontSize: 13, color: '#475569' }}>
                {inBounds
                    ? `Plotted point: (N₁)₆₀ = ${n.toFixed(1)}; CSR₇.₅ = ${csr.toFixed(3)}`
                    : 'Select a sample with valid corrected SPT and CSR values to plot a point (chart limits: N = 0–50, CSR = 0–0.6).'}
            </div>
        </div>
    );
}
