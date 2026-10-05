import { createContext, useContext } from "react";

export const TeacherDataContext = createContext(null);

// Teacher portal data and actions, provided by App while a teacher is signed in.
export function useTeacherData() {
  const value = useContext(TeacherDataContext);
  if (!value) throw new Error("useTeacherData must be used inside the teacher portal.");
  return value;
}
