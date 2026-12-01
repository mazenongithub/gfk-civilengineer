import React, { Component } from 'react';
import * as actions from './actions';
import { connect } from 'react-redux';
import { Link } from 'react-router-dom';
import { MyStylesheet } from './styles';
import GFK from './gfk';
import SoilClassification from './soilclassification';
import SesimicCalcs from './seismiccalcs';
import TokimatsuSeedChart from './tokimatsuSeedChart';
import { estimateTokimatsuSeedStrain } from './tokimatsuSeed1987';
import { SaveSeismic, DownLoadLiquefaction } from './actions/api';
import { removeIconSmall, saveLayers, clickToDownload } from './svg';
import LiquefactionOutputTables from './LiquefactionOutputTables';

// One settlement row: { sampleid, toplayer, bottomlayer, strainratio }.
// There are no seismic point IDs or strain IDs.
class Seismic extends Component {
    state = {
        selectedSampleId: '',
        activeStrainIndex: null,
        message: '',
        saving: false
    };

    getProject() {
        const gfk = new GFK();
        return gfk.getProjectById.call(this, this.props.match.params.projectid);
    }

    getSeismic() {
        return this.getProject()?.seismic || {
            siteacceleration: '',
            magnitude: '',
            strain: []
        };
    }

    getStrains() {
        const strain = this.getSeismic().strain;
        return Array.isArray(strain) ? strain : [];
    }

    updateSeismic(change) {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;
        const projects = gfk.getProjects.call(this);
        const index = gfk.getProjectKeyById.call(this, projectid);
        if (!Array.isArray(projects) || index === false || index < 0 || !projects[index]) return false;

        const previous = projects[index].seismic || {};
        const next = {
            siteacceleration: previous.siteacceleration ?? '',
            magnitude: previous.magnitude ?? '',
            strain: Array.isArray(previous.strain) ? [...previous.strain] : [],
            ...change
        };
        projects[index] = { ...projects[index], seismic: next };
        this.props.reduxProjects([...projects]);
        return true;
    }

    getProjectSamples() {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;
        const result = gfk.getBoringsByProjectId.call(this, projectid);
        const borings = Array.isArray(result) ? result : [];
        return borings.flatMap(boring => {
            const sampleResult = gfk.getSamplesByBoringId.call(this, projectid, boring.boringid);
            const samples = Array.isArray(sampleResult) ? sampleResult : [];
            return samples.map(sample => (
                <option key={sample.sampleid} value={sample.sampleid}>
                    {boring.boringnumber}-{sample.sampleset}({sample.samplenumber}) - {sample.depth}ft
                </option>
            ));
        });
    }

    getSampleLabel(sampleid) {
        if (!sampleid) return 'Unknown Sample';
        const gfk = new GFK();
        const { projectid } = this.props.match.params;
        const boring = gfk.getBoringfromSampleID.call(this, projectid, sampleid);
        if (!boring?.boringid) return sampleid;
        const sample = gfk.getSampleById.call(this, projectid, boring.boringid, sampleid);
        if (!sample) return sampleid;
        return `${boring.boringnumber}-${sample.sampleset}(${sample.samplenumber}) - ${sample.depth}ft`;
    }

    getSelectedBoringData(sampleId = this.state.selectedSampleId) {
        const selectedSampleId = sampleId;
        if (!selectedSampleId) return null;
        const gfk = new GFK();
        const { projectid } = this.props.match.params;
        const boring = gfk.getBoringfromSampleID.call(this, projectid, selectedSampleId);
        if (!boring?.boringid) return null;
        const sample = gfk.getSampleById.call(this, projectid, boring.boringid, selectedSampleId);
        if (!sample) return null;

        let fines = '';
        const sieve = gfk.getSieveBySampleId.call(this, projectid, boring.boringid, selectedSampleId);
        const keys = ['wgt34', 'wgt38', 'wgt4', 'wgt10', 'wgt30', 'wgt40', 'wgt100', 'wgt200'];
        const netDry = Number(sample.drywgt) - Number(sample.tarewgt);
        if (sieve && Number.isFinite(netDry) && netDry > 0 &&
            keys.every(k => sieve[k] !== '' && sieve[k] != null && Number.isFinite(Number(sieve[k])))) {
            const soil = new SoilClassification(
                netDry.toFixed(1), sample.ll, sample.pi, ...keys.map(k => sieve[k])
            );
            fines = soil.getFines();
        }
        return {
            sampleid: selectedSampleId,
            depth: sample.depth ?? '',
            spt: sample.spt ?? '',
            pi: sample.pi ?? '',
            fines
        };
    }

