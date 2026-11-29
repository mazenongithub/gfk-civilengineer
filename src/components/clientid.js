import React from 'react';
import GFK from './gfk';

class ClientID {
    showOptions() {
        const gfk = new GFK();
        const clients = gfk.getClients.call(this) || [];

        return [
            <option key="default" value="">Select a client</option>,
            ...clients.map(client => (
                <option key={client.clientid || client._id} value={client._id}>
                    {[client.firstname, client.lastname].filter(Boolean).join(' ') || client.name || 'Unnamed Client'}
                </option>
            ))
        ];
    }

    showClientID() {
        const clientid = new ClientID();
        const gfk = new GFK();
        const regularFont = gfk.getRegularFont.call(this);
        const selectedClient = this.getProjectProp('clientid') || '';

        const labelStyle = {
            display: 'block',
            fontSize: 12,
            fontWeight: 700,
            color: '#52627a',
            marginBottom: 7
        };

        const selectStyle = {
            ...regularFont,
            width: '100%',
            minWidth: 0,
            boxSizing: 'border-box',
            border: '1px solid #dce4ef',
            borderRadius: 9,
            padding: '12px 38px 12px 13px',
            backgroundColor: '#fbfcfe',
            color: '#253653',
            fontSize: 15,
            fontFamily: 'inherit',
            cursor: 'pointer',
            outlineColor: '#6A7EA6'
        };

        return (
            <div style={{ width: '100%', maxWidth: 480, boxSizing: 'border-box' }}>
                <label htmlFor="project-client" style={labelStyle}>Project Client</label>
                <select
                    id="project-client"
                    style={selectStyle}
                    value={selectedClient}
                    onChange={event => this.setProjectProp('clientid', event.target.value)}
                >
                    {clientid.showOptions.call(this)}
                </select>
            </div>
        );
    }
}

export default ClientID;
