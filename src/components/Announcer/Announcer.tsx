import { SrOnly } from "@frontguys/ds";
import type { ReactElement, ReactNode } from "react";
import {
  createContext,
  use,
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

type Announce = (message: string) => void;

const AnnouncerContext = createContext<Announce | null>(null);

/** Delay letting screen readers notice an emptied region before a repeated message */
const RESET_DELAY_MS = 100;

interface AnnouncerProps {
  children: ReactNode;
}

/**
 * Polite live region shared by the whole app (RGAA 7.5, status messages).
 * Use `useAnnounce()` to vocalise a message without moving the focus.
 */
export const Announcer = ({ children }: AnnouncerProps): ReactElement => {
  const [message, setMessage] = useState("");
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const announce = useCallback<Announce>((next) => {
    clearTimeout(timer.current);
    setMessage("");
    timer.current = setTimeout(() => setMessage(next), RESET_DELAY_MS);
  }, []);

  const value = useMemo(() => announce, [announce]);

  return (
    <AnnouncerContext value={value}>
      {children}
      {/* role="status" plutôt que <output> : <output> n'est pas exposé comme région live par tous les couples navigateur et lecteur d'écran */}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role */}
      <SrOnly aria-atomic="true" role="status">
        {message}
      </SrOnly>
    </AnnouncerContext>
  );
};

/** Returns the function vocalising a status message */
export const useAnnounce = (): Announce => {
  const announce = use(AnnouncerContext);
  if (!announce) {
    throw new Error("useAnnounce doit être utilisé dans <Announcer>");
  }
  return announce;
};
