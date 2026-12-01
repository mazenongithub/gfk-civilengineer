export async function LogoutUser(engineerid) {
    if (!engineerid) {
        throw new Error("Missing engineer ID for logout.");
    }

    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${engineerid}/logout`;

    try {
        const resp = await fetch(APIURL, {
            credentials: "include"
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Logout failed";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.message || "Server error during logout";
    }
}

export async function EngineerLogin(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/users/clientlogin`;

    try {
        const resp = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(values),
        });

        // Handle client errors (400–499)
        if (!resp.ok) {
            const errorData = await resp.json().catch(() => ({}));
            const message = errorData.message || `Request failed with status ${resp.status}`;
            throw new Error(message);
        }

        return await resp.json();
    } catch (err) {
        throw err;
    }
}



export async function HandleSDC(projectid, sdc) {

    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${projectid}/sdc`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ sdc })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.Error || `Request failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        console.error('Error handling Seismic Design Criteria:', err);
        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}


export async function GenerateReportSection(question,
    parameters = {},
    instructions = '') {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/civilengineer/generatereportsection`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ question, parameters, instructions })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error || `Request failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}


export async function GenerateReport(question,
    parameters = {},
    instructions = '') {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/civilengineer/generatereport`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ question, parameters, instructions })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error || `Request failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}


export async function AskOpenAI(question) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/civilengineer/askopenai`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ question })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error || `Request failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}







export async function SaveReport(report) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/savereport`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(report),
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.error || `Request failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}






export async function SaveContactUs(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/savecontactus`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(values),
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            const message =
                data.message || 'Request failed or server is not responding';
            throw new Error(message);
        }

        return await response.json();

    } catch (err) {
        throw err instanceof Error ? err : new Error(String(err));
    }
}



export async function DeleteFieldImage(
    projectid,
    fieldid,
    imageid
) {
    const APIURL =
        `${process.env.REACT_APP_SERVER_API}` +
        `/gfk/${encodeURIComponent(projectid)}` +
        `/fieldimages/${encodeURIComponent(fieldid)}` +
        `/${encodeURIComponent(imageid)}`;

    const response = await fetch(APIURL, {
        method: 'DELETE',
        credentials: 'include'
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || !data?.success) {
        throw new Error(
            data?.message ||
            `Could not delete field image (HTTP ${response.status})`
        );
    }

    return data;
}



export async function UploadFieldImage(formData) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/upload/fieldimage`;

    if (!(formData instanceof FormData)) {
        throw new Error("UploadFieldImage requires FormData");
    }

    try {
        const response = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            body: formData
        });

        const data = await response.json().catch(() => null);

        if (!response.ok) {
            throw new Error(
                data?.message ||
                `Image upload failed (HTTP ${response.status})`
            );
        }

        if (!data) {
            throw new Error("Server returned an invalid upload response");
        }

        return data;

    } catch (error) {
        console.error("UploadFieldImage failed:", error);
        throw error;
    }
}


export async function LoadZoneCharts() {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/loadzonecharts`;

    try {
        const resp = await fetch(APIURL, { credentials: "include" });

        if (!resp.ok) {
            // Handle client errors (400–499)
            if (resp.status >= 400 && resp.status < 500) {
                const data = await resp.json();
                throw new Error(data.message || "Client error");
            }

            // Handle server or unknown errors
            throw new Error("Please try again later, server is not responding");
        }

        return await resp.json();

    } catch (err) {
        // Normalize errors into a readable message
        throw err instanceof Error ? err : new Error("Network error");
    }
}


export async function LoadProjects() {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/loadprojects`;

    try {
        const resp = await fetch(APIURL, { credentials: 'include' });

        if (!resp.ok) {
            // Try to extract server error message if available
            const errorData = await resp.json().catch(() => ({}));
            const message =
                errorData?.message ||
                (resp.status >= 400 && resp.status < 500
                    ? 'Client error while loading projects.'
                    : 'Please try again later, server is not responding.');
            throw new Error(message);
        }

        return await resp.json();
    } catch (err) {
        console.error('❌ Error loading projects:', err);
        throw err;
    }
}

