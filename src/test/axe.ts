import axe from "axe-core";

/**
 * Lance axe-core sur un conteneur. Le contraste n'est pas calculable dans happy-dom :
 * il est vérifié dans Storybook (addon a11y) et à la main.
 */
export const axeViolations = async (container: Element): Promise<string[]> => {
  const results = await axe.run(container, {
    rules: { "color-contrast": { enabled: false } },
  });
  return results.violations.map(
    (v) => `${v.id}: ${v.help} (${v.nodes.length})`
  );
};
