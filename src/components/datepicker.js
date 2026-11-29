
import React, { Component } from 'react';

import {
    openDateMenu,
    closeDateMenu,
    dateYearDown,
    dateYearUp,
    dateMonthDown,
    dateMonthUp
} from './svg';

import { MyStylesheet } from './styles';

class DatePicker extends Component {

    constructor(props) {
        super(props);

        this.state = {
            calendarOpen: false,
            viewDate: this.getDateObject(props.value) || new Date()
        };
    }

    componentDidUpdate(prevProps) {
        if (prevProps.value !== this.props.value) {
            const date = this.getDateObject(this.props.value);

            if (date) {
                this.setState({ viewDate: date });
            }
        }
    }

    pad(value) {
        return String(value).padStart(2, '0');
    }

    // Converts Date, ISO string, or YYYY-MM-DD to YYYY-MM-DD.
    formatDate(value) {
        if (!value) return '';

        if (value instanceof Date) {
            if (Number.isNaN(value.getTime())) return '';

            return [
                value.getUTCFullYear(),
                this.pad(value.getUTCMonth() + 1),
                this.pad(value.getUTCDate())
            ].join('-');
        }

        if (typeof value === 'string') {
            const match = value.match(
                /^(\d{4})-(\d{2})-(\d{2})/
            );

            if (match) {
                return `${match[1]}-${match[2]}-${match[3]}`;
            }

            const date = new Date(value);

            if (!Number.isNaN(date.getTime())) {
                return this.formatDate(date);
            }
        }

        return '';
    }

    // YYYY-MM-DD to a local calendar Date.
    getDateObject(value) {
        const formatted = this.formatDate(value);

        const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(
            formatted
        );

        if (!match) return null;

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);

        const date = new Date(year, month - 1, day);

        if (
            date.getFullYear() !== year ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) {
            return null;
        }