    getStress(data = this.getSelectedBoringData()) {
        if (!data || data.depth === '') return null;
        const seismiccalcs = new SesimicCalcs();
        return seismiccalcs.getOverBurden.call(
            this, this.props.match.params.projectid, data.sampleid, data.depth
        );
    }

    getCalculation(data = this.getSelectedBoringData()) {
        const seismic = this.getSeismic();
        const stress = data ? this.getStress(data) : null;
        const calcs = new SesimicCalcs();
        if (!data || !stress) return null;

        const effective = Number(stress.effective);
        const total = Number(stress.overburden);
        const depth = Number(data.depth);
        if (!Number.isFinite(effective) || effective <= 0 ||
            !Number.isFinite(total) || total <= 0 || !Number.isFinite(depth)) return null;

        const overburdenCorrection = Number(calcs.overburdenCorrection(effective));
        const rodCorrection = Number(calcs.rodLengthCorrection(depth));
        const depthReduction = Number(calcs.depthReductionFactor(depth));
        const spt = Number(data.spt);
        const acceleration = Number(seismic.siteacceleration);
        const magnitude = Number(seismic.magnitude);
        const haveSPT = data.spt !== '' && Number.isFinite(spt);

        const n60 = haveSPT && Number.isFinite(overburdenCorrection) && Number.isFinite(rodCorrection)
            ? Math.round(spt * overburdenCorrection * rodCorrection) : null;
        const csr = seismic.siteacceleration !== '' && Number.isFinite(acceleration)
            ? Number(calcs.drivingCSR(acceleration, total, effective, depthReduction)) : null;
        const msf = seismic.magnitude !== '' && magnitude >= 5 && magnitude <= 8.5
            ? Number(calcs.magnitudeCorrectionFactor(magnitude)) : null;
        const csr75 = csr !== null && Number.isFinite(csr) && msf > 0 ? csr / msf : null;

        const piCorrection = data.pi !== '' && Number.isFinite(Number(data.pi))
            ? Number(calcs.piCorrectionFactor(Number(data.pi))) : null;
        const allowable = data.fines !== '' && n60 !== null && piCorrection !== null && msf !== null
            ? Number(calcs.allowableStrengthRatio(Number(data.fines), n60, piCorrection, msf))
            : null;
        const fs = allowable !== null && csr > 0 && Number.isFinite(allowable) ? allowable / csr : null;
        return {
            stress, overburdenCorrection, rodCorrection, depthReduction, piCorrection,
            n60, csr, msf, csr75, allowable, fs
        };
    }

    getEstimatedStrain() {
        const calc = this.getCalculation();
        if (!calc || calc.n60 === null || calc.csr75 === null) return null;
        return estimateTokimatsuSeedStrain(calc.csr75, calc.n60);
    }

    // Select an existing row, or create a row for this sample. Always refresh
    // strainratio from the chart, then permit manual editing.
    handleSampleID(sampleid) {
        this.setState({ selectedSampleId: sampleid, activeStrainIndex: null, message: '' }, () => {
            if (!sampleid) return;
            const strain = this.getStrains();
            const existingIndex = strain.findIndex(row => row.sampleid === sampleid);
            const index = existingIndex >= 0 ? existingIndex : strain.length;
            this.setState({ activeStrainIndex: index }, () => {
                const estimate = this.getEstimatedStrain();
                const next = [...this.getStrains()];
                const previous = next[index] || { sampleid, toplayer: '', bottomlayer: '', strainratio: '' };
                next[index] = {
                    sampleid,
                    toplayer: previous.toplayer ?? '',
                    bottomlayer: previous.bottomlayer ?? '',
                    strainratio: estimate ? estimate.ratio.toFixed(5) : ''
                };
                this.updateSeismic({ strain: next });
                this.setState({
                    message: estimate
                        ? `Chart strain: ${estimate.percent.toFixed(2)}%. You can edit the value.`
                        : 'Outside the digitized chart limits; enter strain manually.'
                });
            });
        });
    }

