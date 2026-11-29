
import React, { Component } from 'react';
import * as actions from './actions';
import { connect } from 'react-redux';
import { Link } from 'react-router-dom';
import GFK from './gfk';
import CompactionTable from './compactiontable';
import './viewfieldreport.css';
import { MyStylesheet } from './styles';
import { clickToDownload } from './svg';
import { DownloadFieldReport } from './actions/api';

const displayDate = (value) => {
    if (!value) return 'Date not set';

    const source = value instanceof Date
        ? value.toISOString()
        : String(value);

    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(source);

    return match
        ? `${match[2]}/${match[3]}/${match[1]}`
        : source;
};

class ViewFieldReport extends Component {

        constructor(props) {
        super(props);
        this.state = { render: '', width: 0, height: 0 }
        this.updateWindowDimensions = this.updateWindowDimensions.bind(this)
    }
    componentDidMount() {
        window.addEventListener('resize', this.updateWindowDimensions);
        this.updateWindowDimensions();

    }
    componentWillUnmount() {
        window.removeEventListener('resize', this.updateWindowDimensions);
    }
    updateWindowDimensions() {
        this.setState({ width: window.innerWidth, height: window.innerHeight });
    }

    getFieldReport() {
        const gfk = new GFK();
        const { projectid, fieldid } = this.props.match.params;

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

        return Array.isArray(report?.compactiontests)
            ? report
            : false;
    }

    getCompactionTests() {
        const gfk = new GFK();
        const { projectid, fieldid } = this.props.match.params;

        const tests = gfk.getcompactiontestsbyfieldid.call(
            this,
            projectid,
            fieldid
        );

        return Array.isArray(tests)
            ? [...tests].sort(
                (a, b) => Number(a.testnum) - Number(b.testnum)
            )
            : [];
    }

    getCompactionCurves() {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;

        if (!this.compactionReport()) return [];

        const curves = gfk.getcurves.call(this, projectid);

        return Array.isArray(curves)
            ? [...curves].sort(
                (a, b) =>
                    Number(a.curvenumber) - Number(b.curvenumber)
            )
            : [];
    }

