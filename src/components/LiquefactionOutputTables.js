import React from 'react';

// Presentation only: correction factors assumed to be 1.0 are never used to
// modify the application's calculations, saved strains, or Redux data.
const fmt = (value, digits = 2) =>
    value === '' || value == null || !Number.isFinite(Number(value))
        ? '—' : Number(value).toFixed(digits);

const factor = (value) =>
    value === '' || value == null || !Number.isFinite(Number(value))
        ? '1.00*' : fmt(value, 2);

const style = {
    container: { width: '100%', overflowX: 'auto', marginTop: 22, marginBottom: 24 },
    table: { width: '100%', borderCollapse: 'collapse', fontSize: 12, textAlign: 'center' },
    cell: { border: '1px solid #777', padding: '7px 5px', whiteSpace: 'nowrap' },
    head: { background: '#e8edf1', fontWeight: 600, whiteSpace: 'normal' },
    title: { margin: '12px 0', fontWeight: 700 },
    note: { fontSize: 12, color: '#555', marginTop: 6 }
};

function Table({ headers, data, footer }) {
    return (
        <div style={style.container}>
            <table style={style.table}>
                <thead><tr>{headers.map((h, i) =>
                    <th key={i} style={{ ...style.cell, ...style.head }}>{h}</th>
                )}</tr></thead>
                <tbody>{data.map((cells, i) =>
                    <tr key={i}>{cells.map((cell, j) =>
                        <td key={j} style={style.cell}>{cell}</td>
                    )}</tr>
                )}</tbody>
                {footer && <tfoot><tr><td colSpan={headers.length}
                    style={{ ...style.cell, textAlign: 'right', fontWeight: 700 }}>{footer}</td></tr></tfoot>}
            </table>
        </div>
    );
}

export default function LiquefactionOutputTables({ rows = [], acceleration, magnitude }) {
    if (!rows.length) return null;
    const interval = row => {
        const top = Number(row.toplayer);
        const bottom = Number(row.bottomlayer);
        return row.toplayer !== '' && row.bottomlayer !== '' &&
            Number.isFinite(top) && Number.isFinite(bottom) && bottom > top
            ? `${fmt(top, 1)}–${fmt(bottom, 1)}` : fmt(row.depth, 1);
    };
    const thickness = row => {
        const top = Number(row.toplayer);
        const bottom = Number(row.bottomlayer);
        return row.toplayer !== '' && row.bottomlayer !== '' &&
            Number.isFinite(top) && Number.isFinite(bottom) && bottom > top
            ? bottom - top : null;
    };
    const total = rows.reduce((sum, row) => sum + (row.settlementInches ?? 0), 0);
    const count = rows.filter(row => row.settlementInches !== null).length;

    return (
        <section aria-label="Liquefaction calculation output" style={{ marginTop: 28 }}>
            <h3 style={style.title}>Liquefaction Calculation Tables</h3>
            <p style={style.note}>Peak ground acceleration: {fmt(acceleration, 2)} g;
                magnitude: {fmt(magnitude, 1)}. Each row corresponds to a saved settlement layer.</p>

            <h4 style={style.title}>1. SPT Correction Factors and Normalized Blow Count</h4>
            <Table headers={[
                'Sample', 'Depth (ft)', 'N (SPT)', 'Overburden CN',
                'Energy CE', 'Rod length CR', 'Borehole CB', 'Sampler/liner CS', '(N₁)₆₀'
            ]} data={rows.map(row => [
                row.label, interval(row), fmt(row.spt, 0),
                factor(row.calc?.overburdenCorrection), '1.00*',
                factor(row.calc?.rodCorrection), '1.00*', '1.00*',
                fmt(row.calc?.n60, 0)
            ])}/>

            <h4 style={style.title}>2. Liquefaction Potential and Factor of Safety</h4>
            <Table headers={[
                'Sample', 'Depth (ft)', 'Total stress P (psf)',
                "Effective stress P′ (psf)", 'Depth factor rd',
                'Driving CSR', 'N (SPT)', '(N₁)₆₀', 'Fines (%)',
                'PI factor', 'Magnitude factor', 'Allowable CRR', 'FS', 'Liquefaction'
            ]} data={rows.map(row => {
                const fs = row.calc?.fs;
                return [
                    row.label, interval(row), fmt(row.calc?.stress?.overburden, 0),
                    fmt(row.calc?.stress?.effective, 0), factor(row.calc?.depthReduction),
                    fmt(row.calc?.csr, 3), fmt(row.spt, 0), fmt(row.calc?.n60, 0),
                    fmt(row.fines, 1), factor(row.calc?.piCorrection),
                    factor(row.calc?.msf), fmt(row.calc?.allowable, 3), fmt(fs, 2),
                    fs == null || !Number.isFinite(fs) ? '—' : fs < 1 ? 'Yes' : 'No'
                ];
            })}/>

            <h4 style={style.title}>3. Seismic-Induced Settlement</h4>
            <Table headers={[
                'Sample', 'Layer depth (ft)', '(N₁)₆₀', 'Fines (%)',
                'Fines correction', 'Corrected (N₁)₆₀',
                'Volumetric strain (%)', 'Layer thickness (ft)', 'Settlement (in)'
            ]} data={rows.map(row => [
                row.label, interval(row), fmt(row.calc?.n60, 0), fmt(row.fines, 1),
                '0*', fmt(row.calc?.n60, 0),
                fmt(row.strainratio === '' ? null : Number(row.strainratio) * 100, 2),
                fmt(thickness(row), 2), fmt(row.settlementInches, 3)
            ])} footer={`Total settlement: ${count ? fmt(total, 3) + ' in (' + fmt(total / 12, 4) + ' ft)' : '—'}`}/>

            <p style={style.note}>
                * Report-only assumptions: unavailable CE, CB and CS are shown as 1.00;
                unavailable other factors also display as 1.00. Fines adjustment is
                shown as zero because the program does not calculate a separate fines
                blow-count increment. Existing PI/fines resistance calculations are
                unchanged. Dashes indicate unavailable results; none of these display
                defaults are saved or applied to the underlying analysis.
            </p>
        </section>
    );
}