    getSelectedStrain() {
        const index = this.state.activeStrainIndex;
        return index !== null ? this.getStrains()[index] : null;
    }

    handleStrainValue(field, value) {
        if (!['toplayer', 'bottomlayer', 'strainratio'].includes(field)) return;
        const index = this.state.activeStrainIndex;
        if (index === null || !this.state.selectedSampleId) return;
        const next = [...this.getStrains()];
        if (!next[index]) return;
        next[index] = { ...next[index], [field]: value };
        this.updateSeismic({ strain: next });
    }

    selectStrain(index) {
        const strain = this.getStrains()[index];
        if (!strain) return;
        this.setState({
            activeStrainIndex: index,
            selectedSampleId: strain.sampleid,
            message: ''
        });
    }

    removeStrain(index) {
        if (!window.confirm('Delete this settlement layer?')) return;
        const next = this.getStrains().filter((_, i) => i !== index);
        if (this.updateSeismic({ strain: next })) {
            this.setState({ activeStrainIndex: null, message: 'Layer deleted.' });
        }
    }

    calculateLayerSettlement(row) {
        if (!row || [row.strainratio, row.toplayer, row.bottomlayer].some(v => v === '' || v == null)) return null;
        const ratio = Number(row.strainratio);
        const top = Number(row.toplayer);
        const bottom = Number(row.bottomlayer);
        if (![ratio, top, bottom].every(Number.isFinite) ||
            ratio < 0 || ratio > 1 || top < 0 || bottom <= top) return null;
        return ratio * (bottom - top) * 12;
    }

    // Read-only report rows. No defaults here flow back into the seismic model.
    getOutputRows() {
        return this.getStrains().map(row => {
            const data = this.getSelectedBoringData(row.sampleid);
            const calc = data ? this.getCalculation(data) : null;
            return {
                ...row,
                label: this.getSampleLabel(row.sampleid),
                depth: data?.depth,
                spt: data?.spt,
                fines: data?.fines,
                calc,
                settlementInches: this.calculateLayerSettlement(row)
            };
        });
    }

    async handleSaveProject() {
        const { projectid } = this.props.match.params;
        const seismic = this.getSeismic();
        const payload = {
            projectid,
            seismic: {
                siteacceleration: seismic.siteacceleration,
                magnitude: seismic.magnitude,
                strain: this.getStrains().map(({ sampleid, toplayer, bottomlayer, strainratio }) => ({
                    sampleid, toplayer, bottomlayer, strainratio
                }))
            }
        };
        this.setState({ saving: true, message: 'Saving seismic data...' });
        try {
            const response = await SaveSeismic(payload);
            if (response?.success !== true || !response?.seismic) {
                throw new Error(response?.message || 'The server did not return saved seismic data.');
            }
            // API returns { projectid, seismic: { siteacceleration, magnitude, strain } }.
            // Refuse to store an accidental nested seismic.seismic wrapper in Redux.
            if (!Array.isArray(response.seismic.strain)) {
                throw new Error('Unexpected save response: seismic.strain is missing.');
            }
            this.updateSeismic({
                siteacceleration: response.seismic.siteacceleration,
                magnitude: response.seismic.magnitude,
                strain: response.seismic.strain.map(({ sampleid, toplayer, bottomlayer, strainratio }) => ({
                    sampleid, toplayer, bottomlayer, strainratio
                }))
            });
            this.setState({ message: response.message || 'Seismic saved successfully.' });
        } catch (error) {
            this.setState({ message: error.message || 'Save failed.' });
        } finally {
            this.setState({ saving: false });
        }
    }

