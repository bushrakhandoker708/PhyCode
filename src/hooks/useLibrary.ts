import { useCallback, useEffect, useState } from "react";
import { firebaseConfigured } from "@/firebase/firebase";
import { useLoad } from "@/hooks/useLoad";
import { loadProblems, loadStudent, type Student } from "@/lib/problems";

/** The exercise library, and what the signed-in student has done in it. */
export function useLibrary(uid: string | undefined) {
  const library = useLoad(firebaseConfigured ? loadProblems : null);
  const [student, setStudent] = useState<Student | null>(null);
  const [studentFailed, setFailed] = useState(false);

  const loadAgain = useCallback(() => {
    let current = true;
    setStudent(null);
    setFailed(false);
    if (uid)
      loadStudent(uid).then(
        (data) => current && setStudent(data),
        () => current && setFailed(true)
      );
    return () => {
      current = false;
    };
  }, [uid]);
  useEffect(loadAgain, [loadAgain]);

  return { library, student, studentFailed };
}
