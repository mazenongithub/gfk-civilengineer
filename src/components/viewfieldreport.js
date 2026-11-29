import React, { Component } from 'react';
import * as actions from './actions';
import { connect } from 'react-redux';
import { Link } from 'react-router-dom';

import GFK from './gfk';

import { DownloadFieldReport } from './actions/api';

import './viewfieldreport.css';

// ============================================
// DATE FORMATTING
// ============================================

const displayDate = value => {

    if (!value) return 'Date not set';

    const source = value instanceof Date
        ? value.toISOString()
        : String(value);

    const match =
        /^(\d{4})-(\d{2})-(\d{2})/.exec(source);

    return match
        ? `${match[2]}/${match[3]}/${match[1]}`
        : source;
};

// ============================================
// NUMBER FORMATTING
// ============================================

const formatNumber = (
    value,
    decimals = 1
) => {

    if (
        value === null ||
        value === undefined ||
        value === ''
    ) {
        return '—';
    }

    const number = Number(value);

    if (!Number.isFinite(number)) {
        return '—';
    }

    return number.toFixed(decimals);
};

// ============================================
// VIEW FIELD REPORT
// ============================================

class ViewFieldReport extends Component {

    constructor(props) {

        super(props);

        this.state = {
            width: window.innerWidth,
            height: window.innerHeight,
            downloadingReport: false
        };

        this.updateWindowDimensions =
            this.updateWindowDimensions.bind(this);
    }

    // ========================================
    // COMPONENT LIFECYCLE
    // ========================================

    componentDidMount() {

        window.addEventListener(
            'resize',
            this.updateWindowDimensions
        );

        this.updateWindowDimensions();
    }

    componentWillUnmount() {

        window.removeEventListener(
            'resize',
            this.updateWindowDimensions
        );
    }

    updateWindowDimensions() {

        this.setState({
            width: window.innerWidth,
            height: window.innerHeight
        });
    }

    // ========================================
    // FIELD REPORT GETTERS
    // ========================================

    getFieldReport() {

        const gfk = new GFK();

        const {
            projectid,
            fieldid
        } = this.props.match.params;

        return gfk.getfieldreportbyid.call(
            this,
            projectid,
            fieldid
        ) || null;
    }

    getReport() {

        return this.getFieldReport();
    }

    compactionReport() {

        const report = this.getFieldReport();

        return Array.isArray(
            report?.compactiontests
        )
            ? report
            : false;
    }

    // ========================================
    // COMPACTION TESTS
    // ========================================

    getCompactionTests() {

        const gfk = new GFK();

        const {
            projectid,
            fieldid
        } = this.props.match.params;

        const tests =
            gfk.getcompactiontestsbyfieldid.call(
                this,
                projectid,
                fieldid
            );

        if (!Array.isArray(tests)) {
            return [];
        }

        return [...tests].sort(
            (a, b) =>
                Number(a.testnum) -
                Number(b.testnum)
        );
    }

    // ========================================
    // COMPACTION CURVES
    // ========================================

    getCompactionCurves() {

        const gfk = new GFK();

        const { projectid } =
            this.props.match.params;

        if (!this.compactionReport()) {
            return [];
        }

        const curves =
            gfk.getcurves.call(
                this,
                projectid
            );

        if (!Array.isArray(curves)) {
            return [];
        }

        return [...curves].sort(
            (a, b) =>
                Number(a.curvenumber) -
                Number(b.curvenumber)
        );
    }

    getcurvenumber(curveid) {

        const gfk = new GFK();

        const { projectid } =
            this.props.match.params;

        return gfk.getcurvebyid.call(
            this,
            projectid,
            curveid
        )?.curvenumber || '';
    }

    // ========================================
    // COMPACTION CALCULATIONS
    // ========================================

    calculateCompaction(test, curve) {

        const wet =
            test.wetpcf != null &&
            test.wetpcf !== ''
                ? Number(test.wetpcf)
                : NaN;

        const water =
            test.moistpcf != null &&
            test.moistpcf !== ''
                ? Number(test.moistpcf)
                : NaN;

        const maxden =
            curve?.maxden != null &&
            curve.maxden !== ''
                ? Number(curve.maxden)
                : NaN;

        const validDensity =
            Number.isFinite(wet) &&
            Number.isFinite(water) &&
            wet > water;

        // Dry density = wet density - water density

        const dryden = validDensity
            ? wet - water
            : null;

        // Moisture content as percentage

        const moist =
            dryden !== null
                ? (water / dryden) * 100
                : null;

        // Relative compaction as percentage

        const relative =
            dryden !== null &&
            Number.isFinite(maxden) &&
            maxden > 0
                ? (dryden / maxden) * 100
                : null;

        return {
            dryden,
            moist,
            maxden: Number.isFinite(maxden)
                ? maxden
                : null,
            relative
        };
    }

