import { createContext, useContext } from "react";

export const StudentDataContext = createContext(null);

// Student portal data and actions, provided by App while a student is signed in.
export function useStudentData() {
  const value = useContext(StudentDataContext);
  if (!value) throw new Error("useStudentData must be used inside the student portal.");
  return value;
}

// For components shared by every role (e.g. the sidebar): null unless a student is signed in.
export function useOptionalStudentData() {
  return useContext(StudentDataContext);
}
