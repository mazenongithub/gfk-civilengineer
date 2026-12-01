/**
 * PRELIMINARY approximate chart interpolation (NOT a published closed-form equation).
 * Digitized by visual reading of Figure 7.11 in the supplied California D.O.C.
 * liquefaction guidance (after Tokimatsu and Seed, 1987).
 *
 * Intended for saturated clean sands under M=7.5-equivalent loading.
 * Inputs: CSR (dimensionless) and overburden/energy corrected (N1)60.
 * Result: volumetric strain percent and decimal ratio.
 *
 * Each contour lists approximate (CSR, N1_60) points. No extrapolation is
 * permitted beyond the bounded contours, because the chart is not a complete
 * constitutive model. Verify the coordinates against a clean original before
 * relying on this for project design.
 */
export const STRAIN_CONTOURS = [
    { percent: 10, points: [[0.10, 0.8], [0.20, 0.8], [0.30, 0.8], [0.40, 0.8], [0.55, 0.8]] },
    { percent: 5, points: [[0.10, 3.1], [0.20, 3.1], [0.30, 3.1], [0.40, 3.1], [0.55, 3.1]] },
    { percent: 4, points: [[0.10, 4.8], [0.20, 4.8], [0.30, 4.8], [0.40, 4.8], [0.55, 4.8]] },
    { percent: 3, points: [[0.10, 7.1], [0.20, 7.1], [0.30, 7.1], [0.40, 7.1], [0.55, 7.1]] },
    { percent: 2, points: [[0.10, 10.2], [0.20, 13.3], [0.30, 13.8], [0.40, 13.8], [0.55, 13.8]] },
    { percent: 1, points: [[0.10, 10.7], [0.20, 17.7], [0.30, 23.8], [0.40, 27.1], [0.50, 27.8], [0.55, 27.8]] },
    { percent: 0.5, points: [[0.10, 11.2], [0.20, 19.0], [0.30, 25.0], [0.40, 29.3], [0.50, 31.0]] },
    { percent: 0.2, points: [[0.10, 11.7], [0.20, 20.3], [0.30, 26.4], [0.40, 31.1]] },
    { percent: 0.1, points: [[0.10, 12.1], [0.20, 21.3], [0.30, 28.3], [0.35, 30.5]] }
];

function contourN(contour, csr) {
    const { points } = contour;
    if (csr < points[0][0] || csr > points[points.length - 1][0]) return null;
    for (let i = 1; i < points.length; i++) {
        const [csr1, n1] = points[i - 1];
        const [csr2, n2] = points[i];
        if (csr <= csr2) return n1 + (n2 - n1) * (csr - csr1) / (csr2 - csr1);
    }
    return points[points.length - 1][1];
}

export function estimateTokimatsuSeedStrain(csr, n160) {
    if (csr === '' || n160 === '' || csr == null || n160 == null) return null;
    const c = Number(csr);
    const n = Number(n160);
    if (!Number.isFinite(c) || !Number.isFinite(n) || c < 0.1 || c > 0.55 || n < 0) return null;
    const contours = STRAIN_CONTOURS.map(({ percent, ...contour }) => ({
        percent, n: contourN(contour, c)
    })).filter(item => item.n !== null);
    for (let i = 0; i < contours.length - 1; i++) {
        const left = contours[i];
        const right = contours[i + 1];
        if (n >= left.n && n <= right.n && right.n > left.n) {
            const percent = left.percent + (right.percent - left.percent) *
                (n - left.n) / (right.n - left.n);
            return { percent, ratio: percent / 100, method: 'Approximate Tokimatsu–Seed (1987) chart interpolation' };
        }
    }
    return null; // Outside digitized chart envelope: manual engineering review.
}