    async handleDownloadLiquefaction() {
        const { projectid } = this.props.match.params;

        try {
            this.setState({
                message: 'Generating liquefaction report...'
            });

            await DownLoadLiquefaction(projectid);

            this.setState({
                message: 'Liquefaction report downloaded successfully.'
            });

        } catch (err) {
            this.setState({
                message: err.message || 'Could not download liquefaction report.'
            });
        }
    }

    render() {
        const project = this.getProject();
        const styles = MyStylesheet();
        const gfk = new GFK();
        const regularFont = gfk.getRegularFont.call(this);
        const headerFont = gfk.getHeaderFont.call(this);
        const saveprojecticon = gfk.getsaveprojecticon.call(this);
        const removeIcon = gfk.getremoveicon.call(this);
        const { engineerid, projectid } = this.props.match.params;
        if (!project) return <div style={styles.generalContainer}>Project Not Found</div>;

        const seismic = this.getSeismic();
        const boring = this.getSelectedBoringData();
        const calc = this.getCalculation();
        const active = this.getSelectedStrain();
        const strains = this.getStrains();
        const fmt = (value, digits = 3) =>
            value == null || !Number.isFinite(Number(value)) ? '—' : Number(value).toFixed(digits);
        const info = [
            ['Total overburden (psf)', calc?.stress?.overburden, 0],
            ['Effective stress (psf)', calc?.stress?.effective, 0],
            ['Overburden correction', calc?.overburdenCorrection],
            ['Rod length correction', calc?.rodCorrection],
            ['Depth reduction factor', calc?.depthReduction],
            ['PI correction factor', calc?.piCorrection],
            ['Corrected SPT (N₁)₆₀', calc?.n60, 0],
            ['Driving CSR', calc?.csr],
            ['M7.5 equivalent CSR', calc?.csr75],
            ['Allowable CRR', calc?.allowable],
            ['Liquefaction factor of safety', calc?.fs]
        ];
        return (
            <div style={{ ...styles.generalContainer }}>
                <div style={{ ...styles.generalContainer, ...styles.alignCenter }}>
                    <Link style={{ ...regularFont, ...styles.generalLink }} to={`/${engineerid}/projects/${projectid}`}>
                        /{project.projectnumber} - {project.title}
                    </Link>
                </div>
                <div style={{ ...styles.generalContainer, ...styles.alignCenter, ...styles.bottomMargin15 }}>
                    <span style={{ ...headerFont, ...styles.boldFont }}>Liquefaction Settlement Calculator</span>
                </div>

                <div style={{ ...styles.generalContainer, ...styles.alignCenter, ...styles.bottomMargin15 }}>
                    <button className={`generalButton`} style={{ width: '5em' }} onClick={() => { this.handleDownloadLiquefaction() }}>{clickToDownload()}  </button> <span style={{ ...regularFont, ...styles.generalFont }}>Click to Download</span>
                </div>

                <div style={{ ...styles.generalFlex, ...styles.bottomMargin15 }}>
                    {[
                        ['Site Acceleration (g)', 'siteacceleration'],
                        ['Magnitude', 'magnitude']
                    ].map(([label, field]) => (
                        <div key={field} style={{ ...styles.flex1 }}>
                            <div style={styles.generalContainer}><span style={regularFont}>{label}</span></div>
                            <input style={{ ...regularFont, ...styles.generalField }}
                                type="text" value={seismic[field] ?? ''}
                                onChange={event => this.updateSeismic({ [field]: event.target.value })} />
                        </div>
                    ))}
                </div>
                <div style={{ ...styles.generalContainer, ...styles.bottomMargin15, ...styles.alignCenter }}>
                    <select style={{ ...regularFont, ...styles.mediumWidth }}
                        value={this.state.selectedSampleId}
                        onChange={event => this.handleSampleID(event.target.value)}>
                        <option value="">Select A Boring Sample</option>
                        {this.getProjectSamples()}
                    </select>
                </div>

                <div style={{ ...styles.generalFlex, ...styles.bottomMargin15 }}>
                    <div style={{ ...styles.flex1 }}>
                        <div style={styles.generalContainer}>
                            <span style={{ ...regularFont, ...styles.boldFont }}>Selected Boring Sample</span>
                        </div>
                        {[
                            ['Depth', boring?.depth, 'ft'],
                            ['SPT', boring?.spt, ''],
                            ['Fines', boring?.fines, '%'],
                            ['PI', boring?.pi, '']
                        ].map(([label, value, suffix]) => (
                            <div key={label} style={{ ...styles.generalContainer, ...styles.bottomMargin15 }}>
                                <span style={regularFont}>
                                    {label}: {value === '' || value == null ? '—' : `${value}${suffix ? ' ' + suffix : ''}`}
                                </span>
                            </div>
                        ))}
                        {info.map(([label, value, digits]) => (
                            <div key={label} style={{ ...styles.generalContainer, ...styles.bottomMargin15 }}>
                                <span style={regularFont}>{label}: {fmt(value, digits ?? 3)}</span>
                            </div>
                        ))}
                    </div>

                    <div style={{ ...styles.flex1 }}>
                        <div style={styles.generalContainer}>
                            <span style={{ ...regularFont, ...styles.boldFont }}>Settlement Layer</span>
                        </div>
                        {[
                            ['Volumetric Strain Ratio (decimal)', 'strainratio'],
                            ['Top Depth (ft)', 'toplayer'],
                            ['Bottom Depth (ft)', 'bottomlayer']
                        ].map(([label, field]) => (
                            <div key={field} style={{ ...styles.generalContainer, ...styles.bottomMargin15 }}>
                                <div style={styles.generalContainer}><span style={regularFont}>{label}</span></div>
                                <input type="text" style={{ ...regularFont, ...styles.generalField }}
                                    disabled={!active} value={active?.[field] ?? ''}
                                    onChange={event => this.handleStrainValue(field, event.target.value)} />
                            </div>
                        ))}
                        <div style={{ ...styles.generalContainer, ...styles.bottomMargin15 }}>
                            <button type="button" style={{ ...styles.generalButton, ...saveprojecticon }}
                                disabled={this.state.saving}
                                onClick={() => this.handleSaveProject()}>
                                {saveLayers()}
                            </button>
                        </div>
                        <div style={styles.generalContainer}><span style={regularFont}>{this.state.message}</span></div>
                        {strains.map((row, i) => {
                            const settlement = this.calculateLayerSettlement(row);
                            return (
                                <div key={i} style={{ ...styles.generalFlex, ...styles.generalFont, ...styles.bottomMargin15 }}>
                                    <div style={{
                                        ...styles.flex5,
                                        ...(i === this.state.activeStrainIndex ? styles.activefieldreport : {})
                                    }}
                                        onClick={() => this.selectStrain(i)}>
                                        <span style={{ ...regularFont, cursor: 'pointer' }}>
                                            {this.getSampleLabel(row.sampleid)} | Top: {row.toplayer || '—'} ft |
                                            Bottom: {row.bottomlayer || '—'} ft |
                                            Strain: {row.strainratio || '—'} |
                                            Settlement: {settlement === null ? '—' : settlement.toFixed(2) + ' in'}
                                        </span>
                                    </div>
                                    <div style={{ ...styles.flex1 }}>
                                        <button type="button" style={{ ...styles.generalButton, ...removeIcon }}
                                            onClick={() => this.removeStrain(i)}>
                                            {removeIconSmall()}
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
                <TokimatsuSeedChart n160={calc?.n60} csr75={calc?.csr75} />
                <LiquefactionOutputTables rows={this.getOutputRows()}
                    acceleration={seismic.siteacceleration} magnitude={seismic.magnitude} />
            </div>
        );
    }
}

function mapStateToProps(state) {
    return { projects: state.projects };
}

export default connect(mapStateToProps, actions)(Seismic);
