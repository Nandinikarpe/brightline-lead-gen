require("dotenv").config();
const db = require("./index");

const sample = [
  ["Sarah Mitchell", "sarah.mitchell@evergreenfoods.com", "+1 415 555 0132", "Evergreen Foods", "Marketing Strategy", "We're launching a new product line and need help with go-to-market positioning.", "New"],
  ["David Chen", "dchen@apexlogistics.io", "+1 212 555 0198", "Apex Logistics", "Operations Support", "Looking to streamline our warehouse scheduling process.", "Contacted"],
  ["Priya Nair", "priya.nair@brightpath.co", "+1 650 555 0147", "BrightPath Tutoring", "Brand & Growth Advisory", "Need a brand refresh ahead of our Series A raise.", "Qualified"],
  ["Marcus Webb", "marcus@webbconstruction.com", "+1 312 555 0110", "Webb Construction", "Financial Planning", "Want a second opinion on our cash flow forecasting model.", "Lost"],
  ["Elena Torres", "elena.torres@lumingroup.com", "+1 646 555 0177", "Lumin Group", "Marketing Strategy", "Interested in a full digital marketing audit for Q1.", "New"],
];

const insert = db.prepare(`
  INSERT INTO leads (full_name, email, phone, company, service, message, status)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const count = db.prepare("SELECT COUNT(*) AS n FROM leads").get().n;
if (count > 0) {
  console.log(`leads table already has ${count} row(s) — skipping seed.`);
} else {
  sample.forEach((row) => insert.run(...row));
  console.log(`Inserted ${sample.length} sample leads.`);
}
