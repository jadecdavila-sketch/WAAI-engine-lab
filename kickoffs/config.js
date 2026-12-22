// Edit this file to change the kickoff times or the Google Sheet connection.
// Times are Eastern, 24-hour. Keep each id unique. Changing an id drops the picks saved for it.
window.KICKOFFS = {
  // Paste the Apps Script web app URL here (it ends in /exec).
  endpoint: "",
  minutes: 30,
  pods: {
    sales: {
      name: "Sales process",
      options: [
        { id: "sales-0103-1800", date: "2027-01-03", start: "18:00" },
        { id: "sales-0104-1200", date: "2027-01-04", start: "12:00" },
        { id: "sales-0105-0930", date: "2027-01-05", start: "09:30" }
      ]
    },
    volunteer: {
      name: "Volunteer matching",
      options: [
        { id: "vol-0103-1700", date: "2027-01-03", start: "17:00" },
        { id: "vol-0104-1300", date: "2027-01-04", start: "13:00" },
        { id: "vol-0105-1600", date: "2027-01-05", start: "16:00" }
      ]
    },
    programs: {
      name: "Programs team",
      options: [
        { id: "prog-0103-1900", date: "2027-01-03", start: "19:00" },
        { id: "prog-0104-1800", date: "2027-01-04", start: "18:00" },
        { id: "prog-0105-1430", date: "2027-01-05", start: "14:30" }
      ]
    },
    directory: {
      name: "Member directory",
      options: [
        { id: "dir-0103-2000", date: "2027-01-03", start: "20:00" },
        { id: "dir-0104-1400", date: "2027-01-04", start: "14:00" },
        { id: "dir-0105-1700", date: "2027-01-05", start: "17:00" }
      ]
    }
  }
};