export async function GetSummary(projectid) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/xml/${projectid}/labsummary`;

    try {
        const resp = await fetch(APIURL, { credentials: 'include' });

        if (!resp.ok) {
            // Try to parse JSON error if server sent one
            const errorData = await resp.json().catch(() => null);
            const message =
                errorData?.message ||
                (resp.status >= 400 && resp.status < 500
                    ? 'Client error while loading summary.'
                    : 'Server error. Please try again later.');

            throw new Error(message);
        }

        // ⬅️ IMPORTANT: API returns a PDF, so use blob()
        const pdfBlob = await resp.blob();
        return pdfBlob;

    } catch (err) {
        console.error('❌ Error fetching summary:', err);
        throw err;
    }
}



export async function LoadGraphics(companyid) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${encodeURIComponent(companyid)}/loadgraphiclogs`;

    const resp = await fetch(APIURL, {
        credentials: 'include'
    });

    const data = await resp.json();

    if (!resp.ok) {
        throw new Error(data.Error || data.message || resp.statusText);
    }

    return data;
}



export async function SaveGraphics(companyid, graphics) {

    const APIURL =
        `${process.env.REACT_APP_SERVER_API}/gfk/` +
        `${encodeURIComponent(companyid)}/savegraphiclogs`;

    const resp = await fetch(APIURL, {
        method: 'POST',
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ graphics })
    });

    const data = await resp.json();

    if (!resp.ok) {
        throw new Error(
            data.Error || data.message || resp.statusText
        );
    }

    return data;
}

export async function DeleteGraphicImage(companyid, graphicid) {

    const response = await fetch(
        `${process.env.REACT_APP_SERVER_API}/gfk/${encodeURIComponent(companyid)}/graphiclogs/${encodeURIComponent(graphicid)}/image`,
        {
            method: 'DELETE',
            credentials: 'include',
            headers: {
                'Accept': 'application/json'
            }
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error ||
            data.message ||
            'Failed to delete graphic image'
        );
    }

    return data;
};


export const UploadGraphics = async (
    companyid,
    graphicid,
    graphic,
    file
) => {

    const formData = new FormData();

    formData.append('graphicid', graphicid);
    formData.append('code', graphic.code || '');
    formData.append(
        'description',
        graphic.description || ''
    );
    formData.append('graphiclog', file);

    const response = await fetch(
        `${process.env.REACT_APP_SERVER_API}/gfk/${encodeURIComponent(companyid)}/uploadgraphiclog`,
        {
            method: 'POST',
            credentials: 'include',
            body: formData
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(
            data.error ||
            'Failed to upload graphic image'
        );
    }

    return data;
};


export async function DownLoadBoring(projectid, boringid) {



    const baseURL = process.env.REACT_APP_SERVER_API.replace(/\/+$/, '');

    const APIURL =
        `${baseURL}/gfk/xml/${encodeURIComponent(projectid)}/boring/${encodeURIComponent(boringid)}`;

    try {
        const resp = await fetch(APIURL, {
            credentials: 'include'
        });

        if (!resp.ok) {
            const errorData = await resp.json().catch(() => null);

            throw new Error(
                errorData?.message ||
                `Failed to download report. HTTP ${resp.status}`
            );
        }

        return await resp.blob();

    } catch (err) {
        console.error('Error downloading report:', err);
        throw err;
    }
}






export async function LoadProject(projectid) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${projectid}/loadproject`;

    try {
        const resp = await fetch(APIURL, { credentials: 'include' });

        if (!resp.ok) {
            // Try to extract server error message if available
            const errorData = await resp.json().catch(() => ({}));
            const message =
                errorData?.message ||
                (resp.status >= 400 && resp.status < 500
                    ? 'Client error while loading project.'
                    : 'Please try again later, server is not responding.');
            throw new Error(message);
        }

        return await resp.json();
    } catch (err) {
        console.error('❌ Error loading project:', err);
        throw err;
    }
}

export async function DownloadInvoice(projectid, invoiceid) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/xml/${projectid}/invoice/${invoiceid}`;

    try {
        const resp = await fetch(APIURL, { credentials: 'include' });

        if (!resp.ok) {
            // Try to parse JSON error if server sent one
            const errorData = await resp.json().catch(() => null);
            const message =
                errorData?.message ||
                (resp.status >= 400 && resp.status < 500
                    ? 'Client error while loading summary.'
                    : 'Server error. Please try again later.');

            throw new Error(message);
        }

        // ⬅️ IMPORTANT: API returns a PDF, so use blob()
        const pdfBlob = await resp.blob();
        return pdfBlob;

    } catch (err) {
        console.error('❌ Error fetching summary:', err);
        throw err;
    }
}


