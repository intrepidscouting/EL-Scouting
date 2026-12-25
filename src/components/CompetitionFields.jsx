import { useState } from "react";
import { AGE_GROUPS, COUNTRIES, COUNTRIES_TOP, REGIONS, seasonOptions } from "../lib/options";

const OTHER = "__other";

/** A dropdown with an "Other…" choice that opens a text box for anything not in the list. */
function SelectOther({ id, label, value, onChange, groups, placeholder }) {
  const all = groups.flatMap(([, opts]) => opts);
  const [typing, setTyping] = useState(() => !!value && !all.includes(value));
  return (
    <label className="f">{label}
      <select id={id} value={typing ? OTHER : value || ""} onChange={(e) => {
        if (e.target.value === OTHER) { setTyping(true); onChange(""); }
        else { setTyping(false); onChange(e.target.value); }
      }}>
        <option value="">–</option>
        {groups.map(([g, opts]) => (g
          ? <optgroup key={g} label={g}>{opts.map((o) => <option key={g + o} value={o}>{o}</option>)}</optgroup>
          : opts.map((o) => <option key={o} value={o}>{o}</option>)))}
        <option value={OTHER}>Other…</option>
      </select>
      {typing && <input type="text" aria-label={`${label} (other)`} value={value || ""} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} autoFocus />}
    </label>
  );
}

/** Name, country, season, age group and tier for adding or editing a competition. */
export default function CompetitionFields({ form, setForm }) {
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v }));
  const seasons = seasonOptions();
  return (
    <div className="grid4">
      <label className="f" style={{ gridColumn: "span 2" }}>Name
        <input type="text" required value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="e.g. Botola Pro Women" /></label>
      <SelectOther id="cCountry" label="Country" value={form.country} onChange={set("country")} placeholder="Type the country"
        groups={[["Most scouted", COUNTRIES_TOP], ["Regions", REGIONS], ["All countries", COUNTRIES]]} />
      <SelectOther id="cSeason" label="Season" value={form.season} onChange={set("season")} placeholder="e.g. Spring 2027"
        groups={[["Split seasons (Aug–May)", seasons.split], ["Calendar year / tournament", seasons.cal]]} />
      <SelectOther id="cAge" label="Age group" value={form.age_group} onChange={set("age_group")} placeholder="e.g. U19 Elite"
        groups={[["", AGE_GROUPS]]} />
      <label className="f">Level tier (1 = top)
        <select value={form.tier || ""} onChange={(e) => set("tier")(e.target.value)}>
          <option value="">–</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n}</option>)}
        </select></label>
    </div>
  );
}

export const blankCompetition = () => ({ name: "", country: "", season: seasonOptions().current, age_group: "Senior", tier: "" });
