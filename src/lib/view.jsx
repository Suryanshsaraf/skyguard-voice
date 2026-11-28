import { createContext, useContext } from "react";

/** Signed-in staff member plus the role the console is currently rendered for. */
export const ViewContext = createContext({ user: null, role: "admin" });

export const useView = () => useContext(ViewContext);