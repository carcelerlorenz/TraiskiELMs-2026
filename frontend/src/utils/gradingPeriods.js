import API from "./api";

// The grading periods set by an admin (Grading Periods page), loaded with the
// teacher's classes. `gradingPeriods` is the active names in order; it starts
// as SRTVHS's three quarters and is updated in place, so pages can import it
// directly.
export const gradingPeriods = ["1st Quarter", "2nd Quarter", "3rd Quarter"];
let current = gradingPeriods[0];

// Today's period from the admin's dates; the first period when no dates are set.
export const currentGradingPeriod = () => current;

// A remembered or saved period that is still in use, else today's period.
export const knownGradingPeriod = (value) => (gradingPeriods.includes(value) ? value : current);

// Never fails: without an answer the last list (or the default) is kept.
export function loadGradingPeriods() {
  return API.get("/grading-periods").then(
    (response) => {
      const { periods, current: today } = response.data.data;
      const names = periods.map((period) => period.name);
      if (names.length) gradingPeriods.splice(0, gradingPeriods.length, ...names);
      current = names.includes(today) ? today : gradingPeriods[0];
    },
    () => {},
  );
}
