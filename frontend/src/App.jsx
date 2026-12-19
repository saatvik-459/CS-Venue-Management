
import { useState } from 'react'
import './App.css'

const venues = [
  {
    number: '01',
    name: 'CS Hall',
    capacity: '400 people',
    type: 'MAIN EVENT SPACE',
    icon: '◈',
    accent: 'red',
  },
  {
    number: '02',
    name: 'CS Auditorium',
    capacity: '400 people',
    type: 'PRESENTATIONS & EVENTS',
    icon: '▣',
    accent: 'purple',
  },
  {
    number: '03',
    name: 'Pergola',
    capacity: '100 people',
    type: 'OPEN EVENT SPACE',
    icon: '⌂',
    accent: 'red',
  },
  {
    number: '04',
    name: 'Multipurpose Hall',
    capacity: '100 people',
    type: 'SMALL GATHERINGS',
    icon: '▤',
    accent: 'purple',
  },
]

const venueCapacities = {
  'CS Hall': 400,
  'CS Auditorium': 400,
  Pergola: 100,
  'Multipurpose Hall': 100,
}

const periods = [
  { name: 'Period 1', time: '8:30 AM – 9:10 AM' },
  { name: 'Period 2', time: '9:10 AM – 9:50 AM' },
  { name: 'Period 3', time: '9:50 AM – 10:30 AM' },
  { name: 'Period 4', time: '10:30 AM – 11:10 AM' },
  { name: 'Period 5', time: '11:10 AM – 11:50 AM' },
  { name: 'Period 6', time: '11:50 AM – 12:30 PM' },
  { name: 'Period 7', time: '12:30 PM – 1:10 PM' },
  { name: 'Period 8', time: '1:10 PM – 1:50 PM' },
  { name: 'Period 9', time: '1:50 PM – 2:30 PM' },
  { name: 'Period 10', time: '2:30 PM – 3:10 PM' },
  { name: 'Period 11', time: '3:10 PM – 3:50 PM' },
  { name: 'Period 12', time: '3:50 PM – 4:30 PM' },
]

function getDatesBetween(startDate, endDate) {
  if (!startDate || !endDate || endDate < startDate) return []

  const dates = []
  const current = new Date(`${startDate}T12:00:00`)
  const last = new Date(`${endDate}T12:00:00`)

  while (current <= last) {
    dates.push(formatDate(current))
    current.setDate(current.getDate() + 1)
  }

  return dates
}

