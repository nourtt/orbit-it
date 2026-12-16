import {
  createContext,
  useContext,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { initial, reducer } from "./model.js";
const Workspace = createContext(null);
export function useWorkspace() {
  return useContext(Workspace);
}
export function WorkspaceProvider({ api, children }) {
  const [state, dispatch] = useReducer(reducer, null, initial);
  const [attempt, retry] = useState(0);
  const busy = useRef(false);
  useEffect(() => {
    let active = true;
    dispatch({ type: "load" });
    api
      .read()
      .then((data) => {
        if (active) dispatch({ type: "success", data });
      })
      .catch((e) => {
        if (active) dispatch({ type: "failure", message: e.message });
      });
    return () => {
      active = false;
    };
  }, [api, attempt]);
  // Refresh other users' changes without replacing pending edits or late responses.
  const revision = useRef(0);
  useEffect(() => {
    if (!state.data?.user) return;
    let disposed = false,
      pending = false;
    async function refresh() {
      if (busy.current || pending || document.hidden) return;
      pending = true;
      const version = revision.current;
      try {
        const data = await api.read();
        if (
          !disposed &&
          version === revision.current &&
          JSON.stringify(data) !== JSON.stringify(state.data)
        )
          dispatch({ type: "success", data });
      } catch (e) {
        if (!disposed && version === revision.current)
          dispatch({ type: "failure", message: e.message });
      } finally {
        pending = false;
      }
    }
    const timer = setInterval(refresh, 10000);
    window.addEventListener("focus", refresh);
    return () => {
      disposed = true;
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [api, state.data]);
  async function commit(action) {
    if (busy.current) return false;
    busy.current = true;
    revision.current++;
    dispatch({ type: "saving" });
    try {
      const data = await api.write(state.data, { ...action, time: Date.now() });
      dispatch({ type: "success", data });
      return true;
    } catch (e) {
      dispatch({ type: "failure", message: e.message });
      return false;
    } finally {
      busy.current = false;
    }
  }
  if (!state.data)
    return (
      <main role="status">
        {state.phase === "error" ? (
          <>
            <h2>Unable to load workspace</h2>
            <p>{state.error}</p>
            <button onClick={() => retry(attempt + 1)}>Retry</button>
          </>
        ) : (
          "Loading workspace…"
        )}
      </main>
    );
  return (
    <Workspace.Provider
      value={{
        ...state.data,
        commit,
        saving: state.phase === "saving",
        error: state.error,
      }}
    >
      {children}
    </Workspace.Provider>
  );
}