export async function CheckUser() {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/checkuser`;

    try {
        const resp = await fetch(APIURL, {
            credentials: 'include'
        });

        if (!resp.ok) {
            if (resp.status >= 400 && resp.status < 500) {
                const data = await resp.json().catch(() => ({}));
                throw new Error(data.message || "Client-side error");
            } else {
                throw new Error("Please try again later, server is not responding");
            }
        }

        return await resp.json();
    } catch (err) {
        throw err;
    }
}



export async function SaveBorings(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveborings`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save borings";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving borings";
    }
}

export async function SaveEngineerProfile(engineer_id, profile) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${engineer_id}/saveprofile`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ profile }),
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            const message =
                data.message || 'Request failed or server is not responding';
            throw new Error(message);
        }

        return await response.json();

    } catch (err) {
        throw err instanceof Error ? err : new Error(String(err));
    }
}

export const DownLoadLiquefaction = async (projectid) => {
    try {
        if (!projectid) {
            throw new Error('Missing project ID.');
        }

        const url = `${process.env.REACT_APP_SERVER_API}/gfk/xml/${encodeURIComponent(projectid)}/liquefaction`;

        const response = await fetch(url, {
            method: 'GET',
            credentials: 'include',
            headers: {
                Accept: 'application/pdf'
            }
        });

        if (!response.ok) {
            throw new Error(
                `Could not download liquefaction report (${response.status}).`
            );
        }

        const blob = await response.blob();

        if (!blob.type.includes('pdf')) {
            throw new Error('The server did not return a PDF.');
        }

        const downloadUrl = window.URL.createObjectURL(blob);

        const link = document.createElement('a');
        link.href = downloadUrl;
        link.download = `Liquefaction-${projectid}.pdf`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        // Release the temporary browser URL.
        setTimeout(() => {
            window.URL.revokeObjectURL(downloadUrl);
        }, 1000);

        return true;

    } catch (err) {
        console.error('Liquefaction download error:', err);
        throw err;
    }
};


export async function DownloadFieldReport(projectid, fieldid) {
    const APIURL =
        `${process.env.REACT_APP_SERVER_API}` +
        `/gfk/xml/${encodeURIComponent(projectid)}` +
        `/fieldreport/${encodeURIComponent(fieldid)}`;

    try {
        const response = await fetch(APIURL, {
            method: 'GET',
            credentials: 'include',
            headers: {
                Accept: 'application/pdf'
            }
        });

        if (!response.ok) {
            const errorData = await response.json()
                .catch(() => null);

            throw new Error(
                errorData?.message ||
                `Failed to download field report (HTTP ${response.status})`
            );
        }

        const contentType =
            response.headers.get('content-type') || '';

        if (!contentType.toLowerCase().includes('application/pdf')) {
            throw new Error(
                'Server did not return a PDF document'
            );
        }

        const pdfBlob = await response.blob();

        if (pdfBlob.size === 0) {
            throw new Error('Downloaded PDF is empty');
        }

        return pdfBlob;

    } catch (error) {
        console.error(
            'Error downloading field report:',
            error
        );

        throw error;
    }
}




export async function SaveFieldReports(projectid, fieldreports) {
    const APIURL =
        `${process.env.REACT_APP_SERVER_API}` +
        `/gfk/${encodeURIComponent(projectid)}/savefieldreports`;

    const response = await fetch(APIURL, {
        method: 'POST',
        credentials: 'include',

        headers: {
            'Content-Type': 'application/json'
        },

        body: JSON.stringify({
            fieldreports
        })
    });

    const data = await response.json().catch(() => null);

    if (!response.ok || data?.success !== true) {
        throw new Error(
            data?.message ||
            `Could not save field reports (HTTP ${response.status})`
        );
    }

    return data;
}


export async function SaveSeismic(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveseismic`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save seismic";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving seismic";
    }
}

