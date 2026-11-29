import React, { Component } from 'react';
import * as actions from './actions';
import { connect } from 'react-redux';
import { MyStylesheet } from './styles'
import GFK from './gfk';
import { Link } from 'react-router-dom';
import { LoadProject } from './actions/api';
import { Route, Switch } from 'react-router-dom';
import FieldReports from './fieldreports';
import Borings from './borings';
import Samples from './samples';
import Sieve from './sieve';
import Unconfined from './unconfined';
import Timesheet from './timesheet'
import ViewFieldReport from './viewfieldreport';
import LogDraft from './logdraft'
import LabSummary from './labsummary';
import PTSlab from './ptslab';
import Seismic from './seismic'
import SlopeStability from './slopestabilty'
import Compaction from './compaction'
import Invoice from './invoice';
import ClientID from './clientid';
import Schedule from './schedule'
import Proposal from './proposals'
import Reports from './reports';
import Report from './report';
import ViewReport from './viewreport'
import SDC from './sdc';
import Figures from './figures';
import CompactionTables from './compactiontables';
import ViewFigure from './viewfigure'


class ViewProject extends Component {

    constructor(props) {
        super(props);
        this.state = { render: '', width: 0, height: 0, project: null }
        this.updateWindowDimensions = this.updateWindowDimensions.bind(this)
    }

    async componentDidMount() {
        window.addEventListener('resize', this.updateWindowDimensions);
        this.updateWindowDimensions();

        const { projects } = this.props;

        // If projects are already loaded (e.g., navigated from Projects page)
        if (projects && projects.length > 0) {
            await this.loadProjectData();
        }


        const { engineerid, projectid } = this.props.match.params;
        const wsHost = `${process.env.REACT_APP_SERVER_API.replace(/^https?:\/\//, "")}`;
        //  const wsHost = '100.65.74.20:3002'
        const socket = new WebSocket(`wss://${wsHost}/${engineerid}/projects/${projectid}/websocketapi`)
        // const socket = new WebSocket(`wss://192.168.1.6:3001/test-ws`)
        //  const socket = new WebSocket(`wss://masterserver.civilengineer.io/test-ws`)
        socket.onopen = (evt) => {

            console.log("socket open ")
            const data = { type: "join", engineerid };
            socket.send(JSON.stringify(data));
            console.log("Project Web Socket Open", data)

        }

        socket.onmessage = (evt) => {
            console.log("message received");
            console.log("raw message:", evt.data);

            let msg;

            try {
                msg = JSON.parse(evt.data);
            } catch (err) {
                console.error("Invalid WebSocket message:", evt.data);
                return;
            }

            console.log("parsed message:", msg);

            const { projectid } = this.props.match.params;

            const gfk = new GFK();

            const projects = gfk.getProjects.call(this);
            const i = gfk.getProjectKeyById.call(this, projectid);

            if (i === null || i === undefined) {
                console.error("Project not found:", projectid);
                return;
            }

            switch (msg.type) {

                case "viewproject-client": {

                    const {
                        title,
                        sow,
                        projectcity,
                        projectaddress,
                        projectapn
                    } = msg.updatedProject;

                    const updatedProjects = [...projects];

                    updatedProjects[i] = {
                        ...updatedProjects[i],
                        title,
                        sow,
                        projectcity,
                        projectaddress,
                        projectapn
                    };

                    this.props.reduxProjects(updatedProjects);

                    this.setState({
                        render: "render"
                    });

                    break;
                }

                case "viewproposal-client": {

                    const {
                        proposalid,
                        approvedby,
                        dateapproved
                    } = msg.updatedProposal;

                    const proposal = gfk.getProposalByID.call(
                        this,
                        projectid,
                        proposalid
                    );

                    if (!proposal) {
                        console.error("Proposal not found:", proposalid);
                        break;
                    }

                    const j = gfk.getProposalIndexByID.call(
                        this,
                        projectid,
                        proposalid
                    );

                    if (j === null || j === undefined) {
                        console.error("Proposal index not found:", proposalid);
                        break;
                    }

                    const updatedProjects = [...projects];

                    updatedProjects[i] = {
                        ...updatedProjects[i],
                        schedule: {
                            ...updatedProjects[i].schedule,
                            proposals: [
                                ...updatedProjects[i].schedule.proposals
                            ]
                        }
                    };

                    updatedProjects[i].schedule.proposals[j] = {
                        ...updatedProjects[i].schedule.proposals[j],
                        approvedby,
                        dateapproved
                    };

                    this.props.reduxProjects(updatedProjects);

                    this.setState({
                        render: "render"
                    });

                    break;
                }

                case "invoicepayment-submitted": {

                    const {
                        invoiceid,
                        paymentstatus,
                        transactionid,
                        datepaid
                    } = msg.updatedInvoice;;

                    const paymentcost = msg.paymentcost;

                    const invoiceIndex =
                        gfk.getInvoiceIndexByID.call(
                            this,
                            projectid,
                            invoiceid
                        );

                    if (
                        invoiceIndex === null ||
                        invoiceIndex === undefined
                    ) {
                        console.error("Invoice not found:", invoiceid);
                        break;
                    }

                    const updatedProjects = [...projects];

                    updatedProjects[i] = {
                        ...updatedProjects[i],
                        timesheet: {
                            ...updatedProjects[i].timesheet,
                            costs: [
                                ...updatedProjects[i].timesheet.costs,
                                paymentcost
                            ],
                            invoices: [
                                ...updatedProjects[i].timesheet.invoices
                            ]
                        }
                    };

                    updatedProjects[i].timesheet.invoices[invoiceIndex] = {
                        ...updatedProjects[i].timesheet.invoices[invoiceIndex],
                        paymentstatus,
                        transactionid,
                        datepaid,
                        costs: [
                            ...updatedProjects[i].timesheet.invoices[invoiceIndex].costs,
                            paymentcost.costid
                        ]
                    };

                    this.props.reduxProjects(updatedProjects);

                    this.setState({
                        render: "render"
                    });

                    break;
                }
                default:
                    console.log("Unhandled WebSocket message type:", msg.type);
                    break;
            }
        };



        socket.onerror = (evt) => {
            console.log("SOMETHING WENT WRONG!");
            console.log(evt);
        };

        socket.onclose = (evt) => {
            console.log("WEB SOCKET HAS BEEN CLOSED!!!!");
        };

        this.socket = socket;




    }



