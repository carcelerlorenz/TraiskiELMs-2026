// "1 student", "2 students"; plural forms other than +s are passed in
// ("class", "classes").
export const plural = (count, singular, pluralForm = `${singular}s`) =>
  `${count} ${Number(count) === 1 ? singular : pluralForm}`;
