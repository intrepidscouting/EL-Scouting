// Choices for the competition dropdowns. Each dropdown also has "Other…" for anything not listed.

// Countries most often scouted appear first, then every country A–Z.
export const COUNTRIES_TOP = ["Morocco", "England", "Spain", "France", "Germany", "Italy", "Portugal", "Netherlands", "Belgium", "Nigeria", "Ghana", "Senegal", "Egypt", "Algeria", "Tunisia", "Côte d'Ivoire", "Cameroon", "South Africa", "Brazil", "Argentina", "United States"];

export const COUNTRIES = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria",
  "Azerbaijan", "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia",
  "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi", "Cabo Verde", "Cambodia",
  "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo", "Costa Rica",
  "Côte d'Ivoire", "Croatia", "Cuba", "Curaçao", "Cyprus", "Czechia", "DR Congo", "Denmark", "Djibouti", "Dominica",
  "Dominican Republic", "Ecuador", "Egypt", "El Salvador", "England", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini",
  "Ethiopia", "Faroe Islands", "Fiji", "Finland", "France", "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Gibraltar",
  "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana", "Haiti", "Honduras", "Hong Kong", "Hungary", "Iceland",
  "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy", "Jamaica", "Japan", "Jordan", "Kazakhstan", "Kenya",
  "Kosovo", "Kuwait", "Kyrgyzstan", "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania",
  "Luxembourg", "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Mauritania", "Mauritius", "Mexico", "Moldova",
  "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar", "Namibia", "Nepal", "Netherlands", "New Zealand",
  "Nicaragua", "Niger", "Nigeria", "North Korea", "North Macedonia", "Northern Ireland", "Norway", "Oman", "Pakistan",
  "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal", "Puerto Rico", "Qatar",
  "Romania", "Russia", "Rwanda", "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "San Marino",
  "São Tomé and Príncipe", "Saudi Arabia", "Scotland", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore",
  "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Korea", "South Sudan", "Spain", "Sri Lanka",
  "Sudan", "Suriname", "Sweden", "Switzerland", "Syria", "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo",
  "Trinidad and Tobago", "Tunisia", "Türkiye", "Turkmenistan", "Uganda", "Ukraine", "United Arab Emirates", "United States",
  "Uruguay", "Uzbekistan", "Vanuatu", "Venezuela", "Vietnam", "Wales", "Yemen", "Zambia", "Zimbabwe",
];

// For competitions that span countries.
export const REGIONS = ["International", "Africa (CAF)", "Asia (AFC)", "Europe (UEFA)", "North & Central America (CONCACAF)", "Oceania (OFC)", "South America (CONMEBOL)"];

/** Seasons around today: split seasons (2026/27) and calendar years (2026) for summer leagues and tournaments. */
export function seasonOptions(now = new Date()) {
  // A split season starts in July: in November 2026 the current season is 2026/27.
  const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
  const split = [];
  for (let y = start + 1; y >= start - 5; y--) split.push(`${y}/${String((y + 1) % 100).padStart(2, "0")}`);
  const year = now.getFullYear();
  const cal = [];
  for (let y = year + 1; y >= year - 5; y--) cal.push(String(y));
  return { split, cal, current: `${start}/${String((start + 1) % 100).padStart(2, "0")}` };
}

export const AGE_GROUPS = ["Senior", "U23", "U21", "U20", "U19", "U18", "U17", "U16", "U15", "U14", "U13", "U12", "U11", "U10"];