    async componentDidUpdate(prevProps) {
        const prevProjects = Array.isArray(prevProps.projects)
            ? prevProps.projects
            : prevProps.projects?.projects || [];

        const currentProjects = Array.isArray(this.props.projects)
            ? this.props.projects
            : this.props.projects?.projects || [];

        // Debug what’s really happening
        // console.log("Prev projects:", prevProjects.length);
        //  console.log("Current projects:", currentProjects.length);

        // Run when projects just became available
        if (prevProjects.length === 0 && currentProjects.length > 0 && !this.state.project) {
            // console.log("✅ Detected projects loaded — calling loadProjectData()");
            await this.loadProjectData();
        }
    }


    componentWillUnmount() {
        window.removeEventListener('resize', this.updateWindowDimensions);
        if (this.socket) this.socket.close();
    }

    updateWindowDimensions() {
        this.setState({ width: window.innerWidth, height: window.innerHeight });
    }

    async loadProjectData() {
        const { match, projects, reduxProjects } = this.props;
        const projectid = match.params.projectid;

        try {
            const result = await LoadProject(projectid);
            console.log(result)
            if (!result) return;

            // Normalize projects list in case it’s wrapped in an object
            const allProjects = Array.isArray(projects)
                ? [...projects]
                : projects?.projects
                    ? [...projects.projects]
                    : [];

            // Find the project to update
            const index = allProjects.findIndex(p => p.projectid === projectid);
            if (index === -1) {
                console.warn(`⚠️ Project ${projectid} not found in store`);
                return;
            }

            // Attach borings (already sorted)
            allProjects[index] = {
                ...allProjects[index],
                borings: result.borings,
                fieldreports: result.fieldreports,
                compactioncurves: result.compactioncurves,
                seismic: result.seismic,
                ptslab: result.ptslab,
                slope: result.slope,
                timesheet: result.timesheet,
                schedule: result.schedule,
                reports: result.reports,
                SDC:result.SDC,
                figures:result.figures,
                tables:result.tables
            };

            // Update Redux store or local state
            if (reduxProjects) {
                reduxProjects(allProjects);
            }

            this.setState({
                project: allProjects[index],
                render: 'render',
            });

        } catch (err) {
            console.error("❌ Error loading project:", err);
        }
    }



