import React, { Component } from 'react';
import * as actions from './actions';
import { connect } from 'react-redux';
import { MyStylesheet } from './styles'
import GFK from './gfk';
import DatePicker from './datepicker';
import CurveID from './curveid';
import { removeIconSmall, uploadImage } from './svg';
import { fieldReport, makeUTCStringCurrentTime, compactionTest, inputUTCStringForLaborID, sorttimesdesc, CreateImage } from './functions';
import { SaveFieldReports, UploadFieldImage, DeleteFieldImage } from './actions/api'
import { Link } from 'react-router-dom';
import MakeID from './makeids';
import CompactionTable from './compactiontable';
import './fieldreports.css';

// Field-report dates are calendar dates, not local timestamps.
// Reading the YYYY-MM-DD portion prevents UTC midnight from showing the prior day in California.
const reportDateLabel = (value) => {
    if (!value) return 'No date';
    const raw = value instanceof Date ? value.toISOString() : String(value);
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(raw);
    if (!match) return raw;
    return `${match[2]}/${match[3]}/${match[1]}`;
};

class FieldReports extends Component {
    constructor(props) {
        super(props);
        const today = new Date();
        const datereport = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'), String(today.getDate()).padStart(2, '0')].join('-');
        this.state = { render: '', width: 0, height: 0, datereport, activefieldid: false, projectnumber: '', projectid: '', content: '', activetestid: false, testnum: '', elevation: '', location: '', wetpcf: 0, moistpcf: 0, curveid: '', message: '', activeimageid: '', image: '', caption: '' }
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

    getprojectid() {
        const gfk = new GFK();
        if (this.state.activefieldid) {
            const { projectid } = this.props.match.params;
            const myproject = gfk.getProjectById.call(this, projectid);
            return (`ProjectID ${myproject.projectid} #${myproject.projectnumber} ${myproject.address} ${myproject.city}`)
        } else {
            return;
        }

    }

    getFieldReport() {
        const gfk = new GFK();
        const fieldid = this.state.activefieldid
        const { projectid } = this.props.match.params;
        const fieldreport = gfk.getfieldreportbyid.call(this, projectid, fieldid)
        return fieldreport;

    }
    // scope: 'report', 'test', or 'image'. Draft values live in local state.
    getValue(scope, property) {
        const report = this.state.activefieldid ? this.getFieldReport() : null;
        let item = null;
        if (scope === 'report') item = report;
        if (scope === 'test' && report && this.state.activetestid) {
            item = (report.compactiontests || []).find(t => t.testid === this.state.activetestid);
        }
        if (scope === 'image' && report && this.state.activeimageid) {
            item = (report.images || []).find(i => i.imageid === this.state.activeimageid);
        }
        return item?.[property] ?? this.state[property] ?? '';
    }

    setValue(scope, property, value) {
        const allowed = {
            report: ['datereport', 'content'],
            test: ['testnum', 'elevation', 'location', 'wetpcf', 'moistpcf', 'curveid'],
            image: ['caption']
        };
        if (!allowed[scope]?.includes(property)) return;

        const { projectid } = this.props.match.params;
        const projects = this.props.projects;
        const i = Array.isArray(projects)
            ? projects.findIndex(p => p.projectid === projectid)
            : -1;

        if (scope === 'report' && !this.state.activefieldid) {
            if (property !== 'content') {
                this.setState({ [property]: value });
                return;
            }
            if (i < 0) return;
            const makeid = new MakeID();
            const fieldid = makeid.fieldID.call(this);
            const newReport = fieldReport(fieldid, this.state.datereport, value, 'mazen');
            const updated = projects.map((p, index) => index === i
                ? { ...p, fieldreports: [...(p.fieldreports || []), newReport] }
                : p);
            this.props.reduxProjects(updated);
            this.setState({ activefieldid: fieldid });
            return;
        }

        if (i < 0 || !this.state.activefieldid) return;
        const reports = projects[i].fieldreports || [];
        const j = reports.findIndex(r => r.fieldid === this.state.activefieldid);
        if (j < 0) return;
        const report = reports[j];
        let newReport;
        let activeId = null;
        let activeKey = null;

        if (scope === 'report') {
            newReport = { ...report, [property]: value };
        } else if (scope === 'test') {
            const tests = report.compactiontests || [];
            const k = tests.findIndex(t => t.testid === this.state.activetestid);
            if (k >= 0) {
                newReport = {
                    ...report, compactiontests: tests.map((t, n) =>
                        n === k ? { ...t, [property]: value } : t)
                };
            } else {
                const makeid = new MakeID();
                activeId = makeid.compactionTest.call(this);
                activeKey = 'activetestid';
                const draft = {
                    testnum: this.state.testnum, elevation: this.state.elevation,
                    location: this.state.location, wetpcf: this.state.wetpcf,
                    moistpcf: this.state.moistpcf, curveid: this.state.curveid,
                    [property]: value
                };
                const newTest = compactionTest(activeId, makeUTCStringCurrentTime(),
                    draft.testnum, draft.elevation, draft.location, draft.wetpcf,
                    draft.moistpcf, draft.curveid, report.fieldid, '');
                newReport = { ...report, compactiontests: [...tests, newTest] };
            }
        } else {
            const images = report.images || [];
            const k = images.findIndex(image => image.imageid === this.state.activeimageid);
            if (k >= 0) {
                newReport = {
                    ...report, images: images.map((image, n) =>
                        n === k ? { ...image, [property]: value } : image)
                };
            } else {
                const makeid = new MakeID();
                activeId = makeid.imageID.call(this);
                activeKey = 'activeimageid';
                const newImage = CreateImage(activeId, this.state.image, value);
                newReport = { ...report, images: [...images, newImage] };
            }
        }

        const updatedReports = reports.map((r, index) => index === j ? newReport : r);
        const updatedProjects = projects.map((p, index) => index === i
            ? { ...p, fieldreports: updatedReports }
            : p);
        this.props.reduxProjects(updatedProjects);
        if (activeKey) this.setState({ [activeKey]: activeId });
    }

    compactiontestinput() {
        const styles = MyStylesheet();
        const gfk = new GFK();
        const regularFont = gfk.getRegularFont.call(this)
        const smallFont = gfk.getSmallFont.call(this);
        const projectid = this.props.match.params.projectid;
        const headerFont = gfk.getHeaderFont.call(this)
        const curves = gfk.getcurves.call(this, projectid) || [];
        if (this.state.activefieldid) {
            if (this.state.width > 1200) {

                return (
                    <div style={{ ...styles.generalFlex, ...styles.generalFont }}>
                        <div style={{ ...styles.flex1 }}>

                            <div style={{ ...styles.generalFlex, ...styles.bottomMargin15 }}>
                                <div style={{ ...styles.flex1, ...styles.generalFont, ...headerFont }}>Compaction Tests by Report</div>
                            </div>

                            <div style={{ ...styles.generalFlex, ...styles.generalFont }}>
                                <div style={{ ...styles.flex1, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Num</span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "testnum")}
                                        onChange={event => { this.setValue("test", "testnum", event.target.value) }} />
                                </div>
                                <div style={{ ...styles.flex1, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Elev </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "elevation")}
                                        onChange={event => { this.setValue("test", "elevation", event.target.value) }} />
                                </div>
                                <div style={{ ...styles.flex2, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Location  </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "location")}
                                        onChange={event => { this.setValue("test", "location", event.target.value) }}
                                    />
                                </div>
                                <div style={{ ...styles.flex1, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Wet Den P.C.F.  </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "wetpcf")}
                                        onChange={event => { this.setValue("test", "wetpcf", event.target.value) }}
                                    />
                                </div>
                                <div style={{ ...styles.flex1, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Water P.C.F. </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "moistpcf")}
                                        onChange={event => { this.setValue("test", "moistpcf", event.target.value) }}
                                    />
                                </div>
                                <div style={{ ...styles.flex2, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Curve </span>
                                    <CurveID
                                        projectid={projectid}
                                        curves={curves}
                                        value={this.getValue('test', 'curveid')}
                                        onChange={(value) => this.setValue('test', 'curveid', value)}
                                    />

                                </div>
                            </div>
                        </div>
                    </div>)
            } else {

                return (
                    <div style={{ ...styles.generalFlex, ...styles.generalFont }}>
                        <div style={{ ...styles.flex1 }}>

                            <div style={{ ...styles.generalFlex, ...styles.bottomMargin15 }}>
                                <div style={{ ...styles.flex1, ...styles.generalFont, ...headerFont }}>Compaction Tests by Report</div>
                            </div>

                            <div style={{ ...styles.generalFlex, ...styles.bottomMargin15 }}>
                                <div style={{ ...styles.flex1, ...styles.generalFont, ...regularFont, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Num </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "testnum")}
                                        onChange={event => { this.setValue("test", "testnum", event.target.value) }}
                                    />
                                </div>
                                <div style={{ ...styles.flex1, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Elev </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "elevation")}
                                        onChange={event => { this.setValue("test", "elevation", event.target.value) }}
                                    />
                                </div>
                                <div style={{ ...styles.flex2, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Location  </span><br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "location")}
                                        onChange={event => { this.setValue("test", "location", event.target.value) }}
                                    />
                                </div>
                            </div>


                            <div style={{ ...styles.generalFlex, ...styles.bottomMargin15 }}>
                                <div style={{ ...styles.flex1, ...styles.generalFont, ...regularFont, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Wet Den P.C.F. </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "wetpcf")}
                                        onChange={event => { this.setValue("test", "wetpcf", event.target.value) }} />
                                </div>
                                <div style={{ ...styles.flex1, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Water P.C.F. </span> <br />
                                    <input type="text" style={{ ...styles.generalField, ...styles.generalFont, ...regularFont }}
                                        value={this.getValue("test", "moistpcf")}
                                        onChange={event => { this.setValue("test", "moistpcf", event.target.value) }}
                                    />
                                </div>
                                <div style={{ ...styles.flex2, ...styles.addMargin }}>
                                    <span style={{ ...smallFont }}> Curve </span> <br />
                                    <CurveID
                                        projectid={projectid}
                                        curves={curves}
                                        value={this.getValue('test', 'curveid')}
                                        onChange={(value) => this.setValue('test', 'curveid', value)}
                                    />
                                </div>
                            </div>


                        </div>
                    </div>)
            }
        } else {
            return;
        }
    }
    showallreports() {
        let fieldid = false;
        if (this.state.activefieldid) {
            fieldid = this.state.activefieldid;
        }
        return (fieldid);

    }
    makereportactive(fieldid) {
        console.log(fieldid)
        const isActive = this.state.activefieldid === fieldid;

        const resetState = {
            testnum: '',
            elevation: '',
            location: '',
            wetpcf: 0,
            moistpcf: 0,
            curveid: '',
            message: '',
            image: '',
            caption: '',
            activetestid: false,
            activeimageid: false
        };

        this.setState({
            activefieldid: isActive ? false : fieldid,
            ...resetState
        });
    }

    removefieldreport(fieldid) {
        const gfk = new GFK();
        const projects = gfk.getProjects.call(this);
        if (!projects) return;

        const { projectid } = this.props.match.params;
        const project = gfk.getProjectById.call(this, projectid);
        if (!project) return;

        const i = gfk.getProjectKeyById.call(this, projectid);

        const report = gfk.getfieldreportbyid.call(this, projectid, fieldid);
        if (!report) return;

        // Confirm deletion
        if (!window.confirm(`Are you sure you want to delete report ${reportDateLabel(report.datereport)}?`)) {
            return;
        }

        const j = gfk.getfieldkeybyid.call(this, projectid, fieldid);

        // Remove the report
        projects[i].fieldreports.splice(j, 1);

        this.props.reduxProjects(projects);
        this.setState({ activefieldid: false });
    }

    showreportid(report) {
        const projectid = this.props.match.params.projectid;
        const isActive = this.state.activefieldid === report.fieldid;
        return (
            <div className={`gfk-report-row ${isActive ? 'is-active' : ''}`} key={report.fieldid}>
                <button type="button" className="gfk-report-select"
                    onClick={() => this.makereportactive(report.fieldid)}
                    aria-pressed={isActive}>
                    <span className="gfk-report-date">{reportDateLabel(report.datereport)}</span>
                    <span className="gfk-report-hint">{isActive ? 'Editing' : 'Select to edit'}</span>
                </button>
                <Link className="gfk-text-action" to={`/mazen/projects/${projectid}/fieldreports/${report.fieldid}`}>
                    View report
                </Link>
                <button type="button" className="gfk-icon-action gfk-danger"
                    aria-label={`Delete report ${reportDateLabel(report.datereport)}`}
                    onClick={() => this.removefieldreport(report.fieldid)}>
                    {removeIconSmall()}
                </button>
            </div>
        );
    }
    showotherreports() {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;

        const reports = gfk.getfieldreports.call(this, projectid) || [];
        if (!Array.isArray(reports)) return [];

        // Sort newest → oldest
        const sortedReports = [...reports].sort((a, b) =>
            sorttimesdesc(a.datereport, b.datereport)
        );

        // Map all reports to render
        return sortedReports.map(report => this.showreportid(report));
    }


    maketestactive(testid) {
        this.setState(prevState => ({
            activetestid: prevState.activetestid === testid ? false : testid
        }));
    }

    removetest(testid) {
        const gfk = new GFK();
        const projects = gfk.getProjects.call(this);
        if (!projects || !this.state.activefieldid) return;

        const { projectid } = this.props.match.params;
        const project = gfk.getProjectById.call(this, projectid);
        if (!project) return;

        const i = gfk.getProjectKeyById.call(this, projectid);
        const fieldid = this.state.activefieldid;
        const fieldreport = gfk.getfieldreportbyid.call(this, projectid, fieldid);
        if (!fieldreport) return;

        const j = gfk.getfieldkeybyid.call(this, projectid, fieldid);
        const test = gfk.getcompactiontestbyid.call(this, projectid, fieldid, testid);
        if (!test) return;

        if (!window.confirm(`Are you sure you want to delete test number ${test.testnum}?`)) return;

        const k = gfk.getcompactiontestkeybyid.call(this, projectid, fieldid, testid);

        projects[i].fieldreports[j].compactiontests.splice(k, 1);

        // Remove the compactiontests property if empty
        if (projects[i].fieldreports[j].compactiontests.length === 0) {
            delete projects[i].fieldreports[j].compactiontests;
        }

        this.props.reduxProjects(projects);
        this.setState({ activetestid: false });
    }

    showtest(test) {

        const gfk = new GFK();
        const regularFont = gfk.getRegularFont.call(this)
        const styles = MyStylesheet();
        const removeIcon = gfk.getremoveicon.call(this)
        const { projectid } = this.props.match.params;

        const activebackground = () => {
            if (this.state.activetestid === test.testid) {
                return (styles.activefieldreport)
            } else {
                return;
            }
        }
        const curve = gfk.getcurvebyid.call(this, projectid, test.curveid)
        const dryden = (test) => {
            const wet = Number(test?.wetpcf);
            const moist = Number(test?.moistpcf);

            if (isNaN(wet) || isNaN(moist)) {
                return 0; // or whatever default you prefer
            }

            return wet - moist;
        };

        const moist = (() => {
            const d = dryden(test);
            const m = Number(test?.moistpcf);

            if (!d || isNaN(d) || isNaN(m)) {
                return 0; // fallback value
            }

            return Number(((m / d) * 100).toFixed(1));
        })();

        const maxden = Number(curve.maxden)
        const relative = Math.round((dryden(test) / maxden) * 100)
        return (
            <div style={{ ...regularFont, ...styles.generalFont, ...styles.generalFlex, ...styles.bottomMargin15 }} key={test.testid}>
                <div style={{ ...styles.flex5, ...activebackground() }} onClick={() => { this.maketestactive(test.testid) }}>
                    {test.testnum} {test.elevation} {test.location} {test.wetpcf} {test.moistpcf} {dryden(test)} {moist}% {maxden} {relative} {curve.curvenumber}
                </div>
                <div style={{ ...styles.flex1 }}>
                    <button style={{ ...styles.generalButton, ...removeIcon }} onClick={() => { this.removetest(test.testid) }}> {removeIconSmall()}</button>
                </div>
            </div>
        )

    }

    showCompactionTable() {
        const gfk = new GFK();
        const compactiontable = new CompactionTable();

        if (!this.state.activefieldid) return [];

        const { projectid } = this.props.match.params;
        const fieldid = this.state.activefieldid;

        const fieldreport = gfk.getfieldreportbyid.call(this, projectid, fieldid);
        if (!fieldreport || !Array.isArray(fieldreport.compactiontests)) return [];

        return compactiontable.showCompactionTable.call(this)
    }

    showcompactiontests() {
        const gfk = new GFK();

        if (!this.state.activefieldid) return [];

        const { projectid } = this.props.match.params;
        const fieldid = this.state.activefieldid;

        const fieldreport = gfk.getfieldreportbyid.call(this, projectid, fieldid);
        if (!fieldreport || !Array.isArray(fieldreport.compactiontests)) return [];

        return fieldreport.compactiontests.map(test => this.showtest(test));
    }

    handleactiveids(response) {
        let message = "";
        if (response.hasOwnProperty("message")) {
            message = `${response.message} last updated ${inputUTCStringForLaborID(response.lastsaved)}`
        }

        if (this.state.activefieldid) {
            if (response.hasOwnProperty("reports")) {
                // eslint-disable-next-line
                response.reports.fieldreport.map(report => {
                    if (report.oldfieldid === this.state.activefieldid) {
                        let fieldid = report.fieldid;
                        this.setState({ activefieldid: fieldid })
                    }
                })
            }



            if (this.state.activetestid) {
                if (response.hasOwnProperty("compactiontests")) {
                    // eslint-disable-next-line
                    response.compactiontests.compactiontest.map(test => {
                        if (test.oldtestid === this.state.activetestid) {
                            this.setState({ activetestid: test.testid })
                        }
                    })
                }
            }

            if (this.state.activeimageid) {
                if (response.hasOwnProperty("images")) {
                    // eslint-disable-next-line
                    response.images.image.map(image => {
                        if (image.oldimageid === this.state.activeimageid) {
                            this.setState({ activeimageid: image.imageid })
                        }
                    })
                }
            }
            if (response.hasOwnProperty("message")) {
                this.setState({ message })
            }


        } else {
            if (response.hasOwnProperty("message")) {
                this.setState({ message })
            }
        }



    }

    async savereport() {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;

        const fieldreports = gfk.getfieldreports.call(this, projectid);

        if (!Array.isArray(fieldreports)) {
            this.setState({
                message: 'No field reports available to save'
            });
            return;
        }

        try {
            this.setState({
                message: 'Saving field reports...'
            });

            // Save reports to MongoDB
            const response = await SaveFieldReports(
                projectid,
                fieldreports
            );

            if (!response?.success) {
                throw new Error(
                    response?.message || 'Failed to save field reports'
                );
            }

            // Backend now returns the array directly
            const savedFieldReports = response.fieldreports;

            if (!Array.isArray(savedFieldReports)) {
                throw new Error(
                    'Server returned invalid field reports'
                );
            }

            // Update Redux without mutating existing state
            const projects = gfk.getProjects.call(this);

            if (!Array.isArray(projects)) {
                throw new Error('Projects not available');
            }

            const updatedProjects = projects.map(project => {
                if (project.projectid !== projectid) {
                    return project;
                }

                return {
                    ...project,
                    fieldreports: savedFieldReports
                };
            });

            this.props.reduxProjects(updatedProjects);

            this.setState({
                message:
                    response.message ||
                    'Field reports saved successfully'
            });

        } catch (error) {
            console.error('Error saving field reports:', error);

            this.setState({
                message:
                    error.message ||
                    'Could not save field reports'
            });
        }
    }

    makeimageactive(imageid) {
        this.setState(prevState => ({
            activeimageid: prevState.activeimageid === imageid ? false : imageid
        }));
    }




  async removeimage(imageid) {

    const gfk = new GFK();

    const { projectid } = this.props.match.params;

    const fieldid = this.state.activefieldid;

    if (!projectid || !fieldid || !imageid) {
        return;
    }

    // Prevent duplicate deletion requests.

    if (this.state.deletingImage) {
        return;
    }

    // ========================================
    // 1. FIND IMAGE
    // ========================================

    const image = gfk.getimagebyid.call(
        this,
        projectid,
        fieldid,
        imageid
    );

    if (!image) {
        return;
    }

    // ========================================
    // 2. CONFIRM DELETION
    // ========================================

    const confirmed = window.confirm(
        `Are you sure you want to delete this field image?\n\n` +
        `${image.caption || image.imageid}`
    );

    if (!confirmed) {
        return;
    }

    // ========================================
    // 3. CHECK WHETHER IMAGE WAS UPLOADED
    // ========================================

    const imageKey = String(
        image.image || ''
    ).trim();

    const hasUploadedImage =
        imageKey.length > 0;

    this.setState({
        deletingImage: true,
        message: 'Deleting field image...'
    });

    try {

        // ====================================
        // 4. IMAGE NOT UPLOADED
        // ====================================

        if (!hasUploadedImage) {

            const projects =
                gfk.getProjects.call(this);

            if (!Array.isArray(projects)) {
                throw new Error(
                    'Projects not available'
                );
            }

            // Remove the image record without
            // modifying other projects or reports.

            const updatedProjects = projects.map(
                project => {

                    if (
                        project.projectid !== projectid
                    ) {
                        return project;
                    }

                    const updatedFieldReports =
                        (project.fieldreports || []).map(
                            report => {

                                if (
                                    report.fieldid !== fieldid
                                ) {
                                    return report;
                                }

                                const updatedImages =
                                    (report.images || []).filter(
                                        item =>
                                            item.imageid !== imageid
                                    );

                                return {
                                    ...report,
                                    images: updatedImages
                                };
                            }
                        );

                    return {
                        ...project,
                        fieldreports: updatedFieldReports
                    };
                }
            );

            // Update Redux.

            this.props.reduxProjects(
                updatedProjects
            );

            this.setState({
                activeimageid: false,
                image: '',
                caption: '',
                message:
                    'Image record removed successfully'
            });

            return;
        }

        // ====================================
        // 5. UPLOADED IMAGE - BACKEND DELETE
        // ====================================

        const response =
            await DeleteFieldImage(
                projectid,
                fieldid,
                imageid
            );

        if (response?.success !== true) {

            throw new Error(
                response?.message ||
                'Image deletion failed'
            );
        }

        // ====================================
        // 6. VALIDATE SERVER RESPONSE
        // ====================================

        const updatedFieldReports =
            response.fieldreports;

        if (!Array.isArray(updatedFieldReports)) {

            throw new Error(
                'Server returned invalid field reports'
            );
        }

        // ====================================
        // 7. UPDATE REDUX
        // ====================================

        const projects =
            gfk.getProjects.call(this);

        if (!Array.isArray(projects)) {

            throw new Error(
                'Projects not available'
            );
        }

        const updatedProjects = projects.map(
            project => {

                if (
                    project.projectid !== projectid
                ) {
                    return project;
                }

                return {
                    ...project,
                    fieldreports: updatedFieldReports
                };
            }
        );

        this.props.reduxProjects(
            updatedProjects
        );

        // ====================================
        // 8. RESET SELECTED IMAGE
        // ====================================

        this.setState({
            activeimageid: false,
            image: '',
            caption: '',
            message:
                response.message ||
                'Field image deleted successfully'
        });

    } catch (error) {

        console.error(
            'Error deleting field image:',
            error
        );

        this.setState({
            message:
                error?.message ||
                'Could not delete field image'
        });

    } finally {

        this.setState({
            deletingImage: false
        });
    }
}


    async uploadimage() {
        const gfk = new GFK();

        const { projectid } = this.props.match.params;

        const {
            activefieldid: fieldid,
            activeimageid: imageid
        } = this.state;

        // Validate selected report and image.
        if (!projectid || !fieldid || !imageid) {
            this.setState({
                message: 'Please select a field report and image'
            });
            return;
        }

        // Get current field reports.
        const fieldreports = gfk.getfieldreports.call(
            this,
            projectid
        );

        if (!Array.isArray(fieldreports)) {
            this.setState({
                message: 'Field reports not available'
            });
            return;
        }

        // Get selected file.
        const fileInput = document.getElementById('field-image');
        const file = fileInput?.files?.[0];

        if (!file) {
            this.setState({
                message: 'Please select an image to upload'
            });
            return;
        }

        // Validate file size.
        const maxSize = 10 * 1024 * 1024;

        if (file.size > maxSize) {
            this.setState({
                message: 'Image must be smaller than 10 MB'
            });
            return;
        }

        // Validate file type.
        const allowedTypes = ['image/jpeg', 'image/png'];

        if (!allowedTypes.includes(file.type)) {
            this.setState({
                message: 'Only JPEG and PNG images are allowed'
            });
            return;
        }

        // Build FormData.
        const formData = new FormData();

        formData.append('fieldimage', file);
        formData.append('projectid', projectid);
        formData.append('fieldid', fieldid);
        formData.append('imageid', imageid);
        formData.append(
            'fieldreports',
            JSON.stringify(fieldreports)
        );

        try {
            this.setState({
                message: 'Uploading field image...'
            });

            // Upload to backend / Backblaze.
            const response = await UploadFieldImage(formData);

            if (response?.success !== true) {
                throw new Error(
                    response?.message || 'Image upload failed'
                );
            }

            // New API response: fieldreports is an array.
            const updatedFieldReports = response.fieldreports;

            if (!Array.isArray(updatedFieldReports)) {
                throw new Error(
                    'Server returned invalid field reports'
                );
            }

            // Update Redux immutably.
            const projects = gfk.getProjects.call(this);

            if (!Array.isArray(projects)) {
                throw new Error('Projects not available');
            }

            const updatedProjects = projects.map(project => {
                if (project.projectid !== projectid) {
                    return project;
                }

                return {
                    ...project,
                    fieldreports: updatedFieldReports
                };
            });

            this.props.reduxProjects(updatedProjects);

            // Reset file input after successful upload.
            if (fileInput) {
                fileInput.value = '';
            }

            this.setState({
                message:
                    response.message ||
                    'Field image uploaded successfully'
            });

        } catch (error) {
            console.error('Error uploading field image:', error);

            this.setState({
                message:
                    error?.message ||
                    String(error) ||
                    'Could not upload field image'
            });
        }
    }




    showimageuploader() {
        if (!this.state.activefieldid) return null;

        const gfk = new GFK();
        const styles = MyStylesheet();
        const regularFont = gfk.getRegularFont.call(this)
        const { projectid } = this.props.match.params;
        const { activefieldid, activeimageid } = this.state;

        const images = gfk.getimagesbyfieldid.call(
            this,
            projectid,
            activefieldid
        ) || [];

        const thumbphoto = gfk.getthumbimage.call(this);

        const uploadButtonStyle = {
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 56,
            height: 56,
            minWidth: 56,
            minHeight: 56,
            maxWidth: 'none',
            maxHeight: 'none',
            padding: 6,
            background: 'transparent',
            border: 'none',
            boxShadow: 'none',
            cursor: 'pointer'
        };

        return (
            <div className="gfk-image-uploader">

                {/* Upload controls */}
                <div className="gfk-image-upload-controls">

                    <div className="gfk-image-file-input">
                        <label htmlFor="field-image">
                            Select Field Image
                        </label>

                        <input
                            type="file"
                            id="field-image"
                            accept="image/*"
                        />
                    </div>

                    <button
                        type="button"
                        className="gfk-upload-button"
                        onClick={() => this.uploadimage()}
                        title="Upload Field Image"
                    >
                        {uploadImage()}
                    </button>

                </div>

                {/* Image caption */}
                <div className="gfk-image-caption">
                    <label htmlFor="field-image-caption">
                        Image Caption
                    </label>

                    <textarea
                        id="field-image-caption"
                        value={this.getValue('image', 'caption')}
                        onChange={(event) =>
                            this.setValue(
                                'image',
                                'caption',
                                event.target.value
                            )
                        }
                        className="gfk-observations"
                        placeholder="Describe the field photograph..."
                        rows={3}
                    />
                </div>

                {/* Uploaded images */}
                {images.length > 0 && (
                    <div className="gfk-image-list">

                        {images.map((image) => {
                            const isActive =
                                activeimageid === image.imageid;

                            return (
                                <div
                                    key={image.imageid}
                                    className={
                                        `gfk-image-item ${isActive ? 'active' : ''}`
                                    }
                                >
                                    <button
                                        type="button"
                                        className="gfk-image-select"
                                        onClick={() =>
                                            this.makeimageactive(image.imageid)
                                        }
                                        aria-pressed={isActive}
                                    >
                                        <img
                                            src={
                                                `${process.env.REACT_APP_SERVER_API}` +
                                                `/gfk/${encodeURIComponent(projectid)}` +
                                                `/fieldimages/${encodeURIComponent(activefieldid)}` +
                                                `/${encodeURIComponent(image.imageid)}` +
                                                `?v=${encodeURIComponent(image.image || '')}`
                                            }
                                            alt={image.caption || 'Field photograph'}
                                            className="gfk-field-thumbnail"
                                            loading="lazy"
                                        />

                                        <span className="gfk-image-details">
                                            <strong>
                                                {image.caption || 'Untitled Photo'}
                                            </strong>
                                        </span>
                                    </button>

                                    <button
                                        type="button"
                                        className="gfk-image-delete"
                                        onClick={() => this.removeimage(image.imageid)}
                                        title="Delete Field Image"
                                        aria-label="Delete Field Image"
                                    >
                                        {removeIconSmall()}
                                    </button>
                                </div>
                            );
                        })}

                    </div>
                )}
            </div>
        );
    }

    render() {
        const gfk = new GFK();
        const projectid = this.props.match.params.projectid;
        const myproject = gfk.getProjectById.call(this, projectid);
        const reports = gfk.getfieldreports.call(this, projectid) || [];
        return (
            <div className="gfk-field-page">
                <div className="gfk-field-shell">
                    <nav className="gfk-breadcrumbs" aria-label="Breadcrumb">
                        <Link to="/mazen/projects">Projects</Link>
                        <span>/</span>
                        <Link to={`/mazen/projects/${projectid}`}>{myproject?.projectnumber || 'Project'}</Link>
                        <span>/</span>
                        <span>Field Reports</span>
                    </nav>

                    <header className="gfk-field-header">
                        <div>
                            <div className="gfk-eyebrow">GFK · Field Documentation</div>
                            <h1>Field Reports</h1>
                            <p>{myproject?.title || 'Project'}{myproject?.address ? ` · ${myproject.address}` : ''}{myproject?.city ? `, ${myproject.city}` : ''}</p>
                        </div>
                        <button type="button" className="gfk-save-button" onClick={() => this.savereport()}>
                            Save Reports
                        </button>
                    </header>

                    {this.state.message && <div className="gfk-status" role="status">{this.state.message}</div>}

                    <div className="gfk-field-layout">
                        <main className="gfk-editor-column">
                            <section className="gfk-field-card">
                                <div className="gfk-section-head">
                                    <div>
                                        <h2>{this.state.activefieldid ? 'Edit Field Report' : 'New Field Report'}</h2>
                                        <p>Record the date and observations from the site visit.</p>
                                    </div>
                                    {this.state.activefieldid && (
                                        <button type="button" className="gfk-subtle-button" onClick={() => this.makereportactive(this.state.activefieldid)}>
                                            New report
                                        </button>
                                    )}
                                </div>
                                <div className="gfk-date-control">
                                    <DatePicker label="Report Date" value={this.getValue('report', 'datereport')}
                                        onChange={(date) => this.setValue('report', 'datereport', date)} />
                                </div>
                                <label className="gfk-field-label" htmlFor="gfk-report-content">Field observations</label>
                                <textarea id="gfk-report-content" className="gfk-observations"
                                    placeholder="Describe site conditions, work observed, testing performed, and recommendations…"
                                    value={this.getValue('report', 'content')}
                                    onChange={(event) => this.setValue('report', 'content', event.target.value)} />
                            </section>

                            {this.state.activefieldid && (
                                <>
                                    <section className="gfk-field-card">
                                        <div className="gfk-section-head">
                                            <div>
                                                <h2>Compaction Tests</h2>
                                                <p>Field density measurements and associated curves.</p>
                                            </div>
                                        </div>

                                        <div className="gfk-test-section">
                                            {this.compactiontestinput()}
                                        </div>

                                        <div className="gfk-test-list">
                                            {this.showcompactiontests()}
                                        </div>
                                    </section>
                                    <section className="gfk-field-card">
                                        <div className="gfk-section-head"><div><h2>Field Photos</h2><p>Add photographs and describe the site conditions shown.</p></div></div>
                                        {this.showimageuploader()}
                                    </section>
                                </>
                            )}
                        </main>
                        <aside className="gfk-field-card gfk-reports-panel">
                            <div className="gfk-section-head"><div><h2>Project Reports</h2><p>{reports.length} {reports.length === 1 ? 'report' : 'reports'} on file</p></div></div>
                            <div className="gfk-report-list">
                                {reports.length ? this.showotherreports() : <p className="gfk-empty">No field reports yet. Enter observations to create the first report.</p>}
                            </div>
                        </aside>
                    </div>
                </div>
            </div>
        );
    }
}
function mapStateToProps(state) {
    return {
        projects: state.projects
    }
}
export default connect(mapStateToProps, actions)(FieldReports);