    // ========================================
    // FIELD IMAGES
    // ========================================

    getfieldimages() {

        const gfk = new GFK();

        const {
            projectid,
            fieldid
        } = this.props.match.params;

        const images =
            gfk.getimagesbyfieldid.call(
                this,
                projectid,
                fieldid
            );

        return Array.isArray(images)
            ? images
            : [];
    }

    // ========================================
    // DOWNLOAD FIELD REPORT PDF
    // ========================================

    async downloadFieldReport() {

        const {
            projectid,
            fieldid
        } = this.props.match.params;

        let blobURL = null;

        try {

            this.setState({
                downloadingReport: true
            });

            const gfk = new GFK();

            const project =
                gfk.getProjectById.call(
                    this,
                    projectid
                );

            const report = this.getFieldReport();

            const pdfBlob =
                await DownloadFieldReport(
                    projectid,
                    fieldid
                );

            if (!(pdfBlob instanceof Blob)) {

                throw new Error(
                    'Invalid PDF response'
                );
            }

            blobURL =
                URL.createObjectURL(pdfBlob);

            const link =
                document.createElement('a');

            const reportDate =
                report?.datereport
                    ? String(
                        report.datereport
                    ).substring(0, 10)
                    : 'undated';

            const projectNumber =
                project?.projectnumber ||
                projectid;

            link.href = blobURL;

            link.download =
                `FieldReport-${projectNumber}-${reportDate}.pdf`;

            document.body.appendChild(link);

            link.click();

            document.body.removeChild(link);

        } catch (error) {

            console.error(
                'Error downloading field report:',
                error
            );

            alert(
                error?.message ||
                'Failed to download field report.'
            );

        } finally {

            if (blobURL) {

                setTimeout(() => {
                    URL.revokeObjectURL(
                        blobURL
                    );
                }, 1000);
            }

            this.setState({
                downloadingReport: false
            });
        }
    }

    // ========================================
    // SHOW COMPACTION CURVES
    // ========================================

    showcompactioncurves() {

        const curves =
            this.getCompactionCurves();

        if (!curves.length) {
            return null;
        }

        return (

            <div className="gfkv-table-scroll">

                <table className="gfkv-table">

                    <thead>

                        <tr>
                            <th>Curve No.</th>
                            <th>Description</th>
                            <th>Max. Density (pcf)</th>
                            <th>Opt. Moisture (%)</th>
                        </tr>

                    </thead>

                    <tbody>

                        {curves.map(curve => (

                            <tr key={curve.curveid}>

                                <td className="gfkv-number">
                                    {curve.curvenumber}
                                </td>

                                <td>
                                    {curve.description}
                                </td>

                                <td>
                                    {formatNumber(
                                        curve.maxden
                                    )}
                                </td>

                                <td>
                                    {formatNumber(
                                        curve.moist
                                    )}
                                </td>

                            </tr>

                        ))}

                    </tbody>

                </table>

            </div>
        );
    }

    // ========================================
    // SHOW FIELD DENSITY TESTS
    // ========================================

