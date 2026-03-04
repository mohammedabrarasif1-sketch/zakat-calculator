import { useState, useMemo, useCallback } from "react";

// ─── CONSTANTS ──────────────────────────────────────────────────────────────
const GOLD_24K = 16158;
const GOLD_22K = GOLD_24K * 0.9167;
const GOLD_18K = GOLD_24K * 0.75;
const SILVER_G = 284.90;
const GOLD_NISAB_G = 85;
const SILVER_NISAB_G = 595;
const ZAKAT_RATE = 0.025;
const USD_INR = 83.5;
const AED_INR = 22.73;
const EUR_INR = 90.2;
const GBP_INR = 105.8;

const fmtINR = (n) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
const fmtNum = (n) => new Intl.NumberFormat("en-IN").format(n || 0);

// ─── RAMADAN COUNTDOWN ────────────────────────────────────────────────────────
function getRamadanInfo() {
  // Ramadan 2026 starts around Feb 17 2026
  const ramStart = new Date("2026-02-17");
  const ramEnd = new Date("2026-03-18");
  const now = new Date();
  if (now >= ramStart && now <= ramEnd) return { inRamadan: true, daysLeft: Math.ceil((ramEnd - now) / 86400000) };
  const next = now < ramStart ? ramStart : new Date("2027-02-06");
  return { inRamadan: false, daysTo: Math.ceil((next - now) / 86400000), nextStart: next };
}

// ─── REUSABLE COMPONENTS ─────────────────────────────────────────────────────
const Tooltip = ({ text }) => (
  <span className="tooltip-wrap">
    <span className="tooltip-icon">?</span>
    <span className="tooltip-box">{text}</span>
  </span>
);

function NumInput({ label, sublabel, value, onChange, unit = "₹", suffix, note, tooltip, highlight, disabled }) {
  return (
    <div className={`ni ${highlight ? "ni-hl" : ""} ${disabled ? "ni-disabled" : ""}`}>
      <div className="ni-label">
        <span>{label}</span>
        {tooltip && <Tooltip text={tooltip} />}
        {sublabel && <div className="ni-sub">{sublabel}</div>}
        {note && <div className="ni-note">{note}</div>}
      </div>
      <div className="ni-control">
        {unit === "₹" && <span className="ni-prefix">₹</span>}
        <input
          type="number" min="0" disabled={disabled}
          value={value || ""}
          onChange={e => onChange(parseFloat(e.target.value) || 0)}
          placeholder="0"
          className="ni-input"
        />
        {suffix && <span className="ni-suffix">{suffix}</span>}
      </div>
    </div>
  );
}

function Section({ id, icon, title, sub, children, total, badge, warn }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={`sec ${warn ? "sec-warn" : ""}`} id={id}>
      <div className="sec-hd" onClick={() => setOpen(o => !o)}>
        <span className="sec-ico">{icon}</span>
        <div className="sec-hd-txt">
          <div className="sec-title">{title}{badge && <span className="sec-badge">{badge}</span>}</div>
          {sub && <div className="sec-sub">{sub}</div>}
        </div>
        <div className="sec-hd-r">
          {total > 0 && <span className="sec-tot">{fmtINR(total)}</span>}
          <span className={`chev ${open ? "chev-open" : ""}`}>▾</span>
        </div>
      </div>
      {open && <div className="sec-body">{children}</div>}
    </div>
  );
}

function InfoBox({ children, type = "info" }) {
  const icons = { info: "📖", warn: "⚠️", tip: "💡", scholar: "🕌" };
  return <div className={`info-box ib-${type}`}><span className="ib-icon">{icons[type]}</span><div>{children}</div></div>;
}

function Toggle({ label, checked, onChange, sublabel }) {
  return (
    <div className="toggle-row">
      <div>
        <div className="toggle-label">{label}</div>
        {sublabel && <div className="toggle-sub">{sublabel}</div>}
      </div>
      <div className={`toggle-track ${checked ? "toggle-on" : ""}`} onClick={() => onChange(!checked)}>
        <div className="toggle-thumb" />
      </div>
    </div>
  );
}

function ScholarNote({ hanafi, others }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="scholar-note">
      <button className="scholar-btn" onClick={() => setOpen(o => !o)}>🕌 Scholarly Opinions {open ? "▴" : "▾"}</button>
      {open && <div className="scholar-body">
        {hanafi && <div><strong>Hanafi (predominant in India):</strong> {hanafi}</div>}
        {others && <div style={{ marginTop: 6 }}><strong>Other views:</strong> {others}</div>}
      </div>}
    </div>
  );
}