    getProject() {
        const gfk = new GFK();
        const projectid = this.props.match.params.projectid;
        const project = gfk.getProjectById.call(this, projectid)
        if (project) {
            return project
        } else {
            return false;
        }
    }
    getProjectKey() {
        const gfk = new GFK();
        const projectid = this.props.match.params.projectid;
        const projectkey = gfk.getProjectKeyById.call(this, projectid)
        return projectkey;
    }



    getProjectProp(prop) {
        const gfk = new GFK();
        const { projectid } = this.props.match.params;

        if (!projectid) {
            return this.state[prop];
        }

        const project = gfk.getProjectById.call(this, projectid);

        return project ? project[prop] : ""
    }

    setProjectProp(prop, value) {
        const gfk = new GFK();
        let projects = gfk.getProjects.call(this) || [];
        const { projectid } = this.props.match.params;



        // --- Updating an existing project ---
        const project = gfk.getProjectById.call(this, projectid);
        if (!project) return;

        const projectIndex = gfk.getProjectKeyById.call(this, projectid);

        projects[projectIndex][prop] = value;

        // Push update to redux
        this.props.reduxProjects(projects);
        this.setState({ render: 'render' })
    }

    showViewProject() {
        const gfk = new GFK();
        const { engineerid, projectid } = this.props.match.params;
        const project = gfk.getProjectById.call(this, projectid);
        if (!project) return null;

        const font = gfk.getRegularFont.call(this);
        const base = `/${engineerid}/projects/${projectid}`;
        const ink = '#253653';
        const muted = '#66758b';
        const border = '#dce4ef';
        const accent = '#6A7EA6';

        const ui = {
            page: {
                ...font, color: ink, maxWidth: 1240, margin: '0 auto',
                padding: 'clamp(14px, 3vw, 36px)', boxSizing: 'border-box'
            },
            breadcrumb: {
                display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center',
                fontSize: 13, marginBottom: 20, color: muted
            },
            crumbLink: { color: accent, textDecoration: 'none', fontWeight: 600 },
            hero: {
                background: 'linear-gradient(120deg, #354d75 0%, #6A7EA6 100%)',
                borderRadius: 18, color: '#fff', padding: 'clamp(22px, 4vw, 34px)',
                marginBottom: 24, boxShadow: '0 12px 25px rgba(37,54,83,.12)'
            },
            eyebrow: {
                fontSize: 12, fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: 1.6, opacity: .78, marginBottom: 10
            },
            heroTitle: {
                fontSize: 'clamp(24px, 3vw, 34px)', lineHeight: 1.2,
                fontWeight: 750, margin: '0 0 12px'
            },
            heroMeta: { display: 'flex', flexWrap: 'wrap', gap: '8px 18px', fontSize: 14, opacity: .92 },
            card: {
                background: '#fff', border: `1px solid ${border}`,
                borderRadius: 16, padding: 'clamp(18px, 2.5vw, 26px)',
                boxShadow: '0 4px 16px rgba(37,54,83,.045)', marginBottom: 22
            },
            heading: { fontSize: 19, fontWeight: 750, margin: 0, color: ink },
            subtitle: { color: muted, fontSize: 13, margin: '7px 0 20px', lineHeight: 1.5 },
            fields: {
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                gap: '18px 20px'
            },
            fieldLabel: { display: 'block', fontSize: 12, fontWeight: 700, color: '#52627a', marginBottom: 7 },
            input: {
                width: '100%', minWidth: 0, boxSizing: 'border-box', border: `1px solid ${border}`,
                borderRadius: 9, padding: '12px 13px', fontSize: 15, color: ink,
                background: '#fbfcfe', fontFamily: 'inherit', outlineColor: accent
            },
            groupTitle: { color: ink, fontSize: 16, fontWeight: 750, margin: '0 0 13px' },
            moduleGrid: {
                display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 230px), 1fr))',
                gap: 12
            },
            module: {
                display: 'flex', gap: 12, alignItems: 'center', minHeight: 62,
                padding: '13px 15px', boxSizing: 'border-box', borderRadius: 12,
                background: '#f7f9fc', border: `1px solid ${border}`,
                color: ink, textDecoration: 'none', fontSize: 14, fontWeight: 650
            },
            icon: {
                display: 'inline-flex', width: 36, height: 36, flexShrink: 0,
                alignItems: 'center', justifyContent: 'center', borderRadius: 10,
                background: '#e7edf6', color: '#465f8c', fontSize: 18
            }
        };

        const field = (name, label, options = {}) => (
            <label key={name} style={options.wide ? { gridColumn: '1 / -1' } : {}}>
                <span style={ui.fieldLabel}>{label}</span>
                {options.multiline ? (
                    <textarea
                        style={{ ...ui.input, minHeight: 125, resize: 'vertical', lineHeight: 1.55 }}
                        value={this.getProjectProp(name) || ''}
                        onChange={e => this.setProjectProp(name, e.target.value)}
                    />
                ) : (
                    <input
                        type="text" style={ui.input}
                        value={this.getProjectProp(name) || ''}
                        onChange={e => this.setProjectProp(name, e.target.value)}
                    />
                )}
            </label>
        );

        const groups = [
            {
                title: 'Field & Laboratory',
                description: 'Collect field observations and manage subsurface test data.',
                links: [
                    ['Borings', 'borings', '◉'],
                    ['Field Reports', 'fieldreports', '▤'],
                    ['Lab Summary', 'labsummary', '⚗'],
                    ['Compaction', 'compaction', '▥'],
                    ['Compaction Tables', 'compactiontables', '▦']
                ]
            },
            {
                title: 'Engineering & Design',
                description: 'Analysis tools and project-specific design criteria.',
                links: [
                    ['Seismic', 'seismic', '◈'],
                    ['Seismic Design Criteria', 'sdc', '▧'],
                    ['Slope Stability', 'slopestability', '◢'],
                    ['PT Slab', 'ptslab', '▣']
                ]
            },
            {
                title: 'Documents & Deliverables',
                description: 'Prepare proposals, figures, and engineering reports.',
                links: [
                    ['Reports', 'reports', '▤'],
                    ['Figures', 'figures', '▧'],
                    ['Proposals', 'proposals', '✎']
                ]
            },
            {
                title: 'Project Administration',
                description: 'Track activities, time, scheduling, and billing.',
                links: [
                    ['Schedule', 'schedule', '▦'],
                    ['Timesheet', 'timesheet', '◷'],
                    ['Invoice', 'invoice', '$']
                ]
            }
        ];

        return (
            <main style={ui.page}>
                <nav aria-label="Breadcrumb" style={ui.breadcrumb}>
                    <Link to={`/${engineerid}/profile`} style={ui.crumbLink}>{engineerid}</Link>
                    <span>/</span>
                    <Link to={`/${engineerid}/projects`} style={ui.crumbLink}>Projects</Link>
                    <span>/</span>
                    <span>{project.projectnumber || 'Project'}</span>
                </nav>

                <header style={ui.hero}>
                    <div style={ui.eyebrow}>Project Overview</div>
                    <h1 style={ui.heroTitle}>{project.title || 'Untitled Project'}</h1>
                    <div style={ui.heroMeta}>
                        <span>#{project.projectnumber || '—'}</span>
                        {(project.projectaddress || project.projectcity) && (
                            <span>⌖ {[project.projectaddress, project.projectcity].filter(Boolean).join(', ')}</span>
                        )}
                        {project.projectapn && <span>APN: {project.projectapn}</span>}
                    </div>
                </header>

                <section style={ui.card}>
                    <h2 style={ui.heading}>Project Details</h2>
                    <p style={ui.subtitle}>Edit project information and client details below.</p>
                    <div style={{ marginBottom: 22 }}>{new ClientID().showClientID.call(this)}</div>
                    <div style={ui.fields}>
                        {field('projectnumber', 'Project Number')}
                        {field('title', 'Project Title', { wide: true })}
                        {field('projectaddress', 'Street Address')}
                        {field('projectcity', 'City')}
                        {field('projectapn', 'Assessor Parcel Number (APN)')}
                        {field('sow', 'Scope of Work', { wide: true, multiline: true })}
                    </div>
                </section>

                <section aria-label="Project modules">
                    <h2 style={{ ...ui.heading, margin: '4px 0 18px' }}>Project Workspace</h2>
                    {groups.map(group => (
                        <div key={group.title} style={ui.card}>
                            <h3 style={ui.groupTitle}>{group.title}</h3>
                            <p style={{ ...ui.subtitle, marginTop: 0 }}>{group.description}</p>
                            <div style={ui.moduleGrid}>
                                {group.links.map(([label, route, icon]) => (
                                    <Link key={route} to={`${base}/${route}`} style={ui.module}>
                                        <span aria-hidden="true" style={ui.icon}>{icon}</span>
                                        <span style={{ flex: 1 }}>{label}</span>
                                        <span aria-hidden="true" style={{ color: accent, fontSize: 19 }}>›</span>
                                    </Link>
                                ))}
                            </div>
                        </div>
                    ))}
                </section>
            </main>
        );
    }

    render() {
        const styles = MyStylesheet();
        const gfk = new GFK();
        const engineerid = this.props.match.params.engineerid;
        const projectid = this.props.match.params.projectid;
        const regularFont = gfk.getRegularFont.call(this)
        const headerFont = gfk.getHeaderFont.call(this)
        const project = gfk.getProjectById.call(this, projectid)
        const { match } = this.props;
        const path = match.path;
        if (project) {

            return (

                <div style={{ ...styles.generalContainer }}>




                    <div style={{ ...styles.generalContainer }}>
                        <Switch>
                            <Route exact path={path} render={() => this.showViewProject()} />
                            <Route exact path={`${path}/compaction`} component={Compaction} />
                            <Route exact path={`${path}/fieldreports`} component={FieldReports} />
                            <Route exact path={`${path}/fieldreports/:fieldid`} component={ViewFieldReport} />
                            <Route exact path={`${path}/borings`} component={Borings} />
                            <Route exact path={`${path}/labsummary`} component={LabSummary} />
                            <Route exact path={`${path}/ptslab`} component={PTSlab} />
                            <Route exact path={`${path}/seismic`} component={Seismic} />
                            <Route
                                exact
                                path={`${path}/sdc`}
                                render={(props) => (
                                    <SDC
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />
                              <Route
                                exact
                                path={`${path}/compactiontables`}
                                render={(props) => (
                                    <CompactionTables
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />

                            <Route
                                exact
                                path={`${path}/figures`}
                                render={(props) => (
                                    <Figures
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />

                              <Route
                                exact
                                path={`${path}/figures/:figureid`}
                                render={(props) => (
                                    <ViewFigure
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />

                            <Route
                                exact
                                path={`${path}/reports`}
                                render={(props) => (
                                    <Reports
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />
                            <Route
                                exact
                                path={`${path}/reports/:reportid`}
                                render={(props) => (
                                    <Report
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />
                            <Route
                                exact
                                path={`${path}/reports/:reportid/viewreport`}
                                render={(props) => (
                                    <ViewReport
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />
                            <Route
                                exact
                                path={`${path}/timesheet`}
                                render={(props) => (
                                    <Timesheet
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />
                            <Route exact path={`${path}/schedule`} component={Schedule} />
                            <Route exact path={`${path}/invoice`} component={Invoice} />
                            <Route
                                exact
                                path={`${path}/proposals`}
                                render={(props) => (
                                    <Proposal
                                        {...props}
                                        socket={this.socket}
                                    />
                                )}
                            />
                            <Route exact path={`${path}/slopestability`} component={SlopeStability} />
                            <Route exact path={`${path}/borings/:boringid/logdraft`} component={LogDraft} />
                            <Route exact path={`${path}/borings/:boringid/samples`} component={Samples} />
                            <Route exact path={`${path}/borings/:boringid/samples/:sampleid/sieve`} component={Sieve} />
                            <Route exact path={`${path}/borings/:boringid/samples/:sampleid/unconfined`} component={Unconfined} />
                        </Switch>
                    </div>


                </div>


            )

        } else {
            return (
                <div style={{ ...styles.generalContainer, ...styles.alignCenter }}>

                    <span style={{ ...styles.generalFont, ...regularFont }}>Project Not Found</span>

                </div>
            )
        }

    }


}

function mapStateToProps(state) {
    return {
        myuser: state.myuser,
        projects: state.projects,
        company: state.company
    }
}
export default connect(mapStateToProps, actions)(ViewProject)
