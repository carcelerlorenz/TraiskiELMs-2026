import ictImage from "../../PHOTO/ict.jpeg";
import electricalImage from "../../PHOTO/electrical.jpeg";
import automotiveImage from "../../PHOTO/automotive.jpeg";
import computerImage from "../../PHOTO/computer.jpeg";

export const enrolledSubjects = [
  {
    code: "ORALCOM",
    name: "Oral Communication",
    teacher: "Mr. Adrian Cruz",
    progress: 75,
    units: "8 Units",
    schedule: "Mon & Wed",
    image: ictImage,
  },
  {
    code: "GENMATH",
    name: "General Mathematics",
    teacher: "Ms. Maria Reyes",
    progress: 58,
    units: "6 Units",
    schedule: "Tue & Thu",
    image: electricalImage,
  },
  {
    code: "ELS",
    name: "Earth and Life Science",
    teacher: "Mr. Daniel Santos",
    progress: 42,
    units: "7 Units",
    schedule: "Wed & Fri",
    image: computerImage,
  },
  {
    code: "PERDEV",
    name: "Personal Development",
    teacher: "Mr. Carlo Mendoza",
    progress: 86,
    units: "5 Units",
    schedule: "Mon & Fri",
    image: automotiveImage,
  },
  {
    code: "PRECAL",
    name: "Pre-Calculus",
    teacher: "Ms. Angela Flores",
    progress: 64,
    units: "7 Units",
    schedule: "Tue & Fri",
    image: computerImage,
  },
  {
    code: "GENBIO1",
    name: "General Biology 1",
    teacher: "Mr. Paolo Garcia",
    progress: 51,
    units: "8 Units",
    schedule: "Mon & Thu",
    image: ictImage,
  },
];

export const completedSubjects = [
  {
    code: "EMTECH",
    name: "Empowerment Technologies",
    teacher: "Ms. Liza Ramos",
    progress: 100,
    units: "6 Units",
    schedule: "Completed",
    image: computerImage,
  },
  {
    code: "21CLIT",
    name: "21st Century Literature",
    teacher: "Mr. Noel Castillo",
    progress: 100,
    units: "7 Units",
    schedule: "Completed",
    image: ictImage,
  },
  {
    code: "UCSP",
    name: "Understanding Culture, Society, and Politics",
    teacher: "Ms. Sofia Navarro",
    progress: 100,
    units: "6 Units",
    schedule: "Completed",
    image: electricalImage,
  },
  {
    code: "PEH",
    name: "Physical Education and Health",
    teacher: "Mr. Marco Villanueva",
    progress: 100,
    units: "5 Units",
    schedule: "Completed",
    image: automotiveImage,
  },
];