function formatDate(date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getApplicationSchedule(application) {
  if (application.bookingType === 'period') {
    return [{
      date: application.date,
      periods: (application.periods || [])
        .map((item) => Number(item.match(/^Period (\d+)/)?.[1]))
        .filter(Boolean),
    }]
  }

  if (application.bookingType === 'day') {
    return [{
      date: application.date,
      periods: Array.from({ length: 12 }, (_, index) => index + 1),
    }]
  }

  if (application.bookingType === 'multi') {
    return (application.multiDaySchedule || []).map((day) => ({
      date: day.date,
      periods: (day.periods || [])
        .map((period) => Number(period.name.match(/\d+/)?.[0]))
        .filter(Boolean),
    }))
  }

  return []
}

function isActiveBooking(application) {
  return (
    application.status === 'Approved' ||
    application.status.startsWith('Pending')
  )
}

function Sidebar({ page, setPage }) {
  return (
    <aside className="dashboard-sidebar">
      <div className="brand">
        <div className="brand-icon">CS</div>
        <div>
          <h2>CS VENUE</h2>
          <span>MANAGEMENT PORTAL</span>
        </div>
      </div>

      <p className="sidebar-label">WORKSPACE</p>

      <button
        className={`sidebar-link ${page === 'dashboard' ? 'active' : ''}`}
        onClick={() => setPage('dashboard')}
      >
        ◫ &nbsp; Overview
      </button>

      <button
        className={`sidebar-link ${page === 'new-booking' ? 'active' : ''}`}
        onClick={() => setPage('new-booking')}
      >
        + &nbsp; New Booking
      </button>

      <button
        className={`sidebar-link ${page === 'applications' ? 'active' : ''}`}
        onClick={() => setPage('applications')}
      >
        ▤ &nbsp; My Applications
      </button>

      <button
        className={`sidebar-link ${page === 'calendar' ? 'active' : ''}`}
        onClick={() => setPage('calendar')}
      >
        ▦ &nbsp; Venue Calendar
      </button>

      <button
        className="sidebar-logout"
        onClick={() => setPage('home')}
      >
        ← &nbsp; Log Out
      </button>
    </aside>
  )
}

function DashboardLayout({ page, setPage, children }) {
  return (
    <div className="dashboard-page">
      <Sidebar page={page} setPage={setPage} />
      <main className="dashboard-main">
        {children}
      </main>
    </div>
  )
}

// VENUE CALENDAR COMPONENT
function Calendar({ applications }) {
  const [view, setView] = useState('month')
  const [calendarDate, setCalendarDate] = useState(() => new Date())
  const [venueFilter, setVenueFilter] = useState('All venues')

  const visibleApplications = applications.filter((application) => {
    return (
      isActiveBooking(application) &&
      (
        venueFilter === 'All venues' ||
        application.venue === venueFilter
      )
    )
  })

  const eventsForDate = (date) => {
    const dateKey = formatDate(date)

    return visibleApplications.flatMap((application) => {
      const schedule = getApplicationSchedule(application)

      const matchingDay = schedule.find(
        (day) => day.date === dateKey
      )

      if (!matchingDay) return []

      return [{
        ...application,
        bookedPeriods: matchingDay.periods,
      }]
    })
  }

  const changeDate = (direction) => {
    setCalendarDate((previous) => {
      const next = new Date(previous)

      if (view === 'month') {
        next.setMonth(next.getMonth() + direction)
      } else if (view === 'week') {
        next.setDate(next.getDate() + direction * 7)
      } else {
        next.setDate(next.getDate() + direction)
      }

      return next
    })
  }

  const monthStart = new Date(
    calendarDate.getFullYear(),
    calendarDate.getMonth(),
    1
  )

  const calendarStart = new Date(monthStart)
  calendarStart.setDate(monthStart.getDate() - monthStart.getDay())

  const monthDays = Array.from({ length: 42 }, (_, index) => {
    const date = new Date(calendarStart)
    date.setDate(calendarStart.getDate() + index)
    return date
  })

  const weekStart = new Date(calendarDate)
  weekStart.setDate(calendarDate.getDate() - calendarDate.getDay())

  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(weekStart)
    date.setDate(weekStart.getDate() + index)
    return date
  })

  const heading =
    view === 'month'
      ? calendarDate.toLocaleDateString('en-IN', {
          month: 'long',
          year: 'numeric',
        })
      : view === 'week'
        ? `${formatDate(weekDays[0])} – ${formatDate(weekDays[6])}`
        : calendarDate.toLocaleDateString('en-IN', {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          })

  const renderEvents = (date) => {
    const events = eventsForDate(date)

    if (events.length === 0) {
      return <span className="calendar-no-events">No bookings</span>
    }

    return events.map((event) => (
      <div
        className={`calendar-event ${
          event.status === 'Approved'
            ? 'event-approved'
            : 'event-pending'
        }`}
        key={`${event.id}-${formatDate(date)}`}
        title={`${event.eventName} — ${event.venue}`}
      >
        <strong>{event.eventName}</strong>
        <span>{event.venue}</span>

        <small>
          {event.bookedPeriods.length === 12
            ? 'Full day'
            : `Periods ${event.bookedPeriods.join(', ')}`}
        </small>

        <small>
          {event.status === 'Approved' ? 'Approved' : 'Pending'}
        </small>
      </div>
    ))
  }

  return (
    <section className="venue-calendar">
      <div className="calendar-toolbar">
        <div className="calendar-navigation">
          <button
            onClick={() => changeDate(-1)}
            aria-label="Previous"
          >
            ←
          </button>

          <button onClick={() => setCalendarDate(new Date())}>
            Today
          </button>

          <button
            onClick={() => changeDate(1)}
            aria-label="Next"
          >
            →
          </button>

          <h2>{heading}</h2>
        </div>

        <div className="calendar-controls">
          <select
            value={venueFilter}
            onChange={(event) => setVenueFilter(event.target.value)}
          >
            <option>All venues</option>

            {venues.map((venue) => (
              <option key={venue.name} value={venue.name}>
                {venue.name}
              </option>
            ))}
          </select>

          <div className="calendar-view-buttons">
            {['month', 'week', 'day'].map((option) => (
              <button
                key={option}
                className={view === option ? 'selected' : ''}
                onClick={() => setView(option)}
              >
                {option.charAt(0).toUpperCase() + option.slice(1)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="calendar-legend">
        <span>
          <i className="legend-pending"></i>
          Pending
        </span>

        <span>
          <i className="legend-approved"></i>
          Approved
        </span>
      </div>

      {view === 'month' && (
        <div className="calendar-month-grid">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
            <div className="calendar-weekday" key={day}>
              {day}
            </div>
          ))}

          {monthDays.map((date) => (
            <div
              className={`calendar-day-cell ${
                date.getMonth() !== calendarDate.getMonth()
                  ? 'other-month'
                  : ''
              }`}
              key={formatDate(date)}
            >
              <span className="calendar-date-number">
                {date.getDate()}
              </span>

              {renderEvents(date)}
            </div>
          ))}
        </div>
      )}

      {view === 'week' && (
        <div className="calendar-week-grid">
          {weekDays.map((date) => (
            <div
              className="calendar-week-column"
              key={formatDate(date)}
            >
              <div className="calendar-week-heading">
                <strong>
                  {date.toLocaleDateString('en-IN', {
                    weekday: 'short',
                  })}
                </strong>

                <span>{date.getDate()}</span>
              </div>

              {renderEvents(date)}
            </div>
          ))}
        </div>
      )}

      {view === 'day' && (
        <div className="calendar-day-view">
          <div className="calendar-day-view-heading">
            {calendarDate.toLocaleDateString('en-IN', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </div>

          {renderEvents(calendarDate)}
        </div>
      )}

      <p className="calendar-note">
        Pending and approved requests block the selected venue and periods.
        Rejected and cancelled requests do not block availability.
      </p>
    </section>
  )
}

function App() {
  const [page, setPage] = useState('home')
  const [bookingType, setBookingType] = useState('period')
  const [applications, setApplications] = useState([])
  const [selectedVenue, setSelectedVenue] = useState('')
  const [userRole, setUserRole] = useState('teacher')

  const [multiStartDate, setMultiStartDate] = useState('')
  const [multiEndDate, setMultiEndDate] = useState('')
  const [multiDayPeriods, setMultiDayPeriods] = useState({})

  // BOOKING SUBMISSION
  const handleBookingSubmit = (event) => {
    event.preventDefault()

    const form = event.currentTarget
    const formData = new FormData(form)

    const attendance = Number(formData.get('attendance'))
    const maximumCapacity = venueCapacities[selectedVenue]

    if (!selectedVenue || !maximumCapacity) {
      alert('Please select a valid venue.')
      return
    }

    if (
      !Number.isInteger(attendance) ||
      attendance < 1 ||
      attendance > maximumCapacity
    ) {
      alert(
        `${selectedVenue} can accommodate a maximum of ${maximumCapacity} people. Please enter a valid attendance number.`
      )
      return
    }

    const selectedPeriods = formData.getAll('periods')

    if (
      bookingType === 'period' &&
      selectedPeriods.length === 0
    ) {
      alert('Please select at least one period.')
      return
    }

    let multiDaySchedule = []

    if (bookingType === 'multi') {
      if (
        !multiStartDate ||
        !multiEndDate ||
        multiEndDate < multiStartDate
      ) {
        alert('Please select a valid start date and end date.')
        return
      }

      const eventDates = getDatesBetween(
        multiStartDate,
        multiEndDate
      )

      for (const date of eventDates) {
        const schedule = multiDayPeriods[date]

        if (
          !schedule ||
          !schedule.startPeriod ||
          !schedule.endPeriod
        ) {
          alert(`Please select the period range for ${date}.`)
          return
        }

        const start = Number(schedule.startPeriod)
        const end = Number(schedule.endPeriod)

        if (end < start) {
          alert(
            `The end period cannot be earlier than the start period for ${date}.`
          )
          return
        }

        multiDaySchedule.push({
          date,
          startPeriod: start,
          endPeriod: end,
          periods: periods.slice(start - 1, end).map((period) => ({
            name: period.name,
            time: period.time,
          })),
        })
      }
    }

    // BUILD REQUESTED SCHEDULE FOR CONFLICT CHECKING
    let requestedSchedule = []

    if (bookingType === 'period') {
      requestedSchedule = [{
        date: formData.get('date'),
        periods: selectedPeriods
          .map((item) => Number(item.match(/^Period (\d+)/)?.[1]))
          .filter(Boolean),
      }]
    }

    if (bookingType === 'day') {
      requestedSchedule = [{
        date: formData.get('date'),
        periods: Array.from(
          { length: 12 },
          (_, index) => index + 1
        ),
      }]
    }

    if (bookingType === 'multi') {
      requestedSchedule = multiDaySchedule.map((day) => ({
        date: day.date,
        periods: day.periods.map((period) =>
          Number(period.name.match(/\d+/)?.[0])
        ),
      }))
    }

    // CHECK EXISTING PENDING AND APPROVED BOOKINGS
    const conflict = applications.some((application) => {
      const active = isActiveBooking(application)

      if (
        !active ||
        application.venue !== selectedVenue
      ) {
        return false
      }

      const existingSchedule = getApplicationSchedule(application)

      return requestedSchedule.some((requestedDay) =>
        existingSchedule.some((existingDay) => {
          if (requestedDay.date !== existingDay.date) {
            return false
          }

          return requestedDay.periods.some((period) =>
            existingDay.periods.includes(period)
          )
        })
      )
    })

    if (conflict) {
      alert(
        'This venue already has a pending or approved booking for one or more selected periods. Please choose another date, period or venue.'
      )
      return
    }

    // CREATE NEW APPLICATION
    const newApplication = {
      id: Date.now(),
      teacher: formData.get('teacher'),
      department: formData.get('department'),
      eventName: formData.get('eventName'),
      description: formData.get('description'),
      venue: selectedVenue,
      bookingType,
      date: formData.get('date') || '',
      startDate: multiStartDate,
      endDate: multiEndDate,
      periods: selectedPeriods,
      multiDaySchedule,
      attendance,
      microphone: formData.get('microphone'),
      microphoneQuantity: formData.get('microphoneQuantity'),
      chairs: formData.get('chairs'),
      chairQuantity: formData.get('chairQuantity'),
      additionalRequirements: formData.get('additionalRequirements'),
      status: 'Pending Initial Approval',
    }

    setApplications((previous) => [
      newApplication,
      ...previous,
    ])

    form.reset()
    setBookingType('period')
    setSelectedVenue('')
    setMultiStartDate('')
    setMultiEndDate('')
    setMultiDayPeriods({})

    setPage('applications')
  }

  // LOGIN PAGE
  if (page === 'login') {
    return (
      <div className="login-page">
        <div className="login-card">
          <div className="brand-icon">CS</div>

          <h1>Welcome back.</h1>
          <p>Sign in to CS Venue Management.</p>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              setPage('dashboard')
            }}
          >
            <label>Email Address</label>
            <input
              type="email"
              placeholder="Enter your school email"
              required
            />

            <label>Password</label>
            <input
              type="password"
              placeholder="Enter your password"
              required
            />

            <label>Login as</label>
            <select
              value={userRole}
              onChange={(event) => setUserRole(event.target.value)}
            >
              <option value="teacher">Teacher</option>
              <option value="admin">Administrator</option>
            </select>

            <button type="submit">Sign In →</button>
          </form>

          <button
            className="back-button"
            onClick={() => setPage('home')}
          >
            ← Back to Home
          </button>
        </div>
      </div>
    )
  }

  // DASHBOARD
  if (page === 'dashboard') {
    const pendingCount = applications.filter(
      (application) => application.status.startsWith('Pending')
    ).length

    const approvedCount = applications.filter(
      (application) => application.status === 'Approved'
    ).length

    return (
      <DashboardLayout page={page} setPage={setPage}>
        <header className="dashboard-header">
          <div>
            <span className="section-label">
              {userRole === 'admin'
                ? 'ADMINISTRATOR WORKSPACE'
                : 'TEACHER WORKSPACE'}
            </span>

            <h1>Good morning.</h1>
            <p>Welcome to your venue management dashboard.</p>
          </div>

          <div className="profile">
            <div className="profile-avatar">
              {userRole === 'admin' ? 'A' : 'T'}
            </div>

            <div>
              <strong>
                {userRole === 'admin' ? 'Administrator' : 'Teacher'}
              </strong>
              <span>CS Academy</span>
            </div>
          </div>
        </header>

        <section className="dashboard-welcome">
          <div>
            <span className="section-label">YOUR WORKSPACE</span>
            <h2>Plan your next event.</h2>

            <p>
              Request a venue, track your applications
              and stay updated on booking arrangements.
            </p>

            <button
              className="primary-button"
              onClick={() => setPage('new-booking')}
            >
              + Request a Venue
            </button>

            <button
              className="secondary-button"
              onClick={() => setPage('calendar')}
            >
              View Venue Calendar
            </button>
          </div>

          <div className="welcome-symbol">CS</div>
        </section>

        <section className="dashboard-stats">
          <article className="dashboard-stat-card">
            <span>TOTAL REQUESTS</span>
            <h2>{String(applications.length).padStart(2, '0')}</h2>
            <p>All applications</p>
          </article>

          <article className="dashboard-stat-card">
            <span>PENDING APPROVAL</span>
            <h2>{String(pendingCount).padStart(2, '0')}</h2>
            <p>Awaiting a decision</p>
          </article>

          <article className="dashboard-stat-card">
            <span>APPROVED BOOKINGS</span>
            <h2>{String(approvedCount).padStart(2, '0')}</h2>
            <p>Confirmed venue requests</p>
          </article>
        </section>

        <section className="dashboard-applications">
          <div className="section-heading">
            <div>
              <span className="section-label">YOUR ACTIVITY</span>
              <h2>Recent applications<span>.</span></h2>
            </div>

            <button
              className="text-button"
              onClick={() => setPage('applications')}
            >
              View all →
            </button>
          </div>

          {applications.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">▤</div>
              <h3>No applications yet</h3>
              <p>
                Your venue booking requests will appear here
                once you submit your first application.
              </p>
            </div>
          ) : (
            <div className="application-list">
              {applications.slice(0, 3).map((application) => (
                <article
                  className="application-card"
                  key={application.id}
                >
                  <div>
                    <h3>{application.eventName}</h3>
                    <p>
                      {application.venue} ·{' '}
                      {application.date ||
                        `${application.startDate} to ${application.endDate}`}
                    </p>
                  </div>

                  <span className="status-pending">
                    {application.status}
                  </span>
                </article>
              ))}
            </div>
          )}
        </section>
      </DashboardLayout>
    )
  }

  // NEW BOOKING PAGE
  if (page === 'new-booking') {
    return (
      <DashboardLayout page={page} setPage={setPage}>
        <header className="dashboard-header">
          <div>
            <span className="section-label">TEACHER WORKSPACE</span>
            <h1>New booking.</h1>
            <p>Submit a request to reserve a CS Academy venue.</p>
          </div>
        </header>

        <form className="booking-form" onSubmit={handleBookingSubmit}>
          <section className="booking-section">
            <span className="section-label">01 / REQUESTER DETAILS</span>
            <h2>Who is making this request?</h2>

            <div className="booking-grid">
              <div className="form-field">
                <label htmlFor="teacher">Teacher name *</label>
                <input
                  id="teacher"
                  name="teacher"
                  type="text"
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="department">Department *</label>
                <input
                  id="department"
                  name="department"
                  type="text"
                  placeholder="Enter your department"
                  required
                />
              </div>
            </div>
          </section>

          <section className="booking-section">
            <span className="section-label">02 / EVENT DETAILS</span>
            <h2>Tell us about your event.</h2>

            <div className="form-field">
              <label htmlFor="eventName">Event name *</label>
              <input
                id="eventName"
                name="eventName"
                type="text"
                placeholder="e.g. Annual Day Celebration"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="description">Event description *</label>
              <textarea
                id="description"
                name="description"
                rows="4"
                placeholder="Briefly describe the purpose of your event..."
                required
              />
            </div>

            <div className="booking-grid">
              <div className="form-field">
                <label htmlFor="venue">Select venue *</label>

                <select
                  id="venue"
                  name="venue"
                  required
                  value={selectedVenue}
                  onChange={(event) =>
                    setSelectedVenue(event.target.value)
                  }
                >
                  <option value="">Select a venue</option>

                  {venues.map((venue) => (
                    <option key={venue.number} value={venue.name}>
                      {venue.name} — {venue.capacity}
                    </option>
                  ))}
                </select>

                {selectedVenue && (
                  <p className="field-hint">
                    Maximum capacity: {venueCapacities[selectedVenue]} people.
                  </p>
                )}
              </div>

              <div className="form-field">
                <label htmlFor="attendance">Expected attendance *</label>

                <input
                  id="attendance"
                  name="attendance"
                  type="number"
                  min="1"
                  max={
                    selectedVenue
                      ? venueCapacities[selectedVenue]
                      : undefined
                  }
                  placeholder="Number of attendees"
                  required
                />

                <p className="field-hint">
                  {selectedVenue
                    ? `Maximum ${venueCapacities[selectedVenue]} attendees for ${selectedVenue}.`
                    : 'Select a venue first to see its maximum capacity.'}
                </p>
              </div>
            </div>
          </section>

          <section className="booking-section">
            <span className="section-label">03 / BOOKING SCHEDULE</span>
            <h2>When do you need the venue?</h2>

            <div className="booking-type-options">
              <label
                className={
                  bookingType === 'period'
                    ? 'booking-type selected'
                    : 'booking-type'
                }
              >
                <input
                  type="radio"
                  name="bookingTypeChoice"
                  value="period"
                  checked={bookingType === 'period'}
                  onChange={() => setBookingType('period')}
                />

                <span>
                  <strong>Period-wise</strong>
                  <small>Select one or more periods on a date.</small>
                </span>
              </label>

              <label
                className={
                  bookingType === 'day'
                    ? 'booking-type selected'
                    : 'booking-type'
                }
              >
                <input
                  type="radio"
                  name="bookingTypeChoice"
                  value="day"
                  checked={bookingType === 'day'}
                  onChange={() => setBookingType('day')}
                />

                <span>
                  <strong>Day-wise</strong>
                  <small>Request the venue for a full school day.</small>
                </span>
              </label>

              <label
                className={
                  bookingType === 'multi'
                    ? 'booking-type selected'
                    : 'booking-type'
                }
              >
                <input
                  type="radio"
                  name="bookingTypeChoice"
                  value="multi"
                  checked={bookingType === 'multi'}
                  onChange={() => setBookingType('multi')}
                />

                <span>
                  <strong>Multi-day</strong>
                  <small>Choose different periods for each date.</small>
                </span>
              </label>
            </div>

            {bookingType === 'period' && (
              <>
                <div className="form-field">
                  <label htmlFor="date">Booking date *</label>
                  <input
                    id="date"
                    name="date"
                    type="date"
                    required
                  />
                </div>

                <div className="form-field">
                  <label>Select periods *</label>
                  <p className="field-hint">
                    Select every period you need. Each period is 40 minutes.
                  </p>

                  <div className="period-grid">
                    {periods.map((period) => (
                      <label
                        className="period-option"
                        key={period.name}
                      >
                        <input
                          type="checkbox"
                          name="periods"
                          value={`${period.name} (${period.time})`}
                        />

                        <span className="period-details">
                          <strong>{period.name}</strong>
                          <small>{period.time}</small>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              </>
            )}

            {bookingType === 'day' && (
              <div className="form-field">
                <label htmlFor="date">Booking date *</label>
                <input
                  id="date"
                  name="date"
                  type="date"
                  required
                />

                <p className="field-hint">
                  This request is for the full permitted school day.
                </p>
              </div>
            )}

            {bookingType === 'multi' && (
              <div className="multi-day-booking">
                <div className="booking-grid">
                  <div className="form-field">
                    <label htmlFor="startDate">Start date *</label>

                    <input
                      id="startDate"
                      name="startDate"
                      type="date"
                      value={multiStartDate}
                      onChange={(event) => {
                        const newStart = event.target.value
                        setMultiStartDate(newStart)

                        if (multiEndDate && multiEndDate < newStart) {
                          setMultiEndDate('')
                        }

                        setMultiDayPeriods({})
                      }}
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="endDate">End date *</label>

                    <input
                      id="endDate"
                      name="endDate"
                      type="date"
                      min={multiStartDate || undefined}
                      value={multiEndDate}
                      onChange={(event) => {
                        setMultiEndDate(event.target.value)
                        setMultiDayPeriods({})
                      }}
                      required
                    />
                  </div>
                </div>

                {multiStartDate &&
                  multiEndDate &&
                  multiEndDate >= multiStartDate && (
                    <div className="multi-day-schedule">
                      <h3>Daily period selection</h3>

                      <p className="field-hint">
                        Select the start and end periods separately for
                        each day. All periods between your selections
                        will be included.
                      </p>

                      {getDatesBetween(
                        multiStartDate,
                        multiEndDate
                      ).map((date, index) => (
                        <div className="multi-day-row" key={date}>
                          <div className="multi-day-heading">
                            <span>DAY {index + 1}</span>
                            <strong>{date}</strong>
                          </div>

                          <div className="booking-grid">
                            <div className="form-field">
                              <label>From period *</label>

                              <select
                                value={
                                  multiDayPeriods[date]?.startPeriod || ''
                                }
                                onChange={(event) => {
                                  setMultiDayPeriods((previous) => ({
                                    ...previous,
                                    [date]: {
                                      ...previous[date],
                                      startPeriod: event.target.value,
                                    },
                                  }))
                                }}
                              >
                                <option value="">Select start period</option>

                                {periods.map((period, periodIndex) => (
                                  <option
                                    key={period.name}
                                    value={periodIndex + 1}
                                  >
                                    {period.name} — {period.time}
                                  </option>
                                ))}
                              </select>
                            </div>

                            <div className="form-field">
                              <label>To period *</label>

                              <select
                                value={
                                  multiDayPeriods[date]?.endPeriod || ''
                                }
                                onChange={(event) => {
                                  setMultiDayPeriods((previous) => ({
                                    ...previous,
                                    [date]: {
                                      ...previous[date],
                                      endPeriod: event.target.value,
                                    },
                                  }))
                                }}
                              >
                                <option value="">Select end period</option>

                                {periods.map((period, periodIndex) => (
                                  <option
                                    key={period.name}
                                    value={periodIndex + 1}
                                  >
                                    {period.name} — {period.time}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {multiDayPeriods[date]?.startPeriod &&
                            multiDayPeriods[date]?.endPeriod && (
                              <p className="field-hint">
                                Selected: Period{' '}
                                {multiDayPeriods[date].startPeriod}
                                {' '}to Period{' '}
                                {multiDayPeriods[date].endPeriod}
                              </p>
                            )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>
            )}
          </section>

          <section className="booking-section">
            <span className="section-label">04 / RESOURCE REQUIREMENTS</span>
            <h2>What arrangements are needed?</h2>

            <div className="booking-grid">
              <div className="form-field">
                <label htmlFor="microphone">Microphones required? *</label>
                <select
                  id="microphone"
                  name="microphone"
                  defaultValue="No"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="microphoneQuantity">
                  Number of microphones
                </label>
                <input
                  id="microphoneQuantity"
                  name="microphoneQuantity"
                  type="number"
                  min="0"
                  defaultValue="0"
                />
              </div>

              <div className="form-field">
                <label htmlFor="chairs">Additional chairs required? *</label>
                <select
                  id="chairs"
                  name="chairs"
                  defaultValue="No"
                >
                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select>
              </div>

              <div className="form-field">
                <label htmlFor="chairQuantity">
                  Number of additional chairs
                </label>
                <input
                  id="chairQuantity"
                  name="chairQuantity"
                  type="number"
                  min="0"
                  defaultValue="0"
                />
              </div>
            </div>

            <div className="form-field">
              <label htmlFor="additionalRequirements">
                Additional requirements or notes
              </label>

              <textarea
                id="additionalRequirements"
                name="additionalRequirements"
                rows="4"
                placeholder="Mention any other arrangements or special requirements..."
              />
            </div>
          </section>

          <div className="booking-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={() => setPage('dashboard')}
            >
              Cancel
            </button>

            <button type="submit" className="primary-button">
              Submit Application →
            </button>
          </div>
        </form>
      </DashboardLayout>
    )
  }

  // MY APPLICATIONS PAGE
  if (page === 'applications') {
    return (
      <DashboardLayout page={page} setPage={setPage}>
        <header className="dashboard-header">
          <div>
            <span className="section-label">
              TEACHER WORKSPACE
            </span>

            <h1>My applications.</h1>
            <p>View and track your submitted venue requests.</p>
          </div>
        </header>

        {applications.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">▤</div>
            <h3>No applications yet</h3>
            <p>Your submitted booking requests will appear here.</p>

            <button
              className="primary-button"
              onClick={() => setPage('new-booking')}
            >
              + Create a booking request
            </button>
          </div>
        ) : (
          <div className="application-list">
            {applications.map((application) => (
              <article
                className="application-card application-detail"
                key={application.id}
              >
                <div className="application-card-heading">
                  <div>
                    <span className="section-label">
                      APPLICATION #{String(application.id).slice(-6)}
                    </span>

                    <h2>{application.eventName}</h2>
                    <p>{application.venue}</p>
                  </div>

                  <span className="status-pending">
                    {application.status}
                  </span>
                </div>

                <div className="application-information">
                  <p><strong>Teacher:</strong> {application.teacher}</p>
                  <p><strong>Department:</strong> {application.department}</p>
                  <p><strong>Booking type:</strong> {application.bookingType}</p>

                  <p>
                    <strong>Date:</strong>{' '}
                    {application.bookingType === 'multi'
                      ? `${application.startDate} to ${application.endDate}`
                      : application.date}
                  </p>

                  {application.bookingType === 'period' && (
                    <p>
                      <strong>Periods:</strong>{' '}
                      {application.periods.join(', ')}
                    </p>
                  )}

                  {application.bookingType === 'multi' && (
                    <div className="application-multi-schedule">
                      <strong>Daily schedule:</strong>

                      {application.multiDaySchedule.map((day, index) => (
                        <div
                          className="multi-day-summary"
                          key={day.date}
                        >
                          <strong>
                            Day {index + 1} — {day.date}
                          </strong>

                          <p>
                            Period {day.startPeriod} to Period {day.endPeriod}
                          </p>

                          <p>
                            {day.periods[0].time.split(' – ')[0]}
                            {' – '}
                            {day.periods[day.periods.length - 1].time.split(' – ')[1]}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  <p>
                    <strong>Expected attendance:</strong>{' '}
                    {application.attendance}
                  </p>

                  <p>
                    <strong>Microphones:</strong>{' '}
                    {application.microphone} ({application.microphoneQuantity})
                  </p>

                  <p>
                    <strong>Additional chairs:</strong>{' '}
                    {application.chairs} ({application.chairQuantity})
                  </p>
                </div>

                <div className="approval-progress">
                  <h3>Approval progress</h3>

                  <div className="approval-stage-list">
                    {[
                      'Initial Approval',
                      'Subject Head Approval',
                      'Principal Approval',
                      'Event Coordinator Approval',
                    ].map((stage, index) => (
                      <div className="approval-stage" key={stage}>
                        <span className="stage-number">
                          {index + 1}
                        </span>

                        <span>{stage}</span>

                        <span className="stage-status">
                          {index === 0 ? 'Pending' : 'Waiting'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <p className="field-hint">
                    Approval statuses are sample frontend states until
                    the approval workflow is connected to the backend.
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}

        <button
          className="primary-button applications-new-button"
          onClick={() => setPage('new-booking')}
        >
          + New Booking
        </button>
      </DashboardLayout>
    )
  }

  // VENUE CALENDAR PAGE
  if (page === 'calendar') {
    return (
      <DashboardLayout page={page} setPage={setPage}>
        <header className="dashboard-header">
          <div>
            <span className="section-label">
              {userRole === 'admin'
                ? 'ADMINISTRATOR WORKSPACE'
                : 'TEACHER WORKSPACE'}
            </span>

            <h1>Venue calendar.</h1>

            <p>
              View pending requests and approved venue bookings.
            </p>
          </div>
        </header>

        <Calendar applications={applications} />
      </DashboardLayout>
    )
  }

  // HOME PAGE
  return (
    <div className="app">
      <nav className="navbar">
        <div className="brand">
          <div className="brand-icon">CS</div>

          <div>
            <h2>CS VENUE</h2>
            <span>MANAGEMENT PORTAL</span>
          </div>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#venues">Our Venues</a>
          <a href="#about">About</a>
        </div>

        <button
          className="login-button"
          onClick={() => setPage('login')}
        >
          Login <span>↗</span>
        </button>
      </nav>

      <main>
        <section className="hero-section" id="home">
          <div className="hero-content">
            <div className="eyebrow">
              <span className="status-dot"></span>
              CS ACADEMY · VENUE MANAGEMENT
            </div>

            <h1>
              Every event
              <br />
              deserves the
              <br />
              <span>right space.</span>
            </h1>

            <p>
              One centralized platform to request venues,
              coordinate arrangements and keep every
              school event running smoothly.
            </p>

            <div className="hero-actions">
              <button
                className="primary-button"
                onClick={() => setPage('login')}
              >
                Access Portal <span>↗</span>
              </button>

              <a href="#venues" className="secondary-link">
                Explore venues ↓
              </a>
            </div>
          </div>

          <div className="hero-visual">
            <div className="visual-glow"></div>

            <div className="visual-card">
              <span className="visual-label">
                THE CS ACADEMY SPACES
              </span>

              <div className="visual-symbol">CS</div>

              <div className="visual-bottom">
                <div>
                  <span>BUILT FOR</span>
                  <h3>Ideas. Events. Experiences.</h3>
                </div>

                <span className="visual-arrow">↗</span>
              </div>
            </div>

            <div className="floating-tag">
              <span className="status-dot"></span>
              One unified booking system
            </div>
          </div>
        </section>

        <section className="stats-section">
          <div className="stat">
            <h2>04</h2>
            <span>AVAILABLE VENUES</span>
          </div>

          <div className="stat">
            <h2>01</h2>
            <span>CENTRALIZED PORTAL</span>
          </div>

          <div className="stat">
            <h2>100%</h2>
            <span>ORGANIZED WORKFLOW</span>
          </div>

          <div className="stat-note">
            Simplifying event coordination
            <br />
            across CS Academy.
          </div>
        </section>

        <section className="venues-section" id="venues">
          <div className="section-heading">
            <div>
              <span className="section-label">FIND YOUR SPACE</span>
              <h2>Explore our venues<span>.</span></h2>
            </div>

            <p>
              The right environment for every
              gathering, presentation and event.
            </p>
          </div>

          <div className="venue-grid">
            {venues.map((venue) => (
              <article
                className={`venue-card ${venue.accent}`}
                key={venue.number}
              >
                <div className="venue-top">
                  <span>{venue.number} / 04</span>
                  <span className="venue-icon">{venue.icon}</span>
                </div>

                <div className="venue-details">
                  <span className="venue-type">{venue.type}</span>
                  <h3>{venue.name}</h3>

                  <div className="venue-footer">
                    <span>{venue.capacity}</span>
                    <span className="venue-arrow">↗</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <footer id="about">
          <div className="footer-brand">CS VENUE MANAGEMENT</div>
          <span>Designed for smoother school events.</span>
          <span>CS Academy</span>
        </footer>
      </main>
    </div>
  )
}


export default App
