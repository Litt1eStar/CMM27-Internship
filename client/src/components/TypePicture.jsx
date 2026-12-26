// One picture per business type, found by the name in supabase/migrations/001_schema.sql.
export const PICTURE_OF = {
  'โปรดักชั่น งานโฆษณา และสื่อออนไลน์': 'film',
  'ผลิตรายการโทรทัศน์': 'tv',
  'ผลิตสื่อออนไลน์และออฟไลน์': 'media',
  'งานออกแบบ': 'design',
  'งานการศึกษา งานฝึกอบรม': 'education',
  'งานวิศวกรรม': 'engineering',
  'งานบริการ งานท่องเที่ยว': 'travel',
  'งานไอที': 'it',
  'งานประกันภัย': 'insurance',
  'งานการตลาด': 'market',
  'งานอสังหาริมทรัพย์': 'property',
  'งานขาย': 'sales',
};

const PICTURES = {
  film: (
    <>
      <path d="M44 74h152v90H44z" fill="#231815"/>
      <path d="M40 46l150-30 5 24L45 70z" fill="#fff"/>
      <path d="M40 46l24-5 14 22-33 7zM96 35l28-6 14 22-28 6zM156 23l28-6 11 23-25 5z" fill="#231815"/>
      <path d="M44 74h152v18H44z" fill="#fff"/>
      <path d="M56 74h24L68 92H44zM104 74h24l-12 18H92zM152 74h24l-12 18h-24z" fill="#c9430f"/>
      <path d="M104 108l36 21-36 21z" fill="#c9430f"/>
      <circle cx="44" cy="76" r="7" fill="#f3bd9f"/>
    </>
  ),
  it: (
    <>
      <path d="M30 26h152v112H30z" fill="#231815"/>
      <path d="M30 26h152v18H30z" fill="#c9430f"/>
      <circle cx="41" cy="35" r="3.5" fill="#fff"/>
      <circle cx="52" cy="35" r="3.5" fill="#fff"/>
      <path d="M44 60h36v7H44zM56 76h58v7H56zM56 92h34v7H56zM44 108h22v7H44z" fill="#f3bd9f"/>
      <path d="M86 60h26v7H86zM96 92h40v7H96z" fill="#fff"/>
      <path d="M128 82h84v82h-84z" fill="#fff"/>
      <path d="M128 82h84v14h-84z" fill="#231815"/>
      <path d="M160 112l-14 16 14 16M180 112l14 16-14 16" fill="none" stroke="#c9430f" strokeWidth="7"/>
    </>
  ),
  design: (
    <>
      <circle cx="82" cy="94" r="58" fill="#c9430f"/>
      <path d="M96 34h104v104H96z" fill="#231815"/>
      <path d="M96 38a58 58 0 0 1 0 100z" fill="#fff"/>
      <path d="M60 156c40-90 90 20 156-92" fill="none" stroke="#f3bd9f" strokeWidth="7"/>
      <path d="M53 149h14v14H53zM209 57h14v14h-14zM129 102h14v14h-14z" fill="#fff" stroke="#231815" strokeWidth="3"/>
    </>
  ),
  tv: (
    <>
      <path d="M34 62h118v76H34z" fill="#231815"/>
      <path d="M152 86l46-24v76l-46-24z" fill="#c9430f"/>
      <circle cx="66" cy="40" r="26" fill="#231815"/>
      <circle cx="122" cy="40" r="26" fill="#231815"/>
      <circle cx="66" cy="40" r="10" fill="#f3bd9f"/>
      <circle cx="122" cy="40" r="10" fill="#f3bd9f"/>
      <path d="M48 78h54v32H48z" fill="#fff"/>
      <circle cx="130" cy="86" r="7" fill="#c9430f"/>
      <path d="M86 138h14l24 42h-14zM100 138H86l-24 42h14z" fill="#231815"/>
    </>
  ),
  market: (
    <>
      <path d="M60 74l104-46v112L60 100z" fill="#c9430f"/>
      <path d="M36 72h30v32H36z" fill="#231815"/>
      <path d="M164 20h14v128h-14z" fill="#231815"/>
      <path d="M66 104h26l12 50H80z" fill="#231815"/>
      <path d="M192 58l22-12M194 84h26M192 110l22 12" stroke="#231815" strokeWidth="7" fill="none"/>
      <path d="M60 74l104-46v26L60 84z" fill="#fff"/>
    </>
  ),
  media: (
    <>
      <path d="M46 40h92v124H46z" fill="#fff"/>
      <path d="M46 40h92v44H46z" fill="#c9430f"/>
      <circle cx="72" cy="62" r="11" fill="#f3bd9f"/>
      <path d="M92 84l20-28 26 28z" fill="#231815"/>
      <path d="M58 98h68v6H58zM58 112h68v6H58zM58 126h46v6H58z" fill="#d9cfca"/>
      <path d="M124 22h70v132h-70z" fill="#231815"/>
      <path d="M131 34h56v98h-56z" fill="#f3bd9f"/>
      <path d="M148 66l30 17-30 17z" fill="#c9430f"/>
      <circle cx="159" cy="143" r="5" fill="#fff"/>
    </>
  ),
  education: (
    <>
      <path d="M120 24l96 42-96 42-96-42z" fill="#231815"/>
      <path d="M64 88v42c0 24 112 24 112 0V88l-56 24z" fill="#c9430f"/>
      <path d="M120 66l72 14v44" fill="none" stroke="#fff" strokeWidth="5"/>
      <path d="M182 122h20l5 32h-30z" fill="#f3bd9f"/>
      <circle cx="192" cy="122" r="9" fill="#231815"/>
    </>
  ),
  engineering: (
    <>
      <path d="M34 34h150v112H34z" fill="#c9430f"/>
      <path d="M48 48h122v84H48z" fill="none" stroke="#fff" strokeWidth="3"/>
      <path d="M64 118V78l36-20 36 20v40zM64 78h72M100 58v60" fill="none" stroke="#fff" strokeWidth="4"/>
      <path d="M166 74l8 0 3 13 11 5 11-7 10 10-7 11 5 11 13 3v14l-13 3-5 11 7 11-10 10-11-7-11 5-3 13h-14l-3-13-11-5-11 7-10-10 7-11-5-11-13-3v-14l13-3 5-11-7-11 10-10 11 7 11-5 3-13z" fill="#231815"/>
      <circle cx="167" cy="127" r="17" fill="#f3bd9f"/>
    </>
  ),
  travel: (
    <>
      <path d="M96 46V22h52v24" fill="none" stroke="#231815" strokeWidth="9"/>
      <path d="M50 46h144v106H50z" fill="#c9430f"/>
      <path d="M74 46h14v106H74zM156 46h14v106h-14z" fill="#231815"/>
      <path d="M98 68h48v34H98z" fill="#fff"/>
      <path d="M98 102l16-20 12 12 8-8 12 16z" fill="#231815"/>
      <circle cx="134" cy="77" r="4.5" fill="#c9430f"/>
      <circle cx="80" cy="158" r="9" fill="#231815"/>
      <circle cx="164" cy="158" r="9" fill="#231815"/>
      <path d="M112 114h20v26h-20z" fill="#f3bd9f"/>
    </>
  ),
  insurance: (
    <>
      <path d="M28 92a92 74 0 0 1 184 0z" fill="#c9430f"/>
      <path d="M89 92c0-44 14-68 31-74 17 6 31 30 31 74z" fill="#231815"/>
      <path d="M116 8h8v14h-8z" fill="#231815"/>
      <path d="M120 92v54c0 20 28 20 28 2" fill="none" stroke="#231815" strokeWidth="8"/>
      <path d="M58 122h40v42H58z" fill="#fff"/>
      <path d="M50 124l28-22 28 22z" fill="#231815"/>
      <path d="M71 142h14v22H71z" fill="#f3bd9f"/>
    </>
  ),
  property: (
    <>
      <path d="M36 62h66v104H36z" fill="#231815"/>
      <path d="M48 76h14v14H48zM76 76h14v14H76zM48 102h14v14H48zM76 128h14v14H76z" fill="#f3bd9f"/>
      <path d="M76 102h14v14H76zM48 128h14v14H48z" fill="#fff"/>
      <path d="M102 98h98v68h-98z" fill="#fff"/>
      <path d="M90 102l61-54 61 54z" fill="#c9430f"/>
      <path d="M138 122h26v44h-26z" fill="#231815"/>
      <path d="M112 118h16v16h-16zM174 118h16v16h-16z" fill="#f3bd9f"/>
      <path d="M24 166h196v5H24z" fill="#231815"/>
    </>
  ),
  sales: (
    <>
      <path d="M44 74h152v92H44z" fill="#fff"/>
      <path d="M38 30h164v14H38z" fill="#231815"/>
      <path d="M38 44h33v32a16 14 0 0 1-33 0zM104 44h33v32a16 14 0 0 1-33 0zM170 44h32v32a16 14 0 0 1-32 0z" fill="#c9430f"/>
      <path d="M71 44h33v32a16 14 0 0 1-33 0zM137 44h33v32a16 14 0 0 1-33 0z" fill="#f3bd9f"/>
      <path d="M58 106h30v60H58z" fill="#231815"/>
      <path d="M102 106h80v40h-80z" fill="#231815"/>
      <path d="M122 122h28l-4 24h-20z" fill="#c9430f"/>
      <path d="M128 122c0-14 16-14 16 0" fill="none" stroke="#fff" strokeWidth="3"/>
    </>
  ),
  other: (
    <>
      <path d="M92 54V30h56v24" fill="none" stroke="#231815" strokeWidth="9"/>
      <path d="M36 54h168v102H36z" fill="#c9430f"/>
      <path d="M36 54h168v44l-84 20-84-20z" fill="#231815"/>
      <path d="M108 104h24v24h-24z" fill="#f3bd9f"/>
    </>
  ),
};

/** What a company does, as a drawing. Types without their own get a briefcase. */
export default function TypePicture({ type, className = '', style }) {
  return <svg aria-hidden="true" viewBox="0 0 240 180" className={`type-picture ${className}`} style={style}>{PICTURES[PICTURE_OF[type] ?? 'other']}</svg>;
}
