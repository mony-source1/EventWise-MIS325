// mockData.js: sample events shown the first time someone opens EventWise
// (and again after clicking "Reset demo data").
//
// Dates are written as "days from today" so the samples always look current:
// an event "in 18 days" stays 18 days away no matter when the demo is loaded.
// Together the samples show off every feature, including the warnings:
//   - Networking Night: one overdue task and one risk without a backup plan
//   - Resume Workshop: over budget
//   - Club Banquet: well organized, everything on track

// Returns the date `days` from today as "YYYY-MM-DD" (negative = in the past).
function daysFromToday(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${month}-${day}`;
}

// Builds a fresh copy of the sample events (called each time, so dates are recalculated).
export function createSampleEvents() {
  const createdAt = new Date().toISOString();

  return [
    {
      id: 'sample-networking-night',
      name: 'MIS Student Networking Night',
      date: daysFromToday(18),
      location: 'Todd Hall Atrium',
      budget: 1200,
      description: 'An evening for MIS students to meet local employers, alumni and faculty.',
      eventType: 'Other', // neutral default; the user picks a type with Edit
      createdAt,
      expenses: [
        { id: 'nn-exp-1', description: 'Atrium booking fee', category: 'Venue', amount: 300, date: daysFromToday(-10) },
        { id: 'nn-exp-2', description: 'Catered appetizers', category: 'Food & Drink', amount: 420, date: daysFromToday(-4) },
        { id: 'nn-exp-3', description: 'Table centerpieces', category: 'Decorations', amount: 85, date: daysFromToday(-3) },
        { id: 'nn-exp-4', description: 'Name tags and lanyards', category: 'Supplies', amount: 40.5, date: daysFromToday(-2) },
      ],
      guests: [
        { id: 'nn-g-1', name: 'Dr. Maria Rivera', email: 'm.rivera@example.com', phone: '', partySize: 1, rsvp: 'Yes' },
        { id: 'nn-g-2', name: 'Jordan Lee', email: 'jordan.lee@example.com', phone: '', partySize: 1, rsvp: 'Yes' },
        { id: 'nn-g-3', name: 'Priya Shah', email: '', phone: '509-555-0142', partySize: 2, rsvp: 'Yes' },
        { id: 'nn-g-4', name: 'Sam Okafor', email: 'sam.okafor@example.com', phone: '', partySize: 1, rsvp: 'Maybe' },
        { id: 'nn-g-5', name: 'Taylor Nguyen', email: '', phone: '', partySize: 1, rsvp: 'Pending' },
        { id: 'nn-g-6', name: 'Chris Morales', email: 'chris.m@example.com', phone: '', partySize: 1, rsvp: 'No' },
      ],
      tasks: [
        { id: 'nn-t-1', title: 'Book the atrium', dueDate: daysFromToday(-12), priority: 'High', done: true },
        { id: 'nn-t-2', title: 'Invite employer partners', dueDate: daysFromToday(-2), priority: 'High', done: false },
        { id: 'nn-t-3', title: 'Order appetizers', dueDate: daysFromToday(-5), priority: 'Medium', done: true },
        { id: 'nn-t-4', title: 'Print name tags', dueDate: daysFromToday(15), priority: 'Low', done: false },
        { id: 'nn-t-5', title: 'Post event on club social media', dueDate: daysFromToday(5), priority: 'Medium', done: false },
      ],
      risks: [
        { id: 'nn-r-1', description: 'Low student turnout', likelihood: 'Medium', impact: 'High', backupPlan: 'Offer extra credit with faculty approval and send a reminder email two days before.' },
        { id: 'nn-r-2', description: 'Employer cancels last minute', likelihood: 'Low', impact: 'Medium', backupPlan: '' },
      ],
    },
    {
      id: 'sample-resume-workshop',
      name: 'Resume Review Workshop',
      date: daysFromToday(7),
      location: 'Carson Center, Room 210',
      budget: 300,
      description: 'Hands-on workshop where students get feedback on their resumes.',
      eventType: 'Other', // neutral default; the user picks a type with Edit
      createdAt,
      expenses: [
        { id: 'rw-exp-1', description: 'Pizza for attendees', category: 'Food & Drink', amount: 185, date: daysFromToday(-1) },
        { id: 'rw-exp-2', description: 'Printed resume guides', category: 'Supplies', amount: 95, date: daysFromToday(-1) },
        { id: 'rw-exp-3', description: 'Projector rental', category: 'Other', amount: 45, date: daysFromToday(0) },
      ],
      guests: [
        { id: 'rw-g-1', name: 'Alex Kim', email: 'alex.kim@example.com', phone: '', partySize: 1, rsvp: 'Yes' },
        { id: 'rw-g-2', name: 'Morgan Davis', email: '', phone: '', partySize: 1, rsvp: 'Yes' },
        { id: 'rw-g-3', name: 'Jamie Patel', email: 'jamie.p@example.com', phone: '', partySize: 1, rsvp: 'Pending' },
      ],
      tasks: [
        { id: 'rw-t-1', title: 'Reserve the room', dueDate: daysFromToday(-6), priority: 'High', done: true },
        { id: 'rw-t-2', title: 'Recruit 3 volunteer reviewers', dueDate: daysFromToday(3), priority: 'High', done: false },
        { id: 'rw-t-3', title: 'Print sign-in sheet', dueDate: daysFromToday(6), priority: 'Low', done: false },
      ],
      risks: [
        { id: 'rw-r-1', description: 'Not enough reviewers', likelihood: 'Medium', impact: 'Medium', backupPlan: 'Ask the Career Center to send one staff reviewer.' },
      ],
    },
    {
      id: 'sample-club-banquet',
      name: 'End-of-Semester Club Banquet',
      date: daysFromToday(40),
      location: 'CUB Senior Ballroom',
      budget: 2500,
      description: 'Annual dinner to celebrate club members, officers and faculty advisors.',
      eventType: 'Other', // neutral default; the user picks a type with Edit
      createdAt,
      expenses: [
        { id: 'cb-exp-1', description: 'Ballroom rental', category: 'Venue', amount: 900, date: daysFromToday(-20) },
        { id: 'cb-exp-2', description: 'Catering deposit', category: 'Food & Drink', amount: 600, date: daysFromToday(-8) },
        { id: 'cb-exp-3', description: 'DJ booking', category: 'Entertainment', amount: 250, date: daysFromToday(-6) },
      ],
      guests: [
        { id: 'cb-g-1', name: 'Prof. Daniel Brooks', email: 'd.brooks@example.com', phone: '', partySize: 2, rsvp: 'Yes' },
        { id: 'cb-g-2', name: 'Avery Johnson', email: '', phone: '', partySize: 1, rsvp: 'Yes' },
        { id: 'cb-g-3', name: 'Riley Chen', email: 'riley.chen@example.com', phone: '', partySize: 2, rsvp: 'Yes' },
        { id: 'cb-g-4', name: 'Casey Wright', email: '', phone: '509-555-0178', partySize: 1, rsvp: 'Maybe' },
        { id: 'cb-g-5', name: 'Drew Martinez', email: '', phone: '', partySize: 1, rsvp: 'Pending' },
        { id: 'cb-g-6', name: 'Jordan Ellis', email: 'j.ellis@example.com', phone: '', partySize: 1, rsvp: 'Pending' },
      ],
      tasks: [
        { id: 'cb-t-1', title: 'Book the ballroom', dueDate: daysFromToday(-21), priority: 'High', done: true },
        { id: 'cb-t-2', title: 'Choose catering menu', dueDate: daysFromToday(-9), priority: 'High', done: true },
        { id: 'cb-t-3', title: 'Order officer awards', dueDate: daysFromToday(20), priority: 'Medium', done: false },
        { id: 'cb-t-4', title: 'Create seating chart', dueDate: daysFromToday(35), priority: 'Low', done: false },
      ],
      risks: [
        { id: 'cb-r-1', description: 'Snow makes travel difficult', likelihood: 'Medium', impact: 'High', backupPlan: 'Set a decision deadline the morning of the event and move to a later date if roads are unsafe.' },
        { id: 'cb-r-2', description: 'Caterer runs late', likelihood: 'Low', impact: 'Medium', backupPlan: 'Start with awards first and serve dinner after.' },
        { id: 'cb-r-3', description: 'Sound system fails', likelihood: 'Low', impact: 'Low', backupPlan: 'Borrow a portable speaker from the CUB front desk.' },
      ],
    },
  ];
}
