import { createContext, useContext, useEffect, useId } from "react";

export const UnsavedChangesContext = createContext(() => {});

export function useUnsavedChanges(isDirty) {
  const sourceId = useId();
  const registerChange = useContext(UnsavedChangesContext);

  useEffect(() => {
    registerChange(sourceId, Boolean(isDirty));
    return () => registerChange(sourceId, false);
  }, [isDirty, registerChange, sourceId]);
}
