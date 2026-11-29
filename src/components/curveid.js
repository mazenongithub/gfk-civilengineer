import React, { Component } from 'react';
import { MyStylesheet } from './styles';

// Controlled selector: the parent supplies its curves and saves the selected ID.
class CurveID extends Component {
    render() {
        const {
            curves = [],
            value = '',
            onChange,
            disabled = false
        } = this.props;
        const styles = MyStylesheet();

        return (
            <select
                value={value || ''}
                disabled={disabled}
                onChange={(event) => onChange?.(event.target.value)}
                style={{ ...styles.generalField, ...styles.smallFont }}
                aria-label="Compaction curve"
            >
                <option value="">Select A Curve</option>
                {curves.map((curve) => (
                    <option key={curve.curveid} value={curve.curveid}>
                        {curve.curvenumber} {curve.description} {curve.maxden}pcf @ {curve.moist}%
                    </option>
                ))}
            </select>
        );
    }
}

export default CurveID;
