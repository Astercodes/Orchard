// Reference data from the Health Vault templates (NHS childhood schedule, international equivalence, severity scales).
// [vaccine, brand, dose, recommended age, ageYears]
export const NHS_SCHEDULE = [
  ['DTaP-IPV-Hib-HepB (6-in-1)', 'Vaxelis', '1 of 3', '8 weeks', .15], ['DTaP-IPV-Hib-HepB (6-in-1)', 'Vaxelis', '2 of 3', '12 weeks', .25], ['DTaP-IPV-Hib-HepB (6-in-1)', 'Vaxelis', '3 of 3', '16 weeks', .3],
  ['Meningococcal B (MenB)', 'Bexsero', '1 of 3', '8 weeks', .15], ['Meningococcal B (MenB)', 'Bexsero', '2 of 3', '16 weeks', .3], ['Meningococcal B (MenB)', 'Bexsero', '3 of 3', '1 year', 1],
  ['Rotavirus (oral)', 'Rotarix', '1 of 2', '8 weeks', .15], ['Rotavirus (oral)', 'Rotarix', '2 of 2', '12 weeks', .25],
  ['PCV13 Pneumococcal', 'Prevenar 13', '1 of 2', '12 weeks', .25], ['PCV13 Pneumococcal', 'Prevenar 13', '2 of 2', '1 year', 1],
  ['Hib and Meningococcal C', 'Menitorix', '1', '1 year', 1], ['MMR (Measles, Mumps, Rubella)', 'Priorix / MMRvaxPro', '1 of 2', '1 year', 1], ['Meningococcal ACWY (MenACWY)', 'Nimenrix / Menveo', '1', '1 year', 1],
  ['Annual Flu vaccine (nasal)', 'Fluenz Tetra', 'Annual', '2 years (annual)', 2], ['Annual Flu vaccine (nasal)', 'Fluenz Tetra', 'Annual', '3 years (annual)', 3],
  ['DTaP-IPV (4-in-1) Booster', 'Infanrix IPV', '1', '3-4 years', 3.5], ['MMR (Measles, Mumps, Rubella)', 'Priorix / MMRvaxPro', '2 of 2', '3-4 years', 3.5],
  ['Human Papillomavirus (HPV)', 'Gardasil 9', '1 of 2', 'Year 8 (12-13 yrs)', 12.5], ['Human Papillomavirus (HPV)', 'Gardasil 9', '2 of 2', '6-12m after dose 1', 13],
  ['Meningococcal ACWY (MenACWY)', 'Nimenrix / Menveo', 'School booster', 'Year 9-10', 14], ['Td/IPV Booster (Tetanus, Diphtheria, Polio)', 'Revaxis', '1', 'Year 9-10 (14 yrs)', 14],
  ['Annual Flu vaccine (school age)', 'Fluenz Tetra', 'Annual', 'School age (annual)', 5], ['COVID-19 (if recommended)', 'As per national guidance', 'As advised', 'As per national guidance', 99],
];
export const INTL_EQUIV = [
  ['DTaP/DTP/DPT series', 'Diphtheria, tetanus, pertussis', 'Most countries use combination vaccines. Check whether Hep B and Hib were included. The UK 6-in-1 covers both.'],
  ['OPV (oral polio)', 'Polio', 'Oral polio vaccine is used in many countries. Check immunity is adequate; an IPV booster may be needed.'],
  ['BCG (Tuberculosis)', 'TB', 'The UK does not routinely vaccinate. Given to high-risk groups. A scar is visible if given.'],
  ['JE (Japanese Encephalitis)', 'Japanese Encephalitis', 'Travel or residence in Asia. Record doses and brand.'],
  ['Varicella (Chickenpox)', 'Varicella', 'Not routine in the UK. Widely given in the USA, Europe and Australia. Confirms immunity.'],
  ['MMR / MMRV', 'Measles, mumps, rubella (+ varicella)', 'Most countries use MMR. Some use MMRV, which includes varicella. Count doses carefully.'],
  ['Hep B series', 'Hepatitis B', 'The UK now includes Hep B in the 6-in-1. Older records may show a standalone Hep B series.'],
  ['Rotavirus', 'Rotavirus gastroenteritis', 'Different brands are used globally. Rotarix is 2 doses; RotaTeq is 3 doses.'],
];
export const UNI_REQS = [
  ['UK universities', 'MMR is strongly recommended. Some healthcare courses need occupational health clearance: Hep B, MMR, varicella immunity, annual flu and BCG status. Check each course.'],
  ['US universities', 'Typically require proof of MMR x2, varicella, Tdap and meningococcal ACWY; some also require Hep B. Original batch numbers and dates are usually asked for.'],
  ['Australian universities', 'MMR, varicella, Hep B and whooping cough (pertussis) are commonly required for placements.'],
  ['Gap year and volunteering', 'A Yellow Fever certificate and other travel vaccines may be needed. Book travel clinics 6 to 8 weeks ahead.'],
];
export const SEVERITY = ['1: Mild', '2: Moderate', '3: Severe', '4: Anaphylaxis', '5: Cardiac or respiratory arrest'];
export const SEV_HELP = ['Local or minor: localised hives, itchy mouth, sneezing.', 'Several body systems, but airway and circulation are fine: widespread hives, vomiting, mild wheeze.', 'Significant breathing or swelling difficulty needing treatment.', 'Airway, breathing or circulation affected. Adrenaline and 999.', 'Resuscitation. Always 999.'];
export const ANAPH = ['Lie the child flat (or sit up if breathing is difficult). Do not let them stand or walk.', 'Give the adrenaline auto-injector into the outer thigh straight away. Note the time.', 'Call 999 and say "anaphylaxis". Do not wait to see if it works.', 'If no improvement after 5 minutes, give a second auto-injector in the other thigh.', 'Stay with the child. Keep them lying flat. Be ready to start CPR.', 'Every child who has had adrenaline must go to hospital, even if they seem recovered.'];
export const SPECIALTIES = ['Allergy and Immunology', 'Respiratory / Asthma', 'Paediatrics (general)', 'CAMHS / Psychiatry', 'Neurology', 'ENT', 'Cardiology', 'Dermatology', 'Gastroenterology', 'Orthopaedics', 'Ophthalmology', 'Dentistry / Orthodontics', 'Speech and Language', 'Occupational Therapy', 'Physiotherapy', 'Psychology / Therapy', 'Other'];
export const ROUTES = ['Oral tablet', 'Oral liquid', 'Inhaler (MDI)', 'Nasal spray', 'Eye drops', 'Topical cream', 'Injection', 'Auto-injector', 'Patch', 'Other'];
export const FREQS = ['Once daily (OD)', 'Twice daily (BD)', 'Three times daily (TDS)', 'Four times daily (QDS)', 'PRN (as needed)', 'Weekly', 'Monthly', 'Single dose', 'Other'];
