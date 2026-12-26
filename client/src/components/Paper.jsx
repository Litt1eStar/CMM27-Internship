/** Letters that take up room: Thai vowels and tone marks above or below don't. */
const letters = (name) => [...name.replace(/\p{M}/gu, '')].length;
const fit = (name, width) => Math.min(18, width / (letters(name) * 0.62));

// Only the .o parts are drawn, as dashed outlines, before the step is done (index.css).
const PAPERS = {
  resume: ({ name }) => (
    <>
      <path className="o" d="M4 4h192v262H4z" fill="#fff"/>
      <path className="o" d="M4 4h66v262H4z" fill="#231815"/>
      <circle className="o" cx="37" cy="44" r="21" fill="#f3bd9f"/>
      <path d="M20 57c3-17 31-17 34 0a21 21 0 0 1-34 0z" fill="#c9430f"/>
      <circle cx="37" cy="38" r="8" fill="#231815"/>
      <path d="M16 84h42v4H16zM16 94h30v4H16z" fill="#f3bd9f"/>
      <path d="M16 122h42v5H16zM16 136h42v5H16zM16 150h42v5H16z" fill="#6d5d57"/>
      <path d="M16 122h34v5H16zM16 136h26v5H16zM16 150h38v5H16z" fill="#c9430f"/>
      {name && <text x="84" y="40" fontSize={fit(name, 100)} fontWeight="600" fill="#231815">{name}</text>}
      <path d="M84 50h58v5H84z" fill="#c9430f"/>
      <path className="o" d="M84 78h40v7H84z" fill="#231815"/>
      <path d="M84 94h96v4H84zM84 104h88v4H84zM84 114h94v4H84zM84 158h96v4H84zM84 168h76v4H84zM84 178h90v4H84z" fill="#d9cfca"/>
      <path className="o" d="M84 142h52v7H84z" fill="#231815"/>
      <path d="M84 208h28v18H84zM118 208h28v18h-28zM152 208h28v18h-28z" fill="#f3bd9f"/>
    </>
  ),
  portfolio: () => (
    <>
      <path className="o" d="M4 4h192v262H4z" fill="#fff"/>
      <path className="o" d="M16 16h104v110H16z" fill="#f3bd9f"/>
      <circle cx="68" cy="62" r="28" fill="#c9430f"/>
      <path d="M16 126V98l30-20 26 24 20-14 28 22v16z" fill="#231815"/>
      <path className="o" d="M130 16h54v50h-54z" fill="#231815"/>
      <text x="157" y="51" fontSize="28" fontWeight="600" textAnchor="middle" fill="#fff">Aa</text>
      <path className="o" d="M130 76h54v50h-54z" fill="#c9430f"/>
      <path d="M148 88l22 13-22 13z" fill="#fff"/>
      <path className="o" d="M16 138h168v58H16z" fill="#231815"/>
      <path d="M28 180c20-50 44-30 60-14s40 14 84-18" fill="none" stroke="#f3bd9f" strokeWidth="6" strokeLinecap="round"/>
      <circle cx="28" cy="180" r="6" fill="#fff"/>
      <circle cx="172" cy="148" r="6" fill="#fff"/>
      <path d="M16 208h50v44H16z" fill="#c9430f"/>
      <path d="M75 208h50v44H75z" fill="#f3bd9f"/>
      <path d="M134 208h50v44h-50z" fill="#d9cfca"/>
      <path d="M100 216l16 28H84z" fill="#231815"/>
    </>
  ),
  submit: () => (
    <>
      <path className="o" d="M26 4h148v150H26z" fill="#fff"/>
      <path d="M42 24h64v10H42z" fill="#c9430f"/>
      <path d="M42 46h116v5H42zM42 58h104v5H42zM42 70h112v5H42z" fill="#d9cfca"/>
      <path className="o" d="M4 92h192v174H4z" fill="#f3bd9f"/>
      <path d="M4 92l96 84 96-84v174H4z" fill="#f3bd9f"/>
      <path className="o" d="M4 92l96 84 96-84" fill="none" stroke="#231815" strokeWidth="3"/>
      <path d="M4 266l78-104M196 266l-78-104" stroke="#231815" strokeWidth="3" fill="none"/>
      <path d="M4 92h192v174H4z" fill="none" stroke="#231815" strokeWidth="3"/>
      <circle cx="100" cy="184" r="23" fill="#231815"/>
      <path d="M90 184l8 8 14-15" fill="none" stroke="#fff" strokeWidth="5"/>
    </>
  ),
  confirm: ({ name, badge }) => (
    <>
      <path d="M70 0h22l12 36H90zM130 0h-22L96 36h14z" fill="#231815"/>
      <path className="o" d="M22 34h156v232H22z" fill="#fff"/>
      <path className="o" d="M82 44h36v9H82z" fill="#231815"/>
      <path d="M22 66h156v30H22z" fill="#231815"/>
      <text x="100" y="87" fontSize="15" fontWeight="600" textAnchor="middle" fill="#fff">{badge}</text>
      <path className="o" d="M58 110h84v84H58z" fill="#f3bd9f"/>
      <path d="M66 194c0-46 68-46 68 0z" fill="#c9430f"/>
      <circle cx="100" cy="142" r="19" fill="#231815"/>
      {name && <text x="100" y="219" fontSize={fit(name, 130)} fontWeight="600" textAnchor="middle" fill="#231815">{name}</text>}
      <path className="o" d="M58 232h84v8H58z" fill="#c9430f"/>
    </>
  ),
};

/** The paper that belongs to a step: resume, portfolio, submit (envelope) or confirm (ID card). */
export default function Paper({ step, done, name, badge = 'INTERN' }) {
  return <svg aria-hidden="true" viewBox="0 0 200 270" className={`paper ${done ? '' : 'outline-only'}`}>{PAPERS[step]({ name, badge })}</svg>;
}
