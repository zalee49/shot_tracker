import { describe, expect, it } from "vitest";
import { ALL_BEANS, beanFromQuery, beanQuery, buildShotLog, entriesForBean, findBean } from "../shotLog";
import type { Shot } from "../shots";

function shot(overrides: Partial<Shot>): Shot {
  return {
    id: null,
    date: null,
    bean_name: "",
    roaster: "",
    origin: "",
    roast_level: "",
    process_method: "",
    roast_date: null,
    dose: null,
    yield: null,
    brew_time: null,
    grind_size: "",
    grind_direction: "",
    temperature: null,
    rating: null,
    tasting_notes: "",
    ...overrides,
  };
}

const kenyaOld = shot({ id: 1, bean_name: "kenya aa" });
const colombia = shot({ id: 2, bean_name: "Colombia" });
const kenyaMiddle = shot({ id: 3, bean_name: "KENYA  AA" });
const kenyaNew = shot({ id: 10, bean_name: "Kenya AA" });
const newestFirst = [kenyaNew, kenyaMiddle, colombia, kenyaOld];

describe("buildShotLog", () => {
  it("returns an empty log for no shots", () => {
    expect(buildShotLog([])).toEqual({ lastShot: null, beans: [], entries: [] });
  });

  it("lists shots newest first, each with the previous shot of the same bean", () => {
    const log = buildShotLog(newestFirst);
    expect(log.lastShot).toBe(kenyaNew);
    expect(log.entries).toEqual([
      { shot: kenyaNew, previousShot: kenyaMiddle },
      { shot: kenyaMiddle, previousShot: kenyaOld },
      { shot: colombia, previousShot: null },
      { shot: kenyaOld, previousShot: null },
    ]);
  });

  it("lists each bean once, most recently used first, under its newest spelling", () => {
    expect(buildShotLog(newestFirst).beans).toEqual([
      { color: "#f2a65a", name: "Kenya AA", latestShot: kenyaNew },
      { color: "#5fb3a3", name: "Colombia", latestShot: colombia },
    ]);
  });

  it("gives the same log for shuffled input and leaves the input alone", () => {
    const shuffled = [colombia, kenyaNew, kenyaOld, kenyaMiddle];
    const original = [...shuffled];
    expect(buildShotLog(shuffled)).toEqual(buildShotLog(newestFirst));
    expect(shuffled).toEqual(original);
  });

  it("keeps shots with a blank bean name, without a bean or a previous shot", () => {
    const blankNew = shot({ id: 5, bean_name: "  " });
    const blankOld = shot({ id: 4 });
    expect(buildShotLog([blankNew, blankOld])).toEqual({
      lastShot: blankNew,
      beans: [],
      entries: [
        { shot: blankNew, previousShot: null },
        { shot: blankOld, previousShot: null },
      ],
    });
  });

  it("sorts a shot without an id last", () => {
    const noId = shot({ bean_name: "Brazil" });
    const idZero = shot({ id: 0, bean_name: "Peru" });
    const log = buildShotLog([noId, idZero, colombia]);
    expect(log.entries.map((entry) => entry.shot)).toEqual([colombia, idZero, noId]);
  });
});

describe("finding a bean", () => {
  const { beans, entries } = buildShotLog(newestFirst);

  it("finds a saved bean whatever the case or spacing", () => {
    expect(findBean(beans, "  kenya   aa ")?.name).toBe("Kenya AA");
    expect(findBean(beans, "Brazil")).toBeNull();
    expect(findBean(beans, " ")).toBeNull();
  });

  it("returns only that bean's entries, newest first", () => {
    expect(entriesForBean(entries, "kenya aa").map((entry) => entry.shot.id)).toEqual([10, 3, 1]);
    expect(entriesForBean(entries, "Brazil")).toEqual([]);
  });

  it("matches nothing for a blank name, even when blank shots exist", () => {
    expect(entriesForBean(buildShotLog([shot({ id: 1 })]).entries, "")).toEqual([]);
  });
});

describe("History and Insights bean links", () => {
  it("round-trips any bean name and ignores a repeated ?bean=", () => {
    expect(beanQuery(ALL_BEANS)).toBe("");
    expect(beanFromQuery({ bean: ["A", "B"] })).toBeUndefined();
    for (const name of ["__all__", "Kenya & Co", "A+B"]) {
      const params = new URLSearchParams(beanQuery(name));
      expect(beanFromQuery(Object.fromEntries(params))).toBe(name);
    }
  });
});

it("sorts dated shots ahead of higher backdated and undated ids", () => {
  const log = buildShotLog([kenyaNew, {...kenyaOld,date:"2026-12-20"}, {...kenyaMiddle,date:"2026-12-01"}]);
  expect(log.entries.map(e=>e.shot.id)).toEqual([1,3,10]);
});
