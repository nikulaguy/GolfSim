import { LinkButton } from "@frontguys/ds";
import type { ComponentProps, MouseEvent, ReactElement } from "react";
import { useHref, useNavigate } from "react-router";

type RouterLinkButtonProps = Omit<ComponentProps<typeof LinkButton>, "href"> & {
  to: string;
};

/** LinkButton du DS branché sur le routeur : navigation sans rechargement, clic molette et Ctrl conservés */
export const RouterLinkButton = ({
  to,
  onClick,
  ...props
}: RouterLinkButtonProps): ReactElement => {
  const navigate = useNavigate();
  const href = useHref(to);
  const handleClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    onClick?.(event);
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    navigate(to);
  };
  return <LinkButton href={href} onClick={handleClick} {...props} />;
};
