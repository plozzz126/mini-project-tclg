import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useState,
} from "react";
import { tripsReducer } from "../lib/tripsReducer";
import { loadTrips, saveTrips } from "../lib/storage";
const TripsContext = createContext(null);
export function TripsProvider({ children }) {
  const [trips, dispatch] = useReducer(tripsReducer, undefined, () =>
    loadTrips(),
  );
  const [storageError, setStorageError] = useState(false);
  useEffect(() => {
    setStorageError(!saveTrips(trips));
  }, [trips]);
  return (
    <TripsContext.Provider value={{ trips, dispatch, storageError }}>
      {children}
    </TripsContext.Provider>
  );
}
export const useTrips = () => useContext(TripsContext);