export async function SavePTSlab(values) {

    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveptslab`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save ptslab";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving ptslab";
    }
}


export async function SaveSlope(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveslope`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save slope";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving slope";
    }
}

export async function SaveClients(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveclients`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save clients";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving clients";
    }
}

export async function SaveSchedule(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveschedule`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save schedule";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving schedule";
    }
}


export async function SaveTimesheet(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/savetimesheet`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save timesheet";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving timesheet";
    }
}


export async function SaveScheduke(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/saveschedule`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save schedule";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving schedule";
    }
}




export async function SaveCompactionCurves(values) {
    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/savecompactioncurves`;

    try {
        const resp = await fetch(APIURL, {
            method: "POST",
            credentials: "include",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(values),
        });

        if (!resp.ok) {
            const data = await resp.json();
            throw data.message || "Failed to save compactioncurves";
        }

        return await resp.json();

    } catch (err) {
        throw typeof err === "string"
            ? err
            : err.errorMessage ||
            err.message ||
            "Server error while saving compactioncurves";
    }
}



export async function LoadTables(projectid) {

    try {

        const response = await fetch(
            `/gfk/${encodeURIComponent(projectid)}/compactiontables`,
            {
                method: 'GET',
                credentials: 'include'
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message ||
                result.Error ||
                'Could not load compaction tables.'
            );
        }

        return result;

    } catch (err) {

        console.error('LoadTables Error:', err);
        throw err;
    }
}


export async function SaveTables(projectid, tables) {

    try {
        const response = await fetch(
            `${process.env.REACT_APP_SERVER_API}/gfk/${encodeURIComponent(projectid)}/compactiontables`,
            {
                method: 'POST',
                credentials: 'include',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ tables })
            }
        );

        const result = await response.json();

        if (!response.ok || result.success === false) {
            throw new Error(
                result.message ||
                result.Error ||
                'Could not save compaction tables.'
            );
        }

        return result;

    } catch (err) {
        console.error('SaveTables Error:', err);
        throw err;
    }
}


export async function UploadFileImage(projectid, figureid, formData) {

    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${projectid}/uploadfileimage/${figureid}`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            body: formData
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.Error ||
                data.message ||
                `Upload failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        console.error('Error uploading figure image:', err);

        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}


export async function HandleFigures(projectid, figures) {

    const APIURL = `${process.env.REACT_APP_SERVER_API}/gfk/${projectid}/figures/savefigures`;

    try {
        const response = await fetch(APIURL, {
            method: 'POST',
            credentials: 'include',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ figures })
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(
                data.Error ||
                data.message ||
                `Request failed with status ${response.status}`
            );
        }

        return data;

    } catch (err) {
        console.error('Error saving project figures:', err);

        throw err instanceof Error
            ? err
            : new Error(String(err));
    }
}







export async function SaveProjects(values) {
    const API_URL = `${process.env.REACT_APP_SERVER_API}/gfk/saveprojects`;

    try {
        const response = await fetch(API_URL, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(values),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const message =
                errorData.message ||
                (response.status >= 400 && response.status < 500
                    ? "Invalid request. Please check your data."
                    : "Please try again later, server is not responding.");
            throw new Error(message);
        }

        return await response.json();
    } catch (err) {
        console.error("❌ SaveProjects error:", err);
        throw err;
    }
}