        return date;
    }

    dateToString(date) {
        return [
            date.getFullYear(),
            this.pad(date.getMonth() + 1),
            this.pad(date.getDate())
        ].join('-');
    }

    // Send the new date to the parent component.
    emitDate(value) {
        const {
            onChange,
            output = 'string'
        } = this.props;

        if (!onChange) return;

        if (output === 'date') {
            onChange(
                value
                    ? new Date(`${value}T00:00:00.000Z`)
                    : null
            );
        } else {
            onChange(value);
        }
    }

    handleChange(value) {
        const date = this.getDateObject(value);

        if (value && !date) return;

        this.emitDate(value);

        if (date) {
            this.setState({ viewDate: date });
        }
    }

    toggleCalendar() {
        this.setState((prevState) => ({
            calendarOpen: !prevState.calendarOpen
        }));
    }

    changeMonth(offset) {
        this.setState((prevState) => {
            const current = prevState.viewDate;

            return {
                viewDate: new Date(
                    current.getFullYear(),
                    current.getMonth() + offset,
                    1
                )
            };
        });
    }

    changeYear(offset) {
        this.setState((prevState) => {
            const current = prevState.viewDate;

            return {
                viewDate: new Date(
                    current.getFullYear() + offset,
                    current.getMonth(),
                    1
                )
            };
        });
    }

    selectDay(day) {
        const { viewDate } = this.state;

        const date = new Date(
            viewDate.getFullYear(),
            viewDate.getMonth(),
            day
        );

        this.handleChange(this.dateToString(date));

        if (this.props.closeOnSelect !== false) {
            this.setState({ calendarOpen: false });
        }
    }

    getCalendarDays() {
        const { viewDate } = this.state;

        const year = viewDate.getFullYear();
        const month = viewDate.getMonth();

        const firstDay = new Date(year, month, 1);

        // Monday-first calendar.
        const startOffset = (firstDay.getDay() + 6) % 7;

        const daysInMonth = new Date(
            year,
            month + 1,
            0
        ).getDate();

        const totalCells = Math.ceil(
            (startOffset + daysInMonth) / 7
        ) * 7;

        return Array.from(
            { length: totalCells },
            (_, index) => {
                const day = index - startOffset + 1;

                return day >= 1 && day <= daysInMonth
                    ? day
                    : null;
            }
        );
    }

    isOutOfRange(value) {
        const min = this.formatDate(this.props.min);
        const max = this.formatDate(this.props.max);

        return (
            (min && value < min) ||
            (max && value > max)
        );
    }

    showCalendar() {
        const { calendarOpen, viewDate } = this.state;
        const { disabled = false, value } = this.props;

        if (!calendarOpen || disabled) return null;

        const styles = MyStylesheet();

        const selectedValue = this.formatDate(value);

        const weekdays = [
            'Mon', 'Tue', 'Wed', 'Thu',
            'Fri', 'Sat', 'Sun'
        ];

        const calendarTitle = viewDate.toLocaleDateString(
            'en-US',
            {
                month: 'long',
                year: 'numeric'
            }
        );

        const days = this.getCalendarDays();

        const buttonStyle = {
            ...styles.dateButton,
            ...styles.generalButton,
            cursor: 'pointer'
        };

        return (
            <div
                style={{
                    ...styles.calendarContainer,
                    padding: 10
                }}
            >
                <div
                    style={{
                        ...styles.generalFlex,
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 5,
                        marginBottom: 12
                    }}
                >
                    <button
                        type="button"
                        style={buttonStyle}
                        onClick={() => this.changeYear(-1)}
                        aria-label="Previous year"
                    >
                        {dateYearDown()}
                    </button>

                    <button
                        type="button"
                        style={buttonStyle}
                        onClick={() => this.changeMonth(-1)}
                        aria-label="Previous month"
                    >
                        {dateMonthDown()}
                    </button>

                    <div
                        style={{
                            ...styles.generalFont,
                            ...styles.alignCenter,
                            flex: 2,
                            fontWeight: 600
                        }}
                    >
                        {calendarTitle}
                    </div>

                    <button
                        type="button"
                        style={buttonStyle}
                        onClick={() => this.changeMonth(1)}
                        aria-label="Next month"
                    >
                        {dateMonthUp()}
                    </button>

                    <button
                        type="button"
                        style={buttonStyle}
                        onClick={() => this.changeYear(1)}
                        aria-label="Next year"
                    >
                        {dateYearUp()}
                    </button>
                </div>

                <div className="calendar-grid">

                    {weekdays.map((day) => (
                        <div
                            key={day}
                            style={{
                                ...styles.showBorder,
                                ...styles.alignCenter,
                                fontWeight: 600
                            }}
                        >
                            {day}
                        </div>
                    ))}

                    {days.map((day, index) => {

                        if (!day) {
                            return (
                                <div
                                    key={`empty-${index}`}
                                    style={styles.showBorder}
                                />
                            );
                        }

                        const date = new Date(
                            viewDate.getFullYear(),
                            viewDate.getMonth(),
                            day
                        );

                        const dateString = this.dateToString(date);

                        const active =
                            dateString === selectedValue;

                        const outOfRange =
                            this.isOutOfRange(dateString);

                        return (
                            <div
                                key={dateString}
                                style={{
                                    ...styles.showBorder,
                                    ...styles.alignCenter
                                }}
                            >
                                <button
                                    type="button"
                                    disabled={outOfRange}
                                    className={
                                        active
                                            ? 'calendar-date active-calender'
                                            : 'calendar-date'
                                    }
                                    onClick={() => this.selectDay(day)}
                                    aria-label={dateString}
                                    aria-pressed={active}
                                    style={{
                                        width: '100%',
                                        border: 'none',
                                        cursor: outOfRange
                                            ? 'default'
                                            : 'pointer'
                                    }}
                                >
                                    {day}
                                </button>
                            </div>
                        );
                    })}

                </div>
            </div>
        );
    }

    render() {
        const {
            label = 'Date',
            value,
            disabled = false,
            required = false,
            min,
            max
        } = this.props;

        const { calendarOpen } = this.state;

        const styles = MyStylesheet();

        const formattedValue = this.formatDate(value);

        return (
            <div
                style={{
                    ...styles.dateinContainer,
                    width: '100%'
                }}
            >
                <div
                    style={{
                        ...styles.generalFlex,
                        ...styles.bottomMargin15,
                        alignItems: 'center',
                        gap: 8
                    }}
                >
                    <div
                        style={{
                            ...styles.flex5,
                            ...styles.generalFont
                        }}
                    >
                        <label>
                            {label}

                            <input
                                type="date"
                                value={formattedValue}
                                min={this.formatDate(min) || undefined}
                                max={this.formatDate(max) || undefined}
                                disabled={disabled}
                                required={required}
                                onChange={(event) =>
                                    this.handleChange(event.target.value)
                                }
                                style={{
                                    ...styles.generalField,
                                    ...styles.generalFont,
                                    width: '100%',
                                    boxSizing: 'border-box'
                                }}
                            />
                        </label>
                    </div>

                    <div style={{ ...styles.flex1 }}>
                        <button
                            type="button"
                            disabled={disabled}
                            style={{
                                ...styles.dateButton,
                                ...styles.generalButton
                            }}
                            onClick={() => this.toggleCalendar()}
                            aria-label="Toggle calendar"
                            aria-expanded={calendarOpen}
                        >
                            {calendarOpen
                                ? closeDateMenu()
                                : openDateMenu()}
                        </button>
                    </div>
                </div>

                {this.showCalendar()}
            </div>
        );
    }
}

export default DatePicker;
