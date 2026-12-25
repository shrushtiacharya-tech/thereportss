/* Free-licensed story photos: strict entity match, accepted licenses
   only, generic headlines get no photo. Network is mocked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  extractEntities, entityMatches, acceptedLicense,
  parseCommonsResults, parseOpenverseResults, findFreeImageCandidates,
} from "./free-images.mjs";

test("entity extraction: person, place, generic", () => {
  assert.deepEqual(
    extractEntities("Rahul Gandhi Questions Government Over Trade Deal in Parliament"),
    ["Rahul Gandhi"]);
  assert.equal(
    extractEntities("Madhya Pradesh Cabinet Meets in Chitrakoot, Approves Works")[0],
    "Chitrakoot");
  assert.equal(extractEntities("Indore Faces Water Crisis")[0], "Indore");
  assert.deepEqual(
    extractEntities("Sensex Falls 400 Points, Gold Prices Rise in Early Trade"), []);
  assert.deepEqual(
    extractEntities("Gold Prices Vary Across Cities as Fuel Rates Remain Unchanged"), []);
  // A state alone is not a photo subject (random in-state photo).
  assert.deepEqual(extractEntities("Madhya Pradesh Approves New Scheme"), []);
});

test("strict entity matching and licenses", () => {
  assert.ok(entityMatches("Rahul Gandhi", "Rahul Gandhi (2008)"));
  assert.ok(!entityMatches("Rahul Gandhi", "Congress rally in Delhi"));
  assert.ok(!entityMatches("Indore", "Madhya Pradesh map"));
  for (const ok of ["CC0", "Public domain", "CC BY 4.0", "CC BY-SA 3.0"])
    assert.ok(acceptedLicense(ok), ok);
  for (const bad of ["CC BY-NC 4.0", "CC BY-ND 4.0", "GFDL", "All rights reserved", ""])
    assert.ok(!acceptedLicense(bad), bad || "(empty)");
});

const commonsPayload = {
  query: { pages: {
    1: { title: "File:Rahul Gandhi (2008).jpg", imageinfo: [{
      url: "https://upload.wikimedia.org/wikipedia/commons/a/ab/Rahul_Gandhi.jpg",
      thumburl: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Rahul_Gandhi.jpg/1200px-Rahul_Gandhi.jpg",
      mime: "image/jpeg", width: 1600, height: 1200,
      extmetadata: {
        LicenseShortName: { value: "CC BY-SA 3.0" },
        Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:X">Indian National Congress</a>' },
        ImageDescription: { value: "Rahul Gandhi at a rally" },
      } }] },
    2: { title: "File:Congress rally Delhi.jpg", imageinfo: [{
      url: "https://upload.wikimedia.org/wikipedia/commons/c/cd/Rally.jpg",
      mime: "image/jpeg", width: 1600, height: 1200,
      extmetadata: { LicenseShortName: { value: "CC BY 4.0" },
        Artist: { value: "Someone" }, ImageDescription: { value: "A rally" } } }] },
    3: { title: "File:Rahul Gandhi map.jpg", imageinfo: [{
      url: "https://upload.wikimedia.org/wikipedia/commons/e/ef/Map.jpg",
      mime: "image/jpeg", width: 1600, height: 1200,
      extmetadata: { LicenseShortName: { value: "CC BY 4.0" },
        Artist: { value: "Someone" }, ImageDescription: { value: "Rahul Gandhi" } } }] },
    4: { title: "File:Rahul Gandhi press photo.jpg", imageinfo: [{
      url: "https://upload.wikimedia.org/wikipedia/commons/f/f0/Press.jpg",
      mime: "image/jpeg", width: 1600, height: 1200,
      extmetadata: { LicenseShortName: { value: "CC BY-NC 4.0" },
        Artist: { value: "Agency" }, ImageDescription: { value: "Rahul Gandhi" } } }] },
  } },
};

test("Commons: only strict, free-license, non-map matches with credit", () => {
  const out = parseCommonsResults(commonsPayload, "Rahul Gandhi");
  assert.equal(out.length, 1);
  assert.match(out[0].caption,
    /^Photo: Indian National Congress \/ Wikimedia Commons \(CC BY-SA 3\.0\)$/);
  assert.ok(out[0].url.startsWith("https://upload.wikimedia.org/"));
});

test("Openverse: title/tag match and license filter", () => {
  const out = parseOpenverseResults({ results: [
    { title: "Indore Rajwada palace", url: "https://live.staticflickr.com/1/2.jpg",
      creator: "A Photographer", license: "by", license_version: "2.0",
      width: 1600, height: 1067, tags: [{ name: "indore" }] },
    { title: "Palace somewhere", url: "https://live.staticflickr.com/3/4.jpg",
      creator: "B", license: "by", license_version: "2.0",
      width: 1600, height: 1067, tags: [{ name: "palace" }] },
    { title: "Indore street", url: "https://live.staticflickr.com/5/6.jpg",
      creator: "C", license: "by-nc", license_version: "2.0",
      width: 1600, height: 1067, tags: [{ name: "indore" }] },
  ] }, "Indore");
  assert.equal(out.length, 1);
  assert.match(out[0].caption, /^Photo: A Photographer \/ Openverse \(CC BY 2\.0\)$/);
});

test("lookup: generic headline searches nothing, person headline matches", async () => {
  let calls = 0;
  const fetchImpl = async (url) => {
    calls += 1;
    const isCommons = String(url).includes("commons.wikimedia.org");
    return { ok: true, json: async () => isCommons ? commonsPayload : { results: [] } };
  };
  const generic = await findFreeImageCandidates(
    "Sensex Falls 400 Points, Gold Prices Rise", { fetchImpl });
  assert.deepEqual(generic.candidates, []);
  assert.equal(calls, 0, "no entity -> no search -> no photo");
  const person = await findFreeImageCandidates(
    "Rahul Gandhi Questions Government Over Trade Deal", { fetchImpl });
  assert.equal(person.entity, "Rahul Gandhi");
  assert.equal(person.candidates.length, 1);
});

import { imageIdentityKey, pickUniqueCandidate } from "./free-images.mjs";

test("unique photos: same file at any size is the same photo", () => {
  const a = "https://upload.wikimedia.org/wikipedia/commons/thumb/a/ab/Rahul_Gandhi.jpg/1200px-Rahul_Gandhi.jpg";
  const b = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Rahul_Gandhi.jpg?utm_source=x";
  assert.equal(imageIdentityKey(a), imageIdentityKey(b));
  const used = new Set([imageIdentityKey(a)]);
  const cands = [{ url: b }, { url: "https://upload.wikimedia.org/wikipedia/commons/c/cd/Other.jpg" }];
  assert.equal(pickUniqueCandidate(cands, used).url, cands[1].url);
  assert.equal(pickUniqueCandidate([{ url: b }], used), null); // repeat only -> no photo
});

test("entity extraction: return/expansion do not swallow the name", () => {
  assert.equal(extractEntities("Sheikh Hasina Return to Bangladesh in December")[0], "Sheikh Hasina");
  assert.equal(extractEntities("Air India Mumbai Expansion Plans")[0], "Air India");
});
