const DEPT_ABBR = {
  'information technology': 'IT',
  'computer technology': 'CM',
  'electronics and telecommunication': 'E&TC',
  'electrical': 'EL',
  'mechanical': 'ME',
  'mechatronics': 'MT',
  'polymer': 'PM',
  'civil': 'CE',
  'automobile': 'AE',
  'dress design': 'DD',
  'interior design': 'ID',
};

/**
 * Returns the department abbreviation for a given department name.
 * Falls back to first 2 uppercase letters of the dept name if not found.
 */
function getDeptAbbr(department) {
  if (!department) return '';
  const key = department.trim().toLowerCase();
  return DEPT_ABBR[key] || department.trim().slice(0, 2).toUpperCase();
}

module.exports = { getDeptAbbr };