// ═══════════════════════════════════════════════════════════════════════════════
// MAIN APP
// ═══════════════════════════════════════════════════════════════════════════════
export default function ZakatCalc() {
  const [tab, setTab] = useState(0);
  const [nisabBasis, setNisabBasis] = useState("silver");
  const [nriMode, setNriMode] = useState(false);
  const [jewelleryExempt, setJewelleryExempt] = useState(false);
  const [madhab, setMadhab] = useState("hanafi");

  // ── GOLD ──
  const [g24, setG24] = useState(0);
  const [g22, setG22] = useState(0);
  const [g18, setG18] = useState(0);
  const [gEtf, setGEtf] = useState(0);
  const [gSgb, setGSgb] = useState(0);
  const [sgbInterest, setSgbInterest] = useState(0);
  const [jewExemptGrams, setJewExemptGrams] = useState(0);

  // ── SILVER ──
  const [silvG, setSilvG] = useState(0);

  // ── CASH & BANK ──
  const [cashHome, setCashHome] = useState(0);
  const [savingsAcc, setSavingsAcc] = useState(0);
  const [currentAcc, setCurrentAcc] = useState(0);
  const [fdPrincipal, setFdPrincipal] = useState(0);
  const [fdInterest, setFdInterest] = useState(0);
  const [nrePrincipal, setNrePrincipal] = useState(0);
  const [fcnrUsd, setFcnrUsd] = useState(0);
  const [fcnrAed, setFcnrAed] = useState(0);
  const [fcnrEur, setFcnrEur] = useState(0);
  const [fcnrGbp, setFcnrGbp] = useState(0);
  const [foreignCash, setForeignCash] = useState(0);

  // ── BUSINESS ──
  const [bizInventory, setBizInventory] = useState(0);
  const [bizReceivables, setBizReceivables] = useState(0);
  const [bizCash, setBizCash] = useState(0);
  const [chitFund, setChitFund] = useState(0);

  // ── INVESTMENTS ──
  const [sharesVal, setSharesVal] = useState(0);
  const [mfVal, setMfVal] = useState(0);
  const [ppfAccessible, setPpfAccessible] = useState(0);
  const [nps, setNps] = useState(0);
  const [ulipSurrender, setUlipSurrender] = useState(0);
  const [crypto, setCrypto] = useState(0);
  const [nsc, setNsc] = useState(0);
  const [gratuity, setGratuity] = useState(0);

  // ── ESOPs ──
  // RSUs — vested & delivered to demat: fully zakatable at market value
  const [rsuVestedVal, setRsuVestedVal] = useState(0);
  // Stock options exercised — now actual shares in demat: fully zakatable
  const [esopExercisedVal, setEsopExercisedVal] = useState(0);
  // Vested but unexercised options: intrinsic value (market price − strike price) per share
  const [esopVestedShares, setEsopVestedShares] = useState(0);   // number of vested unexercised options
  const [esopMarketPrice, setEsopMarketPrice] = useState(0);      // current market price per share
  const [esopStrikePrice, setEsopStrikePrice] = useState(0);      // strike / exercise price per share
  // ESPP shares held: fully zakatable at current market value
  const [esppVal, setEsppVal] = useState(0);
  // Unvested options / RSUs — entered for awareness, NOT zakatable
  const [esopUnvestedVal, setEsopUnvestedVal] = useState(0);
  // Scholar preference for vested-unexercised treatment
  const [esopConservative, setEsopConservative] = useState(true);

  // ── REAL ESTATE ──
  const [investPropVal, setInvestPropVal] = useState(0);
  const [rentalIncome, setRentalIncome] = useState(0);
  const [propAdvDeposit, setPropAdvDeposit] = useState(0);

  // ── OTHER INCOME / ASSETS ──
  const [pendingSalary, setPendingSalary] = useState(0);
  const [royalties, setRoyalties] = useState(0);
  const [loansGiven, setLoansGiven] = useState(0);
  const [badDebt, setBadDebt] = useState(0);
  const [otherAssets, setOtherAssets] = useState(0);
  const [advDeposit, setAdvDeposit] = useState(0);

  // ── LIABILITIES ──
  const [debtsOwed, setDebtsOwed] = useState(0);
  const [monthExpenses, setMonthExpenses] = useState(0);
  const [taxDue, setTaxDue] = useState(0);
  const [otherLiab, setOtherLiab] = useState(0);

  // ── HAWL ──
  const [hawlDate, setHawlDate] = useState("");

  // ─── CALCULATIONS ──────────────────────────────────────────────────────────
  const calc = useMemo(() => {
    const jewExemptVal = jewelleryExempt ? (jewExemptGrams * GOLD_22K) : 0;
    const goldRaw = g24 * GOLD_24K + g22 * GOLD_22K + g18 * GOLD_18K;
    const goldVal = Math.max(0, goldRaw - jewExemptVal);
    const goldEtfVal = gEtf;
    const goldSgbVal = gSgb;
    const goldTotal = goldVal + goldEtfVal + goldSgbVal;

    const silverVal = silvG * SILVER_G;

    const fcnrINR = fcnrUsd * USD_INR + fcnrAed * AED_INR + fcnrEur * EUR_INR + fcnrGbp * GBP_INR;
    const cashTotal = cashHome + savingsAcc + currentAcc + fdPrincipal + nrePrincipal + fcnrINR + foreignCash;

    const bizTotal = bizInventory + bizReceivables + bizCash + chitFund;

    const investTotal = sharesVal + mfVal + ppfAccessible + nps + ulipSurrender + crypto + nsc + gratuity;

    // ESOP calculations
    const esopIntrinsicPerShare = Math.max(0, esopMarketPrice - esopStrikePrice);
    const esopVestedIntrinsicTotal = esopVestedShares * esopIntrinsicPerShare;
    // Conservative (majority view): vested-unexercised intrinsic value is zakatable
    // Lenient view: only zakatable once exercised (shares received)
    const esopVestedZakatable = esopConservative ? esopVestedIntrinsicTotal : 0;
    const esopTotal = rsuVestedVal + esopExercisedVal + esopVestedZakatable + esppVal;
    // esopUnvestedVal is tracked but never added to zakatable wealth

    const realEstateTotal = investPropVal + rentalIncome + propAdvDeposit;

    const otherTotal = pendingSalary + royalties + loansGiven + advDeposit + otherAssets;
    // bad debt is excluded from zakatable
    const interestToExclude = fdInterest + sgbInterest;

    const totalAssets = goldTotal + silverVal + cashTotal + bizTotal + investTotal + esopTotal + realEstateTotal + otherTotal;
    const totalLiab = debtsOwed + monthExpenses + taxDue + otherLiab;
    const net = Math.max(0, totalAssets - totalLiab - interestToExclude);

    const nisabVal = nisabBasis === "gold"
      ? GOLD_NISAB_G * GOLD_24K
      : SILVER_NISAB_G * SILVER_G;

    const aboveNisab = net >= nisabVal;
    const wealthZakat = aboveNisab ? net * ZAKAT_RATE : 0;

    return {
      goldTotal, silverVal, cashTotal, bizTotal, investTotal, esopTotal,
      esopVestedIntrinsicTotal, esopVestedZakatable, esopIntrinsicPerShare,
      realEstateTotal,
      otherTotal, totalAssets, totalLiab, interestToExclude, net,
      nisabVal, aboveNisab, wealthZakat,
      grandTotal: wealthZakat,
      fcnrINR,
      jewExemptVal,
    };
  }, [
    g24, g22, g18, gEtf, gSgb, sgbInterest, jewExemptGrams, jewelleryExempt,
    silvG, cashHome, savingsAcc, currentAcc, fdPrincipal, fdInterest,
    nrePrincipal, fcnrUsd, fcnrAed, fcnrEur, fcnrGbp, foreignCash,
    bizInventory, bizReceivables, bizCash, chitFund,
    sharesVal, mfVal, ppfAccessible, nps, ulipSurrender, crypto, nsc, gratuity,
    rsuVestedVal, esopExercisedVal, esopVestedShares, esopMarketPrice, esopStrikePrice, esppVal, esopConservative,
    investPropVal, rentalIncome, propAdvDeposit,
    pendingSalary, royalties, loansGiven, advDeposit, otherAssets,
    debtsOwed, monthExpenses, taxDue, otherLiab,
    nisabBasis,
  ]);

  // ─── SHARE & EXPORT ────────────────────────────────────────────────────────
  const handlePrint = () => window.print();

  const buildWhatsAppText = useCallback(() => {
    const date = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });
    const rows = [
      ["Gold (all forms)", calc.goldTotal],
      ["Silver", calc.silverVal],
      ["Cash & Bank", calc.cashTotal],
      ["Business Assets", calc.bizTotal],
      ["Investments", calc.investTotal],
      ["ESOPs & Equity", calc.esopTotal],
      ["Real Estate", calc.realEstateTotal],
      ["Other Assets", calc.otherTotal],
    ].filter(([, v]) => v > 0);

    const lines = [
      "🕌 *Zakat Calculation Summary*",
      `📅 Date: ${date}`,
      "",
      "*── Assets ──*",
      ...rows.map(([l, v]) => `• ${l}: ${fmtINR(v)}`),
      "",
      `*Total Assets:* ${fmtINR(calc.totalAssets)}`,
      `*Less Liabilities:* −${fmtINR(calc.totalLiab)}`,
      calc.interestToExclude > 0 ? `*Less Riba (to donate):* −${fmtINR(calc.interestToExclude)}` : null,
      `*Net Zakatable Wealth:* ${fmtINR(calc.net)}`,
      "",
      calc.aboveNisab
        ? `✅ *Above Nisab (${nisabBasis === "silver" ? "Silver" : "Gold"} basis: ${fmtINR(calc.nisabVal)})*`
        : `⚠️ *Below Nisab — Zakat not obligatory this year*`,
      "",
      calc.wealthZakat > 0 ? `💰 *Zakat Due: ${fmtINR(calc.wealthZakat)}* (2.5%)` : null,
      calc.interestToExclude > 0 ? `\n🔴 Additionally donate ${fmtINR(calc.interestToExclude)} (riba — cannot be kept)` : null,
      "",
      "_Calculated using Zakat Calculator for Indian Muslims_",
      "_Verify with a qualified scholar for your specific situation_",
    ].filter(Boolean);

    return lines.join("\n");
  }, [calc, nisabBasis]);

  const handleWhatsApp = useCallback(() => {
    const text = buildWhatsAppText();
    const encoded = encodeURIComponent(text);
    window.open(`https://wa.me/?text=${encoded}`, "_blank");
  }, [buildWhatsAppText]);

  const ramadan = getRamadanInfo();

  const hawlDue = useMemo(() => {
    if (!hawlDate) return null;
    const start = new Date(hawlDate);
    const due = new Date(start);
    due.setDate(due.getDate() + 354);
    const now = new Date();
    const daysLeft = Math.ceil((due - now) / 86400000);
    return { due, daysLeft, overdue: daysLeft < 0 };
  }, [hawlDate]);

  const tabs = [
    { label: "💰 Wealth Zakat", short: "Wealth" },
    { label: "📊 Results", short: "Results" },
  ];

  return (
    <>
      <style>{CSS}</style>
      <div className="app">

        {/* ── HEADER ── */}
        <header className="hdr">
          <div className="hdr-pattern" />
          <div className="hdr-content">
            <div className="hdr-arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
            <h1 className="hdr-title">Zakat Calculator</h1>
            <p className="hdr-sub">Comprehensive · For Indian Muslims · March 2026</p>
            <div className="hdr-prices">
              {[
                ["Gold 24K", `₹${fmtNum(GOLD_24K)}/g`],
                ["Gold 22K", `₹${fmtNum(Math.round(GOLD_22K))}/g`],
                ["Silver", `₹${SILVER_G}/g`],
                ["USD", `₹${USD_INR}`],
                ["AED", `₹${AED_INR}`],
              ].map(([l, v]) => (
                <div key={l} className="price-pill">
                  <span className="price-pill-l">{l}</span>
                  <span className="price-pill-v">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* ── RAMADAN BANNER ── */}
        {ramadan.inRamadan ? (
          <div className="ramadan-banner ramadan-active">
            🌙 Ramadan Mubarak! {ramadan.daysLeft} days remaining — the best time to give Zakat
          </div>
        ) : (
          <div className="ramadan-banner">
            🌙 Next Ramadan in ~{ramadan.daysTo} days — many scholars recommend paying Zakat in Ramadan
          </div>
        )}

        {/* ── GLOBAL SETTINGS ── */}
        <div className="global-settings">
          <div className="gs-row">
            <div className="gs-item">
              <div className="gs-label">Nisab Basis</div>
              <div className="gs-opts">
                {["silver", "gold"].map(b => (
                  <button key={b} className={`gs-btn ${nisabBasis === b ? "gs-btn-on" : ""}`} onClick={() => setNisabBasis(b)}>
                    {b === "silver" ? "🥈 Silver" : "🥇 Gold"}
                    <span className="gs-btn-val">
                      {b === "silver" ? fmtINR(SILVER_NISAB_G * SILVER_G) : fmtINR(GOLD_NISAB_G * GOLD_24K)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="gs-item">
              <div className="gs-label">Mode</div>
              <div className="gs-opts">
                <button className={`gs-btn ${!nriMode ? "gs-btn-on" : ""}`} onClick={() => setNriMode(false)}>🇮🇳 India</button>
                <button className={`gs-btn ${nriMode ? "gs-btn-on" : ""}`} onClick={() => setNriMode(true)}>✈️ NRI</button>
              </div>
            </div>
          </div>
        </div>

        {/* ── TABS ── */}
        <div className="tabs-bar">
          {tabs.map((t, i) => (
            <button key={i} className={`tab-btn ${tab === i ? "tab-active" : ""}`} onClick={() => setTab(i)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* ════════════════════════════════════════════════════════
            TAB 0 — WEALTH ZAKAT
        ════════════════════════════════════════════════════════ */}
        {tab === 0 && (
          <div className="tab-content">

            {/* GOLD */}
            <Section id="gold" icon="🥇" title="Gold" sub="All gold owned for ≥1 lunar year" total={calc.goldTotal}>
              <Toggle
                label="Apply jewellery personal-use exemption"
                sublabel="Some Hanafi scholars allow exemption for a 'reasonable' amount of personal jewellery worn regularly"
                checked={jewelleryExempt}
                onChange={setJewelleryExempt}
              />
              {jewelleryExempt && (
                <NumInput label="Exempt jewellery (personal use)" sublabel="Only the portion you wear regularly" value={jewExemptGrams} onChange={setJewExemptGrams} unit="g" suffix="grams" tooltip="Hanafi scholars differ — most say all gold is zakatable; some scholars in India allow exemption for personal-use ornaments. Consult your local scholar." />
              )}
              <NumInput label="24K Gold" sublabel={`@ ${fmtINR(GOLD_24K)}/g`} value={g24} onChange={setG24} unit="g" suffix="grams" />
              <NumInput label="22K Gold (Jewellery)" sublabel={`@ ${fmtINR(Math.round(GOLD_22K))}/g`} value={g22} onChange={setG22} unit="g" suffix="grams" />
              <NumInput label="18K Gold" sublabel={`@ ${fmtINR(Math.round(GOLD_18K))}/g`} value={g18} onChange={setG18} unit="g" suffix="grams" />
              <NumInput label="Gold ETF (Market value)" sublabel="SGX/NSE listed gold ETFs at current NAV" value={gEtf} onChange={setGEtf} tooltip="Zakatable at current market value. Treat like physical gold." />
              <NumInput label="Sovereign Gold Bonds — Principal Value" sublabel="Current market value of SGB units (not face value)" value={gSgb} onChange={setGSgb} tooltip="SGBs are zakatable on their market value. The 2.5% GoI interest must be donated (riba) and not included as your income." />
              <NumInput label="SGB Interest Received (to donate, not zakatable)" sublabel="This amount will be excluded from zakatable wealth" value={sgbInterest} onChange={setSgbInterest} highlight tooltip="SGB interest is riba. It should be donated to the poor, not added to your wealth for Zakat calculation." />
              <ScholarNote
                hanafi="All gold — including personal jewellery — is zakatable according to the mainstream Hanafi position followed by Deoband, Barelvi, and most Indian scholars."
                others="Some scholars in Egypt and Saudi Arabia exempt personal-use jewellery. A minority of Hanafi scholars also allow exempting what is considered 'normal' for one's social standing."
              />
              {jewelleryExempt && calc.jewExemptVal > 0 && <InfoBox type="warn">Jewellery exemption applied: {fmtINR(calc.jewExemptVal)} deducted from gold value.</InfoBox>}
            </Section>

            {/* SILVER */}
            <Section icon="🥈" title="Silver" sub="All silver — jewellery, coins, utensils, silverware" total={calc.silverVal}>
              <NumInput label="Silver (all forms)" sublabel={`@ ₹${SILVER_G}/g · 999 purity`} value={silvG} onChange={setSilvG} unit="g" suffix="grams" />
              <InfoBox type="info">Silver nisab = 595g = {fmtINR(SILVER_NISAB_G * SILVER_G)}. If you have silver above this with no other wealth, Zakat is due at 2.5%.</InfoBox>
            </Section>

            {/* CASH & BANK */}
            <Section icon="🏦" title="Cash & Bank Balances" sub="All liquid money — home, savings, current, FD, NRI accounts" total={calc.cashTotal}>
              <NumInput label="Cash at Home" value={cashHome} onChange={setCashHome} />
              <NumInput label="Savings Account Balance" value={savingsAcc} onChange={setSavingsAcc} />
              <NumInput label="Current Account Balance" value={currentAcc} onChange={setCurrentAcc} />
              <NumInput label="Fixed Deposit — Principal only" sublabel="Do not include riba (interest) here" value={fdPrincipal} onChange={setFdPrincipal} tooltip="The FD principal is zakatable. The interest earned is riba and should be donated, not counted as your wealth." />
              <NumInput label="FD Interest Earned (to donate, excluded from Zakat)" sublabel="This will be excluded from your zakatable wealth" value={fdInterest} onChange={setFdInterest} highlight />
              {nriMode && <>
                <div className="ni-section-divider">NRI Accounts</div>
                <NumInput label="NRE Account Balance" sublabel="Non-Resident External — tax-free in India" value={nrePrincipal} onChange={setNrePrincipal} tooltip="NRE accounts are fully zakatable. Convert to INR at current rate." />
                <NumInput label="FCNR — USD balance" sublabel={`× ₹${USD_INR}/USD`} value={fcnrUsd} onChange={setFcnrUsd} unit="g" suffix="USD" />
                <NumInput label="FCNR — AED balance" sublabel={`× ₹${AED_INR}/AED`} value={fcnrAed} onChange={setFcnrAed} unit="g" suffix="AED" />
                <NumInput label="FCNR — EUR balance" sublabel={`× ₹${EUR_INR}/EUR`} value={fcnrEur} onChange={setFcnrEur} unit="g" suffix="EUR" />
                <NumInput label="FCNR — GBP balance" sublabel={`× ₹${GBP_INR}/GBP`} value={fcnrGbp} onChange={setFcnrGbp} unit="g" suffix="GBP" />
                {calc.fcnrINR > 0 && <div className="convert-note">Foreign currency converted: {fmtINR(calc.fcnrINR)}</div>}
                <NumInput label="Foreign Cash / Other Currency (in INR equivalent)" value={foreignCash} onChange={setForeignCash} />
              </>}
            </Section>

            {/* BUSINESS */}
            <Section icon="🏪" title="Business Assets" sub="Trade goods, receivables, business cash, chit funds" total={calc.bizTotal}>
              <NumInput label="Stock / Inventory" sublabel="Current market value of goods held for sale" value={bizInventory} onChange={setBizInventory} tooltip="Only goods held for trade are zakatable. Fixed assets like machinery, vehicles used in business are NOT zakatable." />
              <NumInput label="Trade Receivables (recoverable)" sublabel="Amounts owed to you by customers you expect to collect" value={bizReceivables} onChange={setBizReceivables} />
              <NumInput label="Business Cash / Bank" value={bizCash} onChange={setBizCash} />
              <NumInput label="Chit Fund Subscription Value" sublabel="Amount you've paid into the chit that's recoverable" value={chitFund} onChange={setChitFund} tooltip="Zakatable on the amount you've contributed that is recoverable from the chit fund organizer." />
              <InfoBox type="scholar">Business fixed assets (factory, machinery, shop premises, computers) are NOT zakatable — only goods held for resale and liquid business wealth.</InfoBox>
            </Section>

            {/* INVESTMENTS */}
            <Section icon="📈" title="Investments & Savings Instruments" sub="Stocks, mutual funds, PPF, NPS, crypto, ULIP" total={calc.investTotal}>
              <NumInput label="Listed Shares / Stocks" sublabel="Current market value of your portfolio" value={sharesVal} onChange={setSharesVal} tooltip="Zakatable on the zakatable portion of each company's assets (ideally). Simplified: pay 2.5% on current market value." />
              <NumInput label="Mutual Funds (Equity/Hybrid)" sublabel="Current NAV-based redemption value" value={mfVal} onChange={setMfVal} tooltip="For Shariah-compliant funds: 2.5% of NAV. For conventional funds: scholars differ — some say full NAV, some say zakatable assets portion only." />
              <NumInput label="PPF — Accessible / Withdrawable Amount" sublabel="Only the portion you can currently withdraw (after 7 years)" value={ppfAccessible} onChange={setPpfAccessible} tooltip="Full PPF balance is NOT zakatable if locked. Only the portion accessible for withdrawal is zakatable. Many scholars say wait until withdrawal." />
              <NumInput label="NPS — Partial Withdrawal Value" sublabel="Only the amount accessible via partial withdrawal" value={nps} onChange={setNps} tooltip="NPS is debated. Most scholars: zakatable only on the portion you can access. Pension corpus locked till 60 is exempt until received." />
              <NumInput label="ULIP — Surrender Value" sublabel="Not the sum assured — only what you'd receive on surrender today" value={ulipSurrender} onChange={setUlipSurrender} tooltip="Only the surrender/cash value is zakatable, not the insurance cover amount." />
              <NumInput label="Cryptocurrency (BTC, ETH, etc.)" sublabel="Current INR market value of all holdings" value={crypto} onChange={setCrypto} tooltip="Majority of contemporary scholars: cryptocurrency is zakatable as a tradeable asset at market value." />
              <NumInput label="NSC / Post Office Savings" sublabel="Maturity value if redeemable this year" value={nsc} onChange={setNsc} />
              <NumInput label="Gratuity (accrued & receivable)" sublabel="Amount accrued that you're entitled to receive" value={gratuity} onChange={setGratuity} tooltip="Gratuity receivable from employer is zakatable. If still years away from receiving, some scholars say exempt until received." />
              <ScholarNote
                hanafi="Stocks: Pay 2.5% on current market value as a simplified ruling accepted by most contemporary Hanafi scholars in India."
                others="AAOIFI standards suggest calculating zakatable assets of each company. This is complex and usually only relevant for large portfolios."
              />
            </Section>

            {/* ESOPs */}
            <Section icon="💼" title="ESOPs, RSUs & Employee Equity" sub="Stock options, RSUs and ESPP from your employer" total={calc.esopTotal} badge="New">

              {/* Stage explainer */}
              <div className="esop-stages">
                {[
                  { stage: "Grant", icon: "📋", zakatable: false, label: "Not zakatable" },
                  { stage: "Vesting", icon: "⏳", zakatable: false, label: "Not zakatable" },
                  { stage: "Exercised / Delivered", icon: "✅", zakatable: true, label: "Zakatable" },
                  { stage: "Sold → Cash", icon: "💸", zakatable: true, label: "Zakatable" },
                ].map(s => (
                  <div key={s.stage} className={`esop-stage ${s.zakatable ? "es-zak" : "es-not"}`}>
                    <div className="esop-stage-icon">{s.icon}</div>
                    <div className="esop-stage-name">{s.stage}</div>
                    <div className="esop-stage-label">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* RSUs */}
              <div className="ni-section-divider">RSUs — Restricted Stock Units</div>
              <InfoBox type="info">RSUs are zakatable only once they have vested AND the shares have been delivered to your demat account. Unvested RSUs are not yours yet — not zakatable.</InfoBox>
              <NumInput
                label="Vested RSUs — current market value in demat"
                sublabel="Number of vested shares × current market price"
                value={rsuVestedVal}
                onChange={setRsuVestedVal}
                tooltip="Once RSUs vest and shares land in your demat, you own them fully. Zakatable at market value on your Zakat date."
              />
              <NumInput
                label="Unvested RSUs (for tracking only — NOT zakatable)"
                sublabel="Future grants not yet vested — excluded from Zakat"
                value={esopUnvestedVal}
                onChange={setEsopUnvestedVal}
                highlight
                tooltip="Unvested RSUs are a future promise, not current ownership. They are not zakatable until vested and delivered."
              />
              {esopUnvestedVal > 0 && <InfoBox type="warn">Unvested RSUs worth {fmtINR(esopUnvestedVal)} are excluded — include them only in future years when they vest.</InfoBox>}

              {/* Stock Options */}
              <div className="ni-section-divider">Stock Options (ESOPs)</div>
              <InfoBox type="info">Stock options have three states: <strong>Granted</strong> (not yours yet), <strong>Vested but unexercised</strong> (you can buy, but haven't), and <strong>Exercised</strong> (you own the shares).</InfoBox>

              <NumInput
                label="Exercised options — shares now in demat (market value)"
                sublabel="You've paid the strike price and own actual shares"
                value={esopExercisedVal}
                onChange={setEsopExercisedVal}
                tooltip="Once you exercise options and receive shares, they're fully zakatable at current market value — even if under a lock-in period."
              />

              <div className="esop-intrinsic-wrap">
                <div className="esop-intrinsic-title">
                  Vested but unexercised options
                  <Tooltip text="You have the right to buy shares at the strike price but haven't yet. Scholars differ on whether the 'paper profit' (intrinsic value) is zakatable." />
                </div>
                <div className="esop-intrinsic-grid">
                  <NumInput label="Number of vested unexercised options" value={esopVestedShares} onChange={setEsopVestedShares} unit="g" suffix="options" />
                  <NumInput label="Current market price per share" value={esopMarketPrice} onChange={setEsopMarketPrice} />
                  <NumInput label="Strike / exercise price per share" value={esopStrikePrice} onChange={setEsopStrikePrice} />
                </div>
                {esopVestedShares > 0 && esopMarketPrice > 0 && (
                  <div className="esop-intrinsic-result">
                    <div className="eir-row">
                      <span>Intrinsic value per option</span>
                      <strong>{calc.esopIntrinsicPerShare > 0 ? fmtINR(calc.esopIntrinsicPerShare) : "Out of the money (₹0)"}</strong>
                    </div>
                    <div className="eir-row">
                      <span>Total intrinsic value ({fmtNum(esopVestedShares)} options)</span>
                      <strong>{fmtINR(calc.esopVestedIntrinsicTotal)}</strong>
                    </div>
                    <div className="eir-row eir-zak">
                      <span>Amount being included in Zakat</span>
                      <strong>{fmtINR(calc.esopVestedZakatable)}</strong>
                    </div>
                  </div>
                )}
                <Toggle
                  label="Include intrinsic value in Zakat (conservative / majority view)"
                  sublabel="If ON: intrinsic value of vested unexercised options is zakatable. If OFF: zakatable only after exercise (lenient view)."
                  checked={esopConservative}
                  onChange={setEsopConservative}
                />
                <ScholarNote
                  hanafi="Most contemporary Hanafi scholars treat vested options as a right with measurable monetary value. The intrinsic value (market − strike) is considered zakatable wealth since you have the power to convert it to shares at will."
                  others="Some scholars argue options are merely a contractual right, not ownership, and are only zakatable once exercised. This is the more lenient position. Out-of-the-money options (strike > market) have zero intrinsic value and are never zakatable."
                />
              </div>

              {/* ESPP */}
              <div className="ni-section-divider">ESPP — Employee Stock Purchase Plan</div>
              <InfoBox type="tip">ESPP shares already purchased and held are fully zakatable at current market value — treat them like regular stock holdings.</InfoBox>
              <NumInput
                label="ESPP shares currently held (market value)"
                sublabel="Shares bought through payroll deductions — current value"
                value={esppVal}
                onChange={setEsppVal}
                tooltip="ESPP shares are real shares you own. Zakatable at current market value. The discount you received at purchase is irrelevant — use today's price."
              />

              {calc.esopTotal > 0 && (
                <div className="esop-summary">
                  <div className="esop-sum-title">Employee Equity Summary</div>
                  {[
                    ["RSUs vested & delivered", rsuVestedVal],
                    ["Options exercised (shares held)", esopExercisedVal],
                    [`Vested unexercised options${!esopConservative ? " (lenient — excluded)" : " (intrinsic value)"}`, calc.esopVestedZakatable],
                    ["ESPP shares held", esppVal],
                  ].filter(([, v]) => v > 0).map(([l, v]) => (
                    <div key={l} className="esop-sum-row"><span>{l}</span><strong>{fmtINR(v)}</strong></div>
                  ))}
                  <div className="esop-sum-row esop-sum-total"><span>Total zakatable equity</span><strong>{fmtINR(calc.esopTotal)}</strong></div>
                </div>
              )}
            </Section>

            {/* REAL ESTATE */}
            <Section icon="🏘️" title="Real Estate (Investment Only)" sub="Properties bought to sell or rent — NOT your home or vehicle" total={calc.realEstateTotal}>
              <InfoBox type="warn">Your personal residence, car, and household items are NOT zakatable. Only properties held as investments are included here.</InfoBox>
              <NumInput label="Investment Property Market Value" sublabel="Current value of plots / flats / commercial property held for resale" value={investPropVal} onChange={setInvestPropVal} tooltip="If you bought a flat to sell, its market value is zakatable. If you bought it for personal use and changed your mind, scholars differ." />
              <NumInput label="Accumulated Rental Income (saved)" sublabel="Net rental income that's been saved (not yet spent)" value={rentalIncome} onChange={setRentalIncome} />
              <NumInput label="Advance Deposit Given (recoverable)" sublabel="Large deposits paid for leased property that are refundable" value={propAdvDeposit} onChange={setPropAdvDeposit} />
            </Section>

            {/* OTHER ASSETS */}
            <Section icon="📦" title="Other Zakatable Assets" sub="Pending salary, gratuity, royalties, loans given, deposits" total={calc.otherTotal}>
              <NumInput label="Pending / Accrued Salary" sublabel="Salary earned but not yet paid into your account" value={pendingSalary} onChange={setPendingSalary} tooltip="Salary accrued but unpaid is zakatable as it's owed to you." />
              <NumInput label="Royalties & Receivable Income" sublabel="Book royalties, franchise fees, licensing income owed" value={royalties} onChange={setRoyalties} />
              <NumInput label="Loans Given (confidently recoverable)" sublabel="Money lent to others you fully expect to get back" value={loansGiven} onChange={setLoansGiven} tooltip="Loans given to creditworthy people are zakatable even before repayment (Hanafi view). Many scholars say: pay Zakat only upon receipt." />
              <NumInput label="Bad / Doubtful Debts (NOT zakatable)" sublabel="Loans unlikely to be recovered — enter for tracking only" value={badDebt} onChange={setBadDebt} highlight tooltip="Loans given to unreliable debtors or amounts you may not recover are NOT zakatable until actually received." />
              <NumInput label="Advance Deposits (refundable)" sublabel="Security deposits, refundable advances given" value={advDeposit} onChange={setAdvDeposit} />
              <NumInput label="Other Zakatable Assets" sublabel="Any other wealth not listed above" value={otherAssets} onChange={setOtherAssets} />
              {badDebt > 0 && <InfoBox type="warn">Bad debt of {fmtINR(badDebt)} has been excluded from Zakat calculation. Include it only in the year you actually receive it.</InfoBox>}
            </Section>

            {/* LIABILITIES */}
            <Section icon="📉" title="Liabilities & Deductions" sub="Debts and expenses due — deducted from total" total={calc.totalLiab} warn>
              <NumInput label="Personal Loans / Debts Owed" sublabel="Bank loans, borrowings from individuals due now" value={debtsOwed} onChange={setDebtsOwed} />
              <NumInput label="Monthly Household Expenses Due" sublabel="Rent, utilities, school fees — bills due this month" value={monthExpenses} onChange={setMonthExpenses} tooltip="Only immediate, current expenses are deductible — not future or estimated expenses." />
              <NumInput label="Tax Liability (Income tax due this year)" sublabel="Advance tax / self-assessment tax owed" value={taxDue} onChange={setTaxDue} />
              <NumInput label="Other Immediate Liabilities" value={otherLiab} onChange={setOtherLiab} />
              <InfoBox type="scholar">Hanafi position: Only debts that are currently due and payable are deductible, not long-term loans like home mortgages (unless current EMI).</InfoBox>
            </Section>

            {/* HAWL TRACKER */}
            <Section icon="📅" title="Hawl Date Tracker" sub="Track when your Zakat year completes">
              <div className="hawl-wrap">
                <label className="hawl-label">Date you first crossed Nisab (or last Zakat payment date)</label>
                <input type="date" className="hawl-input" value={hawlDate} onChange={e => setHawlDate(e.target.value)} max={new Date().toISOString().split("T")[0]} />
                {hawlDue && (
                  <div className={`hawl-result ${hawlDue.overdue ? "hawl-overdue" : "hawl-ok"}`}>
                    {hawlDue.overdue
                      ? `⚠️ Hawl completed! Zakat was due ${Math.abs(hawlDue.daysLeft)} days ago — pay immediately.`
                      : `✅ Hawl completes on ${hawlDue.due.toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} — ${hawlDue.daysLeft} days remaining.`}
                  </div>
                )}
              </div>
              <InfoBox type="info">Hawl = 1 Islamic lunar year (354 days). Zakat becomes due once you've owned wealth above Nisab continuously for a full Hawl period.</InfoBox>
            </Section>

            {/* VIEW RESULTS BUTTON */}
            <button className="view-results-btn" onClick={() => { setTab(1); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
              <span>View My Zakat Results</span>
              <span className="vrb-amount">{calc.wealthZakat > 0 ? fmtINR(calc.wealthZakat) : "Calculate →"}</span>
            </button>
          </div>
        )}

        {/* ════════════════════════════════════════════════════════
            TAB 1 — RESULTS & DISTRIBUTION
        ════════════════════════════════════════════════════════ */}
        {tab === 1 && (
          <div className="tab-content">

            {/* ACTION BAR */}
            <div className="action-bar">
              <div className="action-bar-label">Share or save your Zakat report</div>
              <div className="action-bar-btns">
                <button className="action-btn action-btn-pdf" onClick={handlePrint}>
                  <span className="action-btn-icon">⬇️</span>
                  <span className="action-btn-text">
                    <span className="action-btn-title">Save as PDF</span>
                    <span className="action-btn-sub">Print &rarr; Save to PDF</span>
                  </span>
                </button>
                <button className="action-btn action-btn-wa" onClick={handleWhatsApp}>
                  <span className="action-btn-icon">💬</span>
                  <span className="action-btn-text">
                    <span className="action-btn-title">Share on WhatsApp</span>
                    <span className="action-btn-sub">Send summary to anyone</span>
                  </span>
                </button>
              </div>
            </div>

            {/* PRINT-ONLY HEADER */}
            <div className="print-header">
              <div className="print-header-arabic">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>
              <div className="print-header-title">Zakat Calculation Report</div>
              <div className="print-header-date">
                Prepared on {new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                &nbsp;·&nbsp; Nisab basis: {nisabBasis === "silver" ? "Silver (595g)" : "Gold (85g)"}
              </div>
            </div>

            {/* SUMMARY CARD */}
            <div className="result-card">
              <div className="result-card-hdr">
                <div className="rc-title">Your Zakat Summary</div>
                <div className="rc-sub">Hawl period: 1 Lunar Year (354 days) · Rate: 2.5%</div>
              </div>
              <div className="rc-body">
                <div className="rc-section-label">ASSETS BREAKDOWN</div>
                {[
                  ["Gold (all forms)", calc.goldTotal],
                  ["Silver", calc.silverVal],
                  ["Cash & Bank", calc.cashTotal],
                  ["Business Assets", calc.bizTotal],
                  ["Investments", calc.investTotal],
                  ["ESOPs & Employee Equity", calc.esopTotal],
                  ["Real Estate (investment)", calc.realEstateTotal],
                  ["Other Assets", calc.otherTotal],
                ].filter(([, v]) => v > 0).map(([l, v]) => (
                  <div key={l} className="rc-row"><span>{l}</span><strong>{fmtINR(v)}</strong></div>
                ))}
                <div className="rc-divider" />
                <div className="rc-row rc-row-sum"><span>Total Assets</span><strong className="green">{fmtINR(calc.totalAssets)}</strong></div>
                <div className="rc-row"><span>Less: Liabilities</span><strong className="red">−{fmtINR(calc.totalLiab)}</strong></div>
                {calc.interestToExclude > 0 && (
                  <div className="rc-row"><span>Less: Riba (FD/SGB interest to donate)</span><strong className="red">−{fmtINR(calc.interestToExclude)}</strong></div>
                )}
                <div className="rc-divider" />
                <div className="rc-row rc-row-net"><span>Net Zakatable Wealth</span><strong>{fmtINR(calc.net)}</strong></div>

                <div className={`nisab-check ${calc.aboveNisab ? "nc-met" : "nc-low"}`}>
                  <span className="nc-icon">{calc.aboveNisab ? "✅" : "⚠️"}</span>
                  <div>
                    <div className="nc-title">
                      {calc.aboveNisab ? "Above Nisab — Wealth Zakat is obligatory" : "Below Nisab — Wealth Zakat not yet due"}
                    </div>
                    <div className="nc-sub">
                      {nisabBasis === "silver" ? "Silver" : "Gold"} Nisab: {fmtINR(calc.nisabVal)} · Your wealth: {fmtINR(calc.net)}
                      {!calc.aboveNisab && ` · Shortfall: ${fmtINR(calc.nisabVal - calc.net)}`}
                    </div>
                  </div>
                </div>

                <div className="rc-section-label" style={{ marginTop: 20 }}>ZAKAT DUE</div>
                <div className="rc-row rc-row-sum">
                  <span>💰 Wealth Zakat (2.5% of {fmtINR(calc.net)})</span>
                  <strong>{calc.aboveNisab ? fmtINR(calc.wealthZakat) : "—"}</strong>
                </div>
                <div className="rc-divider" />
                <div className="grand-total">
                  <span>Total Zakat Due</span>
                  <strong>{fmtINR(calc.wealthZakat)}</strong>
                </div>
                {calc.interestToExclude > 0 && (
                  <div className="donate-reminder">
                    + Donate {fmtINR(calc.interestToExclude)} (riba/interest earned — must be given to poor, not kept)
                  </div>
                )}
              </div>
            </div>

            {/* 8 ASNAF */}
            <Section icon="🤲" title="The 8 Recipients of Zakat (Asnaf)" sub="Surah At-Tawbah 9:60 — who is eligible to receive your Zakat">
              <div className="asnaf-grid">
                {[
                  ["Al-Fuqara", "The Poor", "Those with little or no income; below Nisab level", "💸"],
                  ["Al-Masakin", "The Destitute", "Those in extreme poverty with no means of sustenance", "🏚️"],
                  ["Al-Amileen", "Zakat Administrators", "Those who collect and distribute Zakat", "📋"],
                  ["Al-Mu'allafat", "New Muslims & Hearts to be Reconciled", "Recent converts who may need financial support", "🕌"],
                  ["Ar-Riqab", "Freedom from Bondage", "Historically: freeing slaves; today: debt bondage / trafficking victims", "⛓️"],
                  ["Al-Gharimeen", "The Debt-Ridden", "Those in debt from necessity, not luxury/sin", "📄"],
                  ["Fi Sabilillah", "In the Path of Allah", "Islamic education, da'wah, welfare projects", "🌍"],
                  ["Ibn As-Sabil", "The Stranded Traveller", "Those stranded away from home with no funds", "🧳"],
                ].map(([ar, en, desc, emoji]) => (
                  <div key={ar} className="asnaf-card">
                    <div className="asnaf-emoji">{emoji}</div>
                    <div className="asnaf-ar">{ar}</div>
                    <div className="asnaf-en">{en}</div>
                    <div className="asnaf-desc">{desc}</div>
                  </div>
                ))}
              </div>
            </Section>

            {/* ORGANISATIONS */}
            <Section icon="🏛️" title="Give Your Zakat — Karnataka Organisations" sub="Trusted local organisations accepting Zakat in Karnataka">
              <div className="org-card">
                <div className="org-name">Jamaat-e-Islami Hind — Karnataka</div>
                <div className="org-focus">Community welfare, education, poverty relief, social justice</div>
                <div className="org-meta">
                  <span>📞 Contact: Rahim Khan</span>
                  <a href="tel:+919980081962" className="org-link">+91 99800 81962</a>
                </div>
              </div>
              <div className="org-card">
                <div className="org-name">Solidarity Youth Movement — Karnataka</div>
                <div className="org-focus">Youth empowerment, education support, community development</div>
                <div className="org-meta">
                  <span>📞 Contact: Suhail Ahmed</span>
                  <a href="tel:+919986921165" className="org-link">+91 99869 21165</a>
                </div>
              </div>
              <div className="org-card">
                <div className="org-name">APCR India — Association for Protection of Civil Rights</div>
                <div className="org-focus">Legal aid, civil rights, relief for victims of injustice</div>
                <div className="org-meta">
                  <span>🌐</span>
                  <a href="https://apcrindia.in/support-our-work/" target="_blank" rel="noopener noreferrer" className="org-link">apcrindia.in/support-our-work</a>
                </div>
              </div>
              <InfoBox type="tip">Call directly to arrange Zakat payment or discuss how your contribution will be used. Always ask for a receipt.</InfoBox>
            </Section>

            {/* DISTRIBUTION SUGGESTION */}
            {calc.wealthZakat > 0 && (
              <Section icon="📊" title="Suggested Distribution" sub="One possible way to allocate your Zakat">
                <div className="distrib-grid">
                  {[
                    ["Local Poor (Fuqara/Masakin)", 50],
                    ["Islamic Education (Fi Sabilillah)", 20],
                    ["Debt Relief (Gharimeen)", 15],
                    ["Disaster / Emergency Relief", 15],
                  ].map(([cat, pct]) => (
                    <div key={cat} className="distrib-card">
                      <div className="distrib-pct">{pct}%</div>
                      <div className="distrib-cat">{cat}</div>
                      <div className="distrib-amt">{fmtINR(calc.wealthZakat * pct / 100)}</div>
                    </div>
                  ))}
                </div>
                <InfoBox type="tip">This is a suggested split — not mandatory. You may give all your Zakat to one eligible category. Prioritise local poor in your community first.</InfoBox>
              </Section>
            )}

            {/* PRINT-ONLY FOOTER */}
            <div className="print-footer">
              Gold ₹16,158/g (24K) · Silver ₹284.90/g · USD/INR ₹83.5 · Prices as of March 2, 2026<br />
              This report is for personal reference only. Verify current prices and consult a qualified Mufti for your situation.<br />
              جَزَاكَ ٱللَّٰهُ خَيْرًا — May Allah accept your Zakat.
            </div>
          </div>
        )}

        <div className="footer">
          <div className="footer-arabic">جَزَاكَ ٱللَّٰهُ خَيْرًا</div>
          <p>Prices: Gold ₹16,158/g (24K) · Silver ₹284.90/g · USD/INR ₹83.5 · March 2, 2026</p>
          <p>This calculator is for guidance only. Verify rates daily. Consult a qualified Mufti for complex situations.</p>
          <p style={{ marginTop: 8, color: "#6b7280" }}>Sources: MCX India · Islamic Fiqh Academy · Darul Uloom Deoband fatwas · AAOIFI standards</p>
        </div>
      </div>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// CSS
// ═══════════════════════════════════════════════════════════════════════════════
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,600;0,700;1,400&family=Outfit:wght@300;400;500;600;700&display=swap');

:root {
  --ink: #111827;
  --ink2: #374151;
  --muted: #6b7280;
  --border: #e5e7eb;
  --bg: #f9fafb;
  --surface: #ffffff;
  --forest: #14532d;
  --forest2: #15803d;
  --forest3: #22c55e;
  --gold: #b45309;
  --gold2: #d97706;
  --gold3: #fbbf24;
  --gold-pale: #fffbeb;
  --gold-border: #fde68a;
  --red: #dc2626;
  --red-pale: #fef2f2;
  --green: #16a34a;
  --green-pale: #f0fdf4;
  --shadow: 0 1px 3px rgba(0,0,0,0.07), 0 4px 16px rgba(0,0,0,0.04);
  --shadow-lg: 0 4px 24px rgba(0,0,0,0.1);
}

* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: 'Outfit', sans-serif; background: var(--bg); color: var(--ink); min-height: 100vh; }

.app { max-width: 760px; margin: 0 auto; padding-bottom: 60px; }

/* HEADER */
.hdr { background: linear-gradient(160deg, #052e16 0%, #14532d 50%, #166534 100%); position: relative; overflow: hidden; padding: 44px 28px 36px; }
.hdr-pattern { position: absolute; inset: 0; opacity: 0.07;
  background-image: repeating-linear-gradient(45deg, #d97706 0, #d97706 1px, transparent 0, transparent 50%),
                    repeating-linear-gradient(-45deg, #d97706 0, #d97706 1px, transparent 0, transparent 50%);
  background-size: 20px 20px; }
.hdr-content { position: relative; text-align: center; }
.hdr-arabic { font-family: 'Cormorant Garamond', serif; font-size: 1.15rem; color: rgba(251,191,36,0.75); letter-spacing: 0.06em; margin-bottom: 10px; }
.hdr-title { font-family: 'Cormorant Garamond', serif; font-size: 3rem; font-weight: 700; color: white; line-height: 1.1; margin-bottom: 6px; }
.hdr-sub { font-size: 0.82rem; color: rgba(255,255,255,0.55); font-weight: 300; margin-bottom: 20px; letter-spacing: 0.05em; text-transform: uppercase; }
.hdr-prices { display: flex; flex-wrap: wrap; justify-content: center; gap: 6px; }
.price-pill { background: rgba(255,255,255,0.08); border: 1px solid rgba(255,255,255,0.12); border-radius: 20px; padding: 4px 12px; display: flex; align-items: center; gap: 6px; }
.price-pill-l { font-size: 0.68rem; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.06em; }
.price-pill-v { font-size: 0.8rem; color: var(--gold3); font-weight: 600; }

/* RAMADAN */
.ramadan-banner { background: linear-gradient(90deg, #78350f, #92400e); color: #fde68a; text-align: center; padding: 10px 20px; font-size: 0.82rem; font-weight: 500; }
.ramadan-active { background: linear-gradient(90deg, #065f46, #047857); color: #a7f3d0; }

/* GLOBAL SETTINGS */
.global-settings { background: var(--surface); border-bottom: 1px solid var(--border); padding: 16px 20px; }
.gs-row { display: flex; flex-wrap: wrap; gap: 20px; }
.gs-item { flex: 1; min-width: 200px; }
.gs-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); font-weight: 600; margin-bottom: 8px; }
.gs-opts { display: flex; gap: 8px; }
.gs-btn { flex: 1; padding: 8px 10px; border: 1.5px solid var(--border); border-radius: 10px; background: var(--bg); cursor: pointer; font-family: 'Outfit', sans-serif; font-size: 0.82rem; font-weight: 500; color: var(--ink2); transition: all 0.15s; display: flex; flex-direction: column; align-items: center; gap: 2px; }
.gs-btn:hover { border-color: var(--gold2); }
.gs-btn-on { border-color: var(--forest2); background: var(--green-pale); color: var(--forest); }
.gs-btn-val { font-size: 0.68rem; color: var(--muted); font-weight: 400; }
.gs-btn-on .gs-btn-val { color: var(--forest2); }

/* TABS */
.tabs-bar { display: flex; background: var(--surface); border-bottom: 2px solid var(--border); position: sticky; top: 0; z-index: 50; }
.tab-btn { flex: 1; padding: 13px 4px; border: none; background: transparent; cursor: pointer; font-family: 'Outfit', sans-serif; font-size: 0.78rem; font-weight: 500; color: var(--muted); border-bottom: 2.5px solid transparent; margin-bottom: -2px; transition: all 0.15s; white-space: nowrap; }
.tab-btn:hover { color: var(--forest); }
.tab-active { color: var(--forest); border-bottom-color: var(--forest2); font-weight: 600; }

/* TAB CONTENT */
.tab-content { padding: 16px; display: flex; flex-direction: column; gap: 12px; }

/* SECTION */
.sec { background: var(--surface); border-radius: 14px; box-shadow: var(--shadow); border: 1px solid var(--border); overflow: hidden; }
.sec-warn { border-color: #fca5a5; }
.sec-hd { display: flex; align-items: center; gap: 12px; padding: 16px 18px; cursor: pointer; user-select: none; transition: background 0.12s; }
.sec-hd:hover { background: var(--bg); }
.sec-ico { width: 36px; height: 36px; background: linear-gradient(135deg, var(--forest), var(--forest2)); border-radius: 9px; display: flex; align-items: center; justify-content: center; font-size: 1rem; flex-shrink: 0; }
.sec-warn .sec-ico { background: linear-gradient(135deg, #dc2626, #ef4444); }
.sec-hd-txt { flex: 1; min-width: 0; }
.sec-title { font-weight: 600; font-size: 0.92rem; color: var(--ink); display: flex; align-items: center; gap: 7px; flex-wrap: wrap; }
.sec-badge { font-size: 0.62rem; background: var(--gold2); color: white; padding: 2px 6px; border-radius: 4px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; }
.sec-sub { font-size: 0.72rem; color: var(--muted); margin-top: 2px; }
.sec-hd-r { display: flex; align-items: center; gap: 10px; flex-shrink: 0; }
.sec-tot { font-weight: 700; font-size: 0.88rem; color: var(--forest); }
.chev { font-size: 1rem; color: var(--muted); transition: transform 0.2s; }
.chev-open { transform: rotate(180deg); }
.sec-body { padding: 0 18px 18px; border-top: 1px solid var(--border); }

/* NUM INPUT */
.ni { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; padding: 11px 0; border-bottom: 1px solid #f3f4f6; }
.ni:last-of-type { border-bottom: none; }
.ni-hl { background: #fffbeb; margin: 0 -18px; padding: 11px 18px; border-bottom-color: #fde68a; }
.ni-disabled { opacity: 0.4; pointer-events: none; }
.ni-label { flex: 1; font-size: 0.86rem; color: var(--ink); font-weight: 500; }
.ni-sub { font-size: 0.7rem; color: var(--muted); margin-top: 2px; font-weight: 400; }
.ni-note { font-size: 0.68rem; color: var(--gold); margin-top: 2px; }
.ni-control { display: flex; align-items: center; border: 1.5px solid var(--border); border-radius: 9px; overflow: hidden; min-width: 150px; max-width: 180px; flex-shrink: 0; transition: border-color 0.15s; }
.ni-control:focus-within { border-color: var(--forest2); box-shadow: 0 0 0 3px rgba(21,128,61,0.1); }
.ni-prefix, .ni-suffix { padding: 0 9px; font-size: 0.8rem; color: var(--muted); background: var(--bg); border-right: 1px solid var(--border); white-space: nowrap; height: 100%; display: flex; align-items: center; }
.ni-suffix { border-right: none; border-left: 1px solid var(--border); }
.ni-input { border: none; outline: none; background: transparent; font-size: 0.88rem; font-family: 'Outfit', sans-serif; color: var(--ink); width: 100%; padding: 9px 8px; text-align: right; font-weight: 500; }
.ni-input::placeholder { color: #d1d5db; }
.ni-section-divider { font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); font-weight: 700; padding: 14px 0 4px; border-top: 1px solid var(--border); margin-top: 6px; }

/* INFO BOX */
.info-box { display: flex; gap: 10px; padding: 11px 14px; border-radius: 9px; margin: 10px 0 4px; font-size: 0.78rem; line-height: 1.6; }
.ib-info { background: #eff6ff; border: 1px solid #bfdbfe; color: #1e40af; }
.ib-warn { background: #fff7ed; border: 1px solid #fed7aa; color: #9a3412; }
.ib-tip { background: #f0fdf4; border: 1px solid #bbf7d0; color: #14532d; }
.ib-scholar { background: var(--gold-pale); border: 1px solid var(--gold-border); color: #78350f; }
.ib-icon { flex-shrink: 0; font-size: 1rem; }

/* TOGGLE */
.toggle-row { display: flex; align-items: center; justify-content: space-between; padding: 12px 0; border-bottom: 1px solid #f3f4f6; gap: 12px; }
.toggle-label { font-size: 0.86rem; font-weight: 500; color: var(--ink); }
.toggle-sub { font-size: 0.7rem; color: var(--muted); margin-top: 2px; }
.toggle-track { width: 44px; height: 24px; background: #d1d5db; border-radius: 12px; cursor: pointer; position: relative; flex-shrink: 0; transition: background 0.2s; }
.toggle-on { background: var(--forest2); }
.toggle-thumb { width: 18px; height: 18px; background: white; border-radius: 50%; position: absolute; top: 3px; left: 3px; box-shadow: 0 1px 3px rgba(0,0,0,0.2); transition: transform 0.2s; }
.toggle-on .toggle-thumb { transform: translateX(20px); }

/* TOOLTIP */
.tooltip-wrap { position: relative; display: inline-flex; align-items: center; cursor: help; margin-left: 5px; }
.tooltip-icon { width: 15px; height: 15px; border-radius: 50%; background: var(--muted); color: white; font-size: 0.6rem; display: flex; align-items: center; justify-content: center; font-weight: 700; flex-shrink: 0; }
.tooltip-box { display: none; position: absolute; left: 20px; top: -8px; background: #111827; color: white; font-size: 0.72rem; padding: 8px 12px; border-radius: 8px; width: 220px; z-index: 100; line-height: 1.5; box-shadow: var(--shadow-lg); }
.tooltip-wrap:hover .tooltip-box { display: block; }

/* SCHOLAR NOTE */
.scholar-note { margin: 10px 0 0; }
.scholar-btn { background: var(--gold-pale); border: 1px solid var(--gold-border); border-radius: 7px; padding: 7px 12px; font-family: 'Outfit', sans-serif; font-size: 0.75rem; color: #78350f; cursor: pointer; font-weight: 500; }
.scholar-body { background: var(--gold-pale); border: 1px solid var(--gold-border); border-radius: 7px; padding: 12px 14px; margin-top: 6px; font-size: 0.77rem; color: #78350f; line-height: 1.65; }
.scholar-body strong { color: #451a03; }

/* HAWL */
.hawl-wrap { padding: 12px 0; }
.hawl-label { display: block; font-size: 0.82rem; font-weight: 500; color: var(--ink); margin-bottom: 8px; }
.hawl-input { border: 1.5px solid var(--border); border-radius: 9px; padding: 9px 12px; font-family: 'Outfit', sans-serif; font-size: 0.88rem; color: var(--ink); width: 100%; max-width: 260px; outline: none; }
.hawl-input:focus { border-color: var(--forest2); }
.hawl-result { margin-top: 10px; padding: 10px 14px; border-radius: 9px; font-size: 0.82rem; font-weight: 500; }
.hawl-ok { background: var(--green-pale); border: 1px solid #bbf7d0; color: #14532d; }
.hawl-overdue { background: var(--red-pale); border: 1px solid #fca5a5; color: var(--red); }

/* CONVERT NOTE */
.convert-note { font-size: 0.76rem; color: var(--forest); background: var(--green-pale); border-radius: 7px; padding: 7px 12px; margin: 6px 0; font-weight: 500; }

/* VIEW RESULTS BUTTON */
.view-results-btn { width: 100%; padding: 18px 24px; background: linear-gradient(135deg, #052e16, #15803d); border: none; border-radius: 14px; cursor: pointer; display: flex; justify-content: space-between; align-items: center; font-family: 'Outfit', sans-serif; margin-top: 4px; transition: opacity 0.2s; }
.view-results-btn:hover { opacity: 0.9; }
.view-results-btn span:first-child { font-size: 1rem; font-weight: 600; color: white; }
.vrb-amount { font-family: 'Cormorant Garamond', serif; font-size: 1.5rem; font-weight: 700; color: #fbbf24; }

/* ORG LINK */
.org-link { color: var(--forest2); font-weight: 600; text-decoration: none; }
.org-link:hover { text-decoration: underline; }

/* RESULT CARD */
.result-card { background: var(--surface); border-radius: 16px; box-shadow: var(--shadow-lg); border: 1px solid var(--border); overflow: hidden; }
.result-card-hdr { background: linear-gradient(135deg, #052e16 0%, #14532d 100%); padding: 22px 24px; }
.rc-title { font-family: 'Cormorant Garamond', serif; font-size: 1.6rem; font-weight: 700; color: white; }
.rc-sub { font-size: 0.75rem; color: rgba(255,255,255,0.55); margin-top: 3px; }
.rc-body { padding: 20px 24px; }
.rc-section-label { font-size: 0.65rem; text-transform: uppercase; letter-spacing: 0.1em; color: var(--muted); font-weight: 700; margin-bottom: 10px; }
.rc-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px solid #f3f4f6; font-size: 0.86rem; color: var(--ink2); }
.rc-row:last-child { border-bottom: none; }
.rc-row-sum strong { color: var(--green); font-size: 0.95rem; }
.rc-row-net strong { color: var(--ink); font-size: 1rem; }
.rc-row-inactive { opacity: 0.4; }
.green { color: var(--green) !important; }
.red { color: var(--red) !important; }
.rc-divider { height: 1px; background: linear-gradient(90deg, transparent, var(--gold3), transparent); margin: 12px 0; }
.nisab-check { display: flex; gap: 12px; padding: 14px; border-radius: 11px; margin: 16px 0; align-items: flex-start; }
.nc-met { background: var(--green-pale); border: 1.5px solid #86efac; }
.nc-low { background: #fff7ed; border: 1.5px solid #fed7aa; }
.nc-icon { font-size: 1.4rem; flex-shrink: 0; }
.nc-title { font-weight: 600; font-size: 0.86rem; color: var(--ink); }
.nc-sub { font-size: 0.75rem; color: var(--muted); margin-top: 3px; }
.grand-total { display: flex; justify-content: space-between; align-items: center; padding: 16px 20px; background: linear-gradient(135deg, var(--forest), var(--forest2)); border-radius: 12px; margin-top: 10px; }
.grand-total span { font-size: 0.88rem; color: rgba(255,255,255,0.8); font-weight: 500; }
.grand-total strong { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 700; color: white; }
.donate-reminder { margin-top: 10px; padding: 10px 14px; background: var(--gold-pale); border: 1px solid var(--gold-border); border-radius: 9px; font-size: 0.78rem; color: #78350f; font-weight: 500; }

/* ASNAF */
.asnaf-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 12px; }
.asnaf-card { background: var(--bg); border: 1px solid var(--border); border-radius: 11px; padding: 14px; }
.asnaf-emoji { font-size: 1.4rem; margin-bottom: 6px; }
.asnaf-ar { font-family: 'Cormorant Garamond', serif; font-weight: 700; font-size: 0.95rem; color: var(--forest); }
.asnaf-en { font-size: 0.78rem; font-weight: 600; color: var(--ink2); margin: 2px 0; }
.asnaf-desc { font-size: 0.71rem; color: var(--muted); line-height: 1.5; }

/* ORGS */
.org-card { border: 1px solid var(--border); border-radius: 10px; padding: 14px; margin-bottom: 10px; }
.org-name { font-weight: 700; font-size: 0.9rem; color: var(--ink); margin-bottom: 3px; }
.org-focus { font-size: 0.78rem; color: var(--ink2); }
.org-meta { display: flex; gap: 14px; margin-top: 7px; font-size: 0.7rem; color: var(--muted); flex-wrap: wrap; }

/* DISTRIBUTION */
.distrib-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin: 12px 0; }
.distrib-card { background: linear-gradient(135deg, #f0fdf4, #dcfce7); border: 1px solid #86efac; border-radius: 11px; padding: 14px; text-align: center; }
.distrib-pct { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 700; color: var(--forest); line-height: 1; }
.distrib-cat { font-size: 0.72rem; color: var(--forest2); font-weight: 600; margin: 4px 0; line-height: 1.3; }
.distrib-amt { font-size: 0.86rem; color: var(--ink); font-weight: 700; }

/* ESOP STAGES */
.esop-stages { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin: 14px 0 6px; }
.esop-stage { border-radius: 10px; padding: 10px 6px; text-align: center; border: 1.5px solid; }
.es-zak { background: #f0fdf4; border-color: #86efac; }
.es-not { background: #fafafa; border-color: #e5e7eb; }
.esop-stage-icon { font-size: 1.2rem; margin-bottom: 3px; }
.esop-stage-name { font-size: 0.65rem; font-weight: 700; color: var(--ink2); line-height: 1.3; }
.esop-stage-label { font-size: 0.6rem; margin-top: 3px; font-weight: 600; }
.es-zak .esop-stage-label { color: var(--green); }
.es-not .esop-stage-label { color: var(--muted); }

/* ESOP INTRINSIC */
.esop-intrinsic-wrap { background: #fafafa; border: 1px solid var(--border); border-radius: 12px; padding: 14px 16px; margin: 10px 0; }
.esop-intrinsic-title { font-size: 0.84rem; font-weight: 600; color: var(--ink); margin-bottom: 10px; display: flex; align-items: center; gap: 4px; }
.esop-intrinsic-grid { display: flex; flex-direction: column; gap: 0; }
.esop-intrinsic-grid .ni { border-bottom: 1px solid #ececec; }
.esop-intrinsic-grid .ni:last-child { border-bottom: none; }
.esop-intrinsic-result { background: white; border: 1.5px solid #86efac; border-radius: 10px; padding: 12px 14px; margin: 10px 0; }
.eir-row { display: flex; justify-content: space-between; align-items: center; padding: 5px 0; font-size: 0.8rem; color: var(--ink2); border-bottom: 1px solid #f0f0f0; }
.eir-row:last-child { border-bottom: none; }
.eir-row strong { font-weight: 700; color: var(--ink); }
.eir-zak { margin-top: 4px; }
.eir-zak strong { color: var(--green); font-size: 0.9rem; }

/* ESOP SUMMARY */
.esop-summary { background: linear-gradient(135deg, #f0fdf4, #dcfce7); border: 1.5px solid #86efac; border-radius: 12px; padding: 14px 16px; margin-top: 14px; }
.esop-sum-title { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; color: var(--forest); margin-bottom: 10px; }
.esop-sum-row { display: flex; justify-content: space-between; align-items: center; padding: 6px 0; font-size: 0.82rem; color: var(--ink2); border-bottom: 1px solid rgba(0,0,0,0.05); }
.esop-sum-row:last-child { border-bottom: none; }
.esop-sum-total { margin-top: 4px; font-weight: 700; }
.esop-sum-total span, .esop-sum-total strong { color: var(--forest); font-size: 0.9rem; }

/* ACTION BAR */
.action-bar { background: white; border-radius: 14px; padding: 16px 18px; box-shadow: var(--shadow); border: 1px solid var(--border); }
.action-bar-label { font-size: 0.7rem; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); font-weight: 700; margin-bottom: 12px; }
.action-bar-btns { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.action-btn { display: flex; align-items: center; gap: 12px; padding: 14px 16px; border: none; border-radius: 11px; cursor: pointer; font-family: 'Outfit', sans-serif; transition: transform 0.15s, opacity 0.15s; text-align: left; }
.action-btn:hover { transform: translateY(-1px); opacity: 0.92; }
.action-btn:active { transform: translateY(0); }
.action-btn-pdf { background: linear-gradient(135deg, #1e3a5f, #2563eb); }
.action-btn-wa  { background: linear-gradient(135deg, #064e3b, #059669); }
.action-btn-icon { font-size: 1.4rem; flex-shrink: 0; }
.action-btn-text { display: flex; flex-direction: column; gap: 1px; }
.action-btn-title { font-size: 0.84rem; font-weight: 700; color: white; }
.action-btn-sub   { font-size: 0.68rem; color: rgba(255,255,255,0.65); }

/* ── PRINT STYLESHEET ──────────────────────────────────────────────────────── */
@media print {
  @page { margin: 18mm 16mm; size: A4 portrait; }

  /* Hide everything that isn't the print report */
  .hdr-prices, .ramadan-banner, .global-settings, .tabs-bar,
  .action-bar, .asnaf-grid, .org-card, .distrib-grid,
  .sec, .footer, .view-results-btn { display: none !important; }

  /* Reset app wrapper */
  body { background: white !important; font-family: 'Outfit', sans-serif; color: #111; }
  .app { max-width: 100% !important; padding: 0 !important; }

  /* Make result card full-width and clean */
  .result-card { box-shadow: none !important; border: none !important; border-radius: 0 !important; }
  .result-card-hdr { background: #052e16 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; border-radius: 0 !important; padding: 20px 24px !important; }
  .rc-title { font-size: 1.4rem !important; }
  .rc-body { padding: 16px 0 !important; }

  /* Grand total */
  .grand-total { background: #14532d !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; border-radius: 8px !important; }

  /* Nisab check colours */
  .nc-met { background: #f0fdf4 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .nc-low { background: #fff7ed !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  /* Print-only header block */
  .print-header { display: block !important; text-align: center; padding-bottom: 18px; border-bottom: 2px solid #14532d; margin-bottom: 20px; }
  .print-header-arabic { font-family: 'Cormorant Garamond', serif; font-size: 1.3rem; color: #c9a227; }
  .print-header-title { font-family: 'Cormorant Garamond', serif; font-size: 2rem; font-weight: 700; color: #052e16; margin: 4px 0; }
  .print-header-date  { font-size: 0.78rem; color: #6b7280; }

  /* Print-only disclaimer */
  .print-footer { display: block !important; margin-top: 24px; padding-top: 12px; border-top: 1px solid #e5e7eb; font-size: 0.7rem; color: #9ca3af; text-align: center; line-height: 1.7; }

  /* Donate reminder */
  .donate-reminder { background: #fffbeb !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }

  /* Tab content shown */
  .tab-content { padding: 0 !important; }
}

/* Print-only elements hidden by default on screen */
.print-header, .print-footer { display: none; }

/* FOOTER */
.footer { text-align: center; padding: 32px 20px 0; font-size: 0.75rem; color: var(--muted); line-height: 1.8; }
.footer-arabic { font-family: 'Cormorant Garamond', serif; font-size: 1.4rem; color: var(--forest2); margin-bottom: 8px; }

/* RESPONSIVE */
@media (max-width: 520px) {
  .hdr-title { font-size: 2.2rem; }
  .hdr { padding: 32px 16px 28px; }
  .asnaf-grid { grid-template-columns: 1fr; }
  .distrib-grid { grid-template-columns: 1fr; }
  .tab-btn { font-size: 0.7rem; padding: 11px 3px; }
  .ni-control { min-width: 130px; }
  .gs-row { flex-direction: column; }
  .action-bar-btns { grid-template-columns: 1fr; }
  .esop-stages { grid-template-columns: repeat(2, 1fr); }
  .grand-total strong { font-size: 1.6rem; }
}
`;
