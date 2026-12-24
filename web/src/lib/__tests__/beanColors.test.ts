import { it, expect } from "vitest";
import { beanColors, blankColor } from "../beanColors";
import { normalizeShot } from "../shots";

it("assigns stable colors in first ID order across spellings, dates and wraps", () => {
  const shots = Array.from({ length: 11 }, (_, id) =>
    normalizeShot({ id, bean_name: "Bean " + id })!,
  );
  const colors = beanColors(shots);
  expect(colors.get("bean 10")).toBe("#f2a65a");
  expect(colors.get("")).toBe(blankColor);
  expect(
    beanColors([
      ...shots.reverse(),
      normalizeShot({ id: 20, bean_name: "BEAN 0", date: "2010-01-01" })!,
    ]),
  ).toEqual(colors);
});