    showCompactionTests() {

        const tests =
            this.getCompactionTests();

        const curves =
            this.getCompactionCurves();

        if (!tests.length) {
            return null;
        }

        return (

            <div className="gfkv-table-scroll">

                <table
                    className="gfkv-table gfkv-test-table"
                >

                    <thead>

                        <tr>
                            <th>Test</th>
                            <th>Elevation</th>
                            <th>Location</th>
                            <th>Wet (pcf)</th>
                            <th>Water (pcf)</th>
                            <th>Dry (pcf)</th>
                            <th>Moisture (%)</th>
                            <th>Max (pcf)</th>
                            <th>Relative (%)</th>
                            <th>Curve</th>
                        </tr>

                    </thead>

                    <tbody>

                        {tests.map(test => {

                            const curve = curves.find(
                                item =>
                                    item.curveid ===
                                    test.curveid
                            );

                            const results =
                                this.calculateCompaction(
                                    test,
                                    curve
                                );

                            return (

                                <tr key={test.testid}>

                                    <td className="gfkv-number">
                                        {test.testnum}
                                    </td>

                                    <td>
                                        {test.elevation}
                                    </td>

                                    <td>
                                        {test.location}
                                    </td>

                                    <td>
                                        {formatNumber(
                                            test.wetpcf
                                        )}
                                    </td>

                                    <td>
                                        {formatNumber(
                                            test.moistpcf
                                        )}
                                    </td>

                                    <td>
                                        {formatNumber(
                                            results.dryden
                                        )}
                                    </td>

                                    <td>
                                        {formatNumber(
                                            results.moist
                                        )}
                                    </td>

                                    <td>
                                        {formatNumber(
                                            results.maxden
                                        )}
                                    </td>

                                    <td>
                                        {formatNumber(
                                            results.relative,
                                            0
                                        )}
                                    </td>

                                    <td>
                                        {curve?.curvenumber ||
                                            '—'}
                                    </td>

                                </tr>

                            );
                        })}

                    </tbody>

                </table>

            </div>
        );
    }

    // ========================================
    // SHOW FIELD PHOTOGRAPHS
    // ========================================

    showfieldimages() {

        const {
            projectid,
            fieldid
        } = this.props.match.params;

        const images =
            this.getfieldimages();

        if (!images.length) {

            return (

                <p className="gfkv-empty">
                    No photographs attached to this report.
                </p>

            );
        }

        return (

            <div className="gfkv-photo-grid">

                {images.map((image, index) => {

                    const src =
                        `${process.env.REACT_APP_SERVER_API}` +
                        `/gfk/${encodeURIComponent(projectid)}` +
                        `/fieldimages/${encodeURIComponent(fieldid)}` +
                        `/${encodeURIComponent(image.imageid)}` +
                        `?v=${encodeURIComponent(image.image || '')}`;

                    return (

                        <figure
                            className="gfkv-photo"
                            key={image.imageid}
                        >

                            <a
                                href={src}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Open full-size photograph"
                            >

                                <img
                                    src={src}
                                    alt={
                                        image.caption ||
                                        `Field photograph ${index + 1}`
                                    }
                                    loading="lazy"
                                />

                            </a>

                            <figcaption>

                                <span className="gfkv-photo-number">
                                    Photo {index + 1}
                                </span>

                                <span>
                                    {image.caption ||
                                        'Field photograph'}
                                </span>

                            </figcaption>

                        </figure>

                    );
                })}

            </div>
        );
    }

    // ========================================
    // RENDER
    // ========================================