    getcurvenumber(curveid) {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;

        return gfk.getcurvebyid.call(
            this,
            projectid,
            curveid
        )?.curvenumber || '';
    }


async downloadFieldReport() {
    const { projectid, fieldid } = this.props.match.params;

    let blobURL = null;

    try {
        this.setState({ downloadingReport: true });

        const gfk = new GFK();

        const project = gfk.getProjectById.call(
            this,
            projectid
        );

        const report = this.getFieldReport();

        const pdfBlob = await DownloadFieldReport(
            projectid,
            fieldid
        );

        if (!(pdfBlob instanceof Blob)) {
            throw new Error('Invalid PDF response');
        }

        blobURL = URL.createObjectURL(pdfBlob);

        const link = document.createElement('a');

        const reportDate = report?.datereport
            ? String(report.datereport).substring(0, 10)
            : 'undated';

        const projectNumber =
            project?.projectnumber || projectid;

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
                URL.revokeObjectURL(blobURL);
            }, 1000);
        }

        this.setState({ downloadingReport: false });
    }
}


    getfieldimages() {
        const gfk = new GFK();
        const { projectid, fieldid } = this.props.match.params;

        return gfk.getimagesbyfieldid.call(
            this,
            projectid,
            fieldid
        ) || [];
    }

    showcompactioncurves() {
        const curves = this.getCompactionCurves();

        if (
            !this.getCompactionTests().length ||
            !curves.length
        ) {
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

                                <td>{curve.description}</td>
                                <td>{curve.maxden}</td>
                                <td>{curve.moist}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    showCompactionTests() {
        const tests = this.getCompactionTests();

        if (!tests.length) return null;

        return (
            <div className="gfkv-table-scroll">
                <table className="gfkv-table gfkv-test-table">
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
                        {tests.map(test => (
                            <tr key={test.testid}>
                                <td className="gfkv-number">
                                    {test.testnum}
                                </td>

                                <td>{test.elevation}</td>
                                <td>{test.location}</td>
                                <td>{test.wetpcf}</td>
                                <td>{test.moistpcf}</td>
                                <td>{test.dryden ?? '—'}</td>
                                <td>{test.moist ?? '—'}</td>
                                <td>{test.maxden ?? '—'}</td>
                                <td>{test.relative ?? '—'}</td>

                                <td>
                                    {this.getcurvenumber(test.curveid)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    }

    showfieldimages() {
        const { projectid, fieldid } = this.props.match.params;

        const images = this.getfieldimages();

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
                                    {image.caption || 'Field photograph'}
                                </span>
                            </figcaption>
                        </figure>
                    );
                })}
            </div>
        );
    }

    render() {
        const gfk = new GFK();
        const styles = MyStylesheet();
        const regularFont = gfk.getRegularFont.call(this)

        const {
            engineerid,
            projectid,
            fieldid
        } = this.props.match.params;

        const project = gfk.getProjectById.call(
            this,
            projectid
        );

        const report = this.getFieldReport();

        const editorUrl =
            `/${engineerid}/projects/${projectid}/fieldreports`;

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

        const tests = this.getCompactionTests();
        const photos = this.getfieldimages();

        const compactiontable = new CompactionTable();

        return (
            <div className="gfkv-page">
                <div className="gfkv-shell">

                    {/* Breadcrumb navigation */}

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
                            {displayDate(report.datereport)}
                        </span>
                    </nav>

                    <div style={{ ...styles.generalContainer, ...styles.alignCenter, ...styles.bottomMargin15 }}>
                        <button className={`generalButton`} style={{ width:'5em' }} onClick={() => { this.downloadFieldReport() }}>{clickToDownload()}  </button> <span style={{ ...regularFont, ...styles.generalFont }}>Click to Download</span>
                    </div>

                    {/* Report header */}

                    <header className="gfkv-header">
                        <div>
                            <div className="gfkv-eyebrow">
                                GFK · Field Documentation
                            </div>

                            <h1>Field Observation Report</h1>

                            <p>
                                {project.title || 'Project'}

                                {project.address
                                    ? ` · ${project.address}`
                                    : ''}

                                {project.city
                                    ? `, ${project.city}`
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
                        </div>
                    </header>

                    {/* Report summary */}

                    <section className="gfkv-summary">
                        <div>
                            <span>Report date</span>

                            <strong>
                                {displayDate(report.datereport)}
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

                    {/* Field observations */}

                    <section className="gfkv-card">
                        <div className="gfkv-section-title">
                            <div>
                                <span>01 / FIELD NOTES</span>
                                <h2>Observations</h2>
                            </div>
                        </div>

                        <div className="gfkv-observations">
                            {report.content ||
                                'No observations recorded.'}
                        </div>
                    </section>

                    {/* Compaction testing */}

                    {tests.length > 0 && (
                        <section className="gfkv-card">
                            <div className="gfkv-section-title">
                                <div>
                                    <span>02 / FIELD TESTING</span>
                                    <h2>Compaction Tests</h2>
                                </div>

                                <span className="gfkv-count">
                                    {tests.length} tests
                                </span>
                            </div>

                            <div className="gfkv-legacy-table">
                                {compactiontable.showCompactionTable.call(this)
                                    || this.showCompactionTests()}
                            </div>

                            {this.getCompactionCurves().length > 0 && (
                                <div className="gfkv-subsection">
                                    <h3>Compaction Curves</h3>

                                    {this.showcompactioncurves()}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Field photographs */}

                    <section className="gfkv-card">
                        <div className="gfkv-section-title">
                            <div>
                                <span>03 / DOCUMENTATION</span>
                                <h2>Field Photographs</h2>
                            </div>

                            <span className="gfkv-count">
                                {photos.length} photos
                            </span>
                        </div>

                        {this.showfieldimages()}
                    </section>

                    {/* Footer */}

                    <footer className="gfkv-footer">
                        GFK · CivilEngineer.io

                        <span>
                            Field Report · {displayDate(report.datereport)}
                        </span>
                    </footer>

                </div>
            </div>
        );
    }
}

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
