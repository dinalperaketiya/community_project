export const SUSL_FACULTIES = [
  'Faculty of Agricultural Sciences',
  'Faculty of Applied Sciences',
  'Faculty of Computing',
  'Faculty of Geomatics',
  'Faculty of Graduate Studies',
  'Faculty of Management Studies',
  'Faculty of Medicine',
  'Faculty of Social Sciences & Languages',
  'Faculty of Technology'
] as const;

export type SuslFaculty = typeof SUSL_FACULTIES[number];