    render() {

        const gfk = new GFK();

        const {
            engineerid,
            projectid,
            fieldid
        } = this.props.match.params;

        const project =
            gfk.getProjectById.call(
                this,
                projectid
            );

        const report =
            this.getFieldReport();

        const editorUrl =
            `/${engineerid}/projects/${projectid}/fieldreports`;

        // ------------------------------------
        // MISSING DATA
        // ------------------------------------

        if (!project || !report) {

            return (

                <div className="gfkv-page">

                    <div className="gfkv-shell gfkv-empty-state">

                        <h1>
                            {!project
                                ? 'Project not found'
                                : 'Field report not found'}
                        </h1>

                        <Link to={editorUrl}>
                            Back to Field Reports
                        </Link>

                    </div>

                </div>

            );
        }

        const tests =
            this.getCompactionTests();

        const curves =
            this.getCompactionCurves();

        const photos =
            this.getfieldimages();

        return (

            <div className="gfkv-page">

                <div className="gfkv-shell">

                    {/* ====================================
                        BREADCRUMBS
                    ==================================== */}

                    <nav
                        className="gfkv-breadcrumbs"
                        aria-label="Breadcrumb"
                    >

                        <Link to={`/${engineerid}/projects`}>
                            Projects
                        </Link>

                        <span>/</span>

                        <Link
                            to={`/${engineerid}/projects/${projectid}`}
                        >
                            {project.projectnumber || 'Project'}
                        </Link>

                        <span>/</span>

                        <Link to={editorUrl}>
                            Field Reports
                        </Link>

                        <span>/</span>

                        <span>
                            {displayDate(
                                report.datereport
                            )}
                        </span>

                    </nav>

                    {/* ====================================
                        REPORT HEADER
                    ==================================== */}

                    <header className="gfkv-header">

                        <div>

                            <div className="gfkv-eyebrow">
                                GFK · Field Documentation
                            </div>

                            <h1>
                                Field Observation Report
                            </h1>

                            <p>

                                {project.title || 'Project'}

                                {project.projectaddress
                                    ? ` · ${project.projectaddress}`
                                    : ''}

                                {project.projectcity
                                    ? `, ${project.projectcity}`
                                    : ''}

                            </p>

                        </div>

                        <div className="gfkv-actions">

                            <Link
                                className="gfkv-edit"
                                to={editorUrl}
                            >
                                Edit reports
                            </Link>

                            <button
                                type="button"
                                className="gfkv-print"
                                onClick={() => window.print()}
                            >
                                Print report
                            </button>

                            <button
                                type="button"
                                className="gfkv-print"
                                disabled={
                                    this.state.downloadingReport
                                }
                                onClick={() =>
                                    this.downloadFieldReport()
                                }
                            >

                                {this.state.downloadingReport
                                    ? 'Generating PDF...'
                                    : 'Download PDF'}

                            </button>

                        </div>

                    </header>

                    {/* ====================================
                        REPORT SUMMARY
                    ==================================== */}

                    <section className="gfkv-summary">

                        <div>

                            <span>Report date</span>

                            <strong>
                                {displayDate(
                                    report.datereport
                                )}
                            </strong>

                        </div>

                        <div>

                            <span>Project number</span>

                            <strong>
                                {project.projectnumber || '—'}
                            </strong>

                        </div>

                        <div>

                            <span>Compaction tests</span>

                            <strong>
                                {tests.length}
                            </strong>

                        </div>

                        <div>

                            <span>Photographs</span>

                            <strong>
                                {photos.length}
                            </strong>

                        </div>

                    </section>

                    {/* ====================================
                        FIELD OBSERVATIONS
                    ==================================== */}

                    <section className="gfkv-card">

                        <div className="gfkv-section-title">

                            <div>

                                <span>
                                    01 / FIELD NOTES
                                </span>

                                <h2>
                                    Observations
                                </h2>

                            </div>

                        </div>

                        <div className="gfkv-observations">

                            {report.content ||
                                'No observations recorded.'}

                        </div>

                    </section>

                    {/* ====================================
                        COMPACTION TESTING
                    ==================================== */}

                    {tests.length > 0 && (

                        <section className="gfkv-card">

                            <div className="gfkv-section-title">

                                <div>

                                    <span>
                                        02 / FIELD TESTING
                                    </span>

                                    <h2>
                                        Compaction Testing
                                    </h2>

                                </div>

                                <span className="gfkv-count">
                                    {tests.length} tests
                                </span>

                            </div>

                            {/* COMPACTION CURVES FIRST */}

                            {curves.length > 0 && (

                                <div className="gfkv-subsection">

                                    <h3>
                                        Compaction Curves
                                    </h3>

                                    {this.showcompactioncurves()}

                                </div>

                            )}

                            {/* FIELD DENSITY TESTS SECOND */}

                            <div className="gfkv-subsection">

                                <h3>
                                    Field Density Tests
                                </h3>

                                {this.showCompactionTests()}

                            </div>

                        </section>

                    )}

                    {/* ====================================
                        FIELD PHOTOGRAPHS
                    ==================================== */}

                    <section className="gfkv-card">

                        <div className="gfkv-section-title">

                            <div>

                                <span>
                                    03 / DOCUMENTATION
                                </span>

                                <h2>
                                    Field Photographs
                                </h2>

                            </div>

                            <span className="gfkv-count">
                                {photos.length} photos
                            </span>

                        </div>

                        {this.showfieldimages()}

                    </section>

                    {/* ====================================
                        FOOTER
                    ==================================== */}

                    <footer className="gfkv-footer">

                        GFK · CivilEngineer.io

                        <span>

                            Field Report ·{' '}

                            {displayDate(
                                report.datereport
                            )}

                        </span>

                    </footer>

                </div>

            </div>

        );
    }
}

// ============================================
// REDUX
// ============================================

function mapStateToProps(state) {

    return {
        myuser: state.myuser,
        projects: state.projects,
        company: state.company
    };
}

export default connect(
    mapStateToProps,
    actions
)(ViewFieldReport);