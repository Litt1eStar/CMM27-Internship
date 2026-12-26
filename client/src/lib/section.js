// Advisors' pages live under /advisor, students' pages at the top level. Pages and links use paths
// inside their own section ('/companies'); these add and remove the prefix.
export const ADVISOR_BASE = '/advisor';

export const inAdvisorSection = (pathname) => pathname === ADVISOR_BASE || pathname.startsWith(`${ADVISOR_BASE}/`);

/** '/advisor/companies' -> '/companies' */
export const withoutBase = (pathname) => (inAdvisorSection(pathname) ? pathname.slice(ADVISOR_BASE.length) || '/' : pathname);

/** '/companies' -> '/advisor/companies' for advisors, unchanged for students. */
export const withBase = (path, advisor) => (advisor ? ADVISOR_BASE + (path === '/' ? '' : path) : path);
