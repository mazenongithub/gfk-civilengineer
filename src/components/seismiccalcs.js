import GFK from './gfk'

class SesimicCalcs {

    magnitudeCorrectionFactor(mag) {
        let magcorr = 0.032 * Math.pow(mag, 2) - (0.6311 * mag) + 3.9377;
        return Number(magcorr).toFixed(3);
    }

    allowableStrengthRatio(fines, n60, picorrection, magcorrection) {

        const csr_5 = (n60) => {

            return (0.0004 * Math.pow((n60), 2) + 0.0019 * (n60) + 0.0297);
        }

        const csr_15 = (n60) => {
            return (0.0008 * Math.pow((n60), 2) - 0.0052 * (n60) + 0.1056)

        }

        const csr_35 = (n60) => {

            return (0.001 * Math.pow((n60), 2) - 0.0033 * (n60) + 0.099)

        }

        const calcCSR = (fines, n60) => {
            let interpolcsr = 0;

            if (fines <= 5) {
                interpolcsr = csr_5(n60);

            } else if (5 < fines && fines <= 15) {
                interpolcsr = csr_5(n60) - ((fines - 5) / 10) * (csr_5(n60) - csr_15(n60));

            } else if (15 < fines && fines < 35) {
                interpolcsr = csr_15(n60) - ((fines - 15) / 20) * (csr_15(n60) - csr_35(n60));
            } else {
                interpolcsr = csr_35(n60);
            }
            return interpolcsr;
        }


        let csr = calcCSR(fines, n60) * picorrection * magcorrection
        csr = Number(csr).toFixed(3)
        return csr;



    }

    drivingCSR(accel, overburden, effective, depthred) {
        accel = Number(accel)
        overburden = Number(overburden);
        effective = Number(effective);
        depthred = Number(depthred)
        let driving = 0.65 * accel * (overburden / effective) * depthred;
        return Number(driving).toFixed(3)

    }

    piCorrectionFactor(pi) {
        let picorr = 1;
        if (pi < 10) {
            picorr = 1;
        }
        else {
            picorr = 1 + 0.022 * (pi - 10);
        }
        return picorr;
    }

    depthReductionFactor(depth) {
        let depthred = -3 * Math.pow(10, -6) * Math.pow(depth, 3) + 1 * Math.pow(10, -4) * Math.pow(depth, 2) - 0.0031 * (depth) + 1.0024;
        return Number(depthred).toFixed(3);
    }

    rodLengthCorrection(depth) {
        let rodcorr = 1;
        if (depth <= 13) {
            rodcorr = 0.75;
        } else if (13 < depth && depth <= 20) {
            rodcorr = 0.85;
        } else if (20 < depth && depth <= 30) {
            rodcorr = 0.95;
        } else {
            rodcorr = 1;
        }
        return rodcorr;
    }

    overburdenCorrection(effective) {


        let overcorr = ((2088) / (effective));
        overcorr = Math.sqrt(overcorr);

        return Number(overcorr).toFixed(3);

    }

    calcWetDen(wetwgt, diameter, length) {
        return Math.round(Number((wetwgt / (.25 * Math.pow(Number(diameter), 2) * Math.PI * Number(length))) * (1 / 453.592) * (144 * 12)))

    }

    getOverBurden(projectid, sampleid, depth) {
        const gfk = new GFK();

        depth = Number(depth);

        let overburden = 0;
        let effective = 0;
        let hydro = 0;

        // Validate depth
        if (!Number.isFinite(depth) || depth < 0) {
            return { overburden, effective, hydro };
        }

        // Get boring associated with sample
        const boring = gfk.getBoringfromSampleID.call(
            this,
            projectid,
            sampleid
        );

        if (!boring) {
            return { overburden, effective, hydro };
        }

        const boringid = boring.boringid;

        // -----------------------------------------
        // GROUNDWATER
        // -----------------------------------------

        const groundwaterEncountered =
            boring.gwdepth !== "" &&
            boring.gwdepth !== null &&
            boring.gwdepth !== undefined &&
            Number.isFinite(Number(boring.gwdepth)) &&
            Number(boring.gwdepth) >= 0;

        const gwdepth = groundwaterEncountered
            ? Number(boring.gwdepth)
            : null;

        // -----------------------------------------
        // LOAD BORING SAMPLES
        // -----------------------------------------

        const samples = gfk.getSamplesByBoringId.call(
            this,
            projectid,
            boringid
        );

        if (!Array.isArray(samples) || samples.length === 0) {
            return { overburden, effective, hydro };
        }

        // Sort samples by depth
        const sortedSamples = [...samples].sort(
            (a, b) => Number(a.depth) - Number(b.depth)
        );

        // -----------------------------------------
        // CALCULATE WET UNIT WEIGHT
        // -----------------------------------------

        const getWetDensity = sample => {
            const wetwgt =
                Number(sample.wetwgt) -
                Number(sample.tarewgt);

            const diameter = Number(sample.diameter);
            const length = Number(sample.samplelength);

            if (
                !Number.isFinite(wetwgt) ||
                !Number.isFinite(diameter) ||
                !Number.isFinite(length) ||
                wetwgt <= 0 ||
                diameter <= 0 ||
                length <= 0
            ) {
                return null;
            }

            const seismiccalcs = new SesimicCalcs();

            const density = seismiccalcs.calcWetDen(
                wetwgt,
                diameter,
                length
            );

            return Number.isFinite(density) && density > 0
                ? density
                : null;
        };

        // -----------------------------------------
        // CALCULATE TOTAL OVERBURDEN
        // -----------------------------------------

        sortedSamples.forEach((sample, i) => {
            const sampledepth = Number(sample.depth);

            if (!Number.isFinite(sampledepth) || sampledepth < 0) {
                return;
            }

            const wetden = getWetDensity(sample);

            if (i === 0) {

                if (sampledepth <= depth) {

                    overburden +=
                        (wetden ?? 125) * sampledepth;

                } else {

                    overburden += 125 * depth;
                }

            } else {

                const previousSample = sortedSamples[i - 1];

                const previousDepth = Number(
                    previousSample.depth
                );

                if (!Number.isFinite(previousDepth)) {
                    return;
                }

                if (sampledepth <= depth) {

                    overburden +=
                        (wetden ?? 125) *
                        (sampledepth - previousDepth);

                } else if (previousDepth < depth) {

                    const previousDensity =
                        getWetDensity(previousSample);

                    overburden +=
                        (previousDensity ?? 125) *
                        (depth - previousDepth);
                }
            }
        });

        // Extend last sample density to analysis depth
        const lastSample = sortedSamples[sortedSamples.length - 1];
        const lastDepth = Number(lastSample.depth);

        if (Number.isFinite(lastDepth) && depth > lastDepth) {
            const lastDensity = getWetDensity(lastSample);

            overburden +=
                (lastDensity ?? 125) *
                (depth - lastDepth);
        }

        // -----------------------------------------
        // HYDROSTATIC PORE PRESSURE
        // -----------------------------------------

        if (groundwaterEncountered && depth > gwdepth) {

            hydro = 62.4 * (depth - gwdepth);

        } else {

            hydro = 0;
        }

        // -----------------------------------------
        // EFFECTIVE VERTICAL STRESS
        // -----------------------------------------

        effective = overburden - hydro;

        return {
            overburden: Math.round(overburden),
            effective: Math.round(effective),
            hydro: Math.round(hydro)
        };
    }




}
export default SesimicCalcs;