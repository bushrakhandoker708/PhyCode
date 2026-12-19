import type { ConceptId } from "./equations.ts";

/** What has to be understood first. `href` is where PhyCode teaches or practises the idea. */
export interface Concept {
  id: ConceptId;
  name: string;
  about: string;
  needs: ConceptId[];
  href: string;
}

const c = (id: ConceptId, name: string, about: string, needs: ConceptId[], href: string): Concept => ({ id, name, about, needs, href });

export const CONCEPTS: Concept[] = [
  c("expressions", "Python expressions", "The order in which Python calculates.", [], "/practice/debug?model=gravity"),
  c("functions", "Python functions", "Inputs, names and return.", ["expressions"], "/practice/debug?model=momentum"),
  c("vectors", "Vectors", "Quantities with a direction.", [], "/experiment/momentum"),
  c("trigonometry", "Trigonometry", "Splitting a direction into two parts.", [], "/experiment/projectile"),
  c("evidence", "Testing a claim", "Which test can show that something is wrong.", [], "/experiment/claims/inverse-square"),
  c("velocity", "Velocity", "Change of position each second.", ["vectors"], "/experiment/velocity"),
  c("acceleration", "Acceleration", "Change of velocity each second.", ["velocity"], "/experiment/displacement"),
  c("newton", "Newton's laws", "How forces change motion.", ["acceleration"], "/experiment/second-law"),
  c("energy", "Kinetic energy", "Energy of motion.", ["velocity"], "/experiment/kinetic-energy"),
  c("momentum", "Momentum", "Mass in motion, with a direction.", ["velocity"], "/experiment/momentum"),
  c("projectiles", "Projectile motion", "Two motions at the same time.", ["acceleration", "trigonometry"], "/learn/mechanics/projectiles"),
  c("gravitation", "Gravitation", "The pull between masses.", ["newton", "expressions"], "/learn/gravitation/inverse-square"),
  c("orbits", "Orbits", "Falling round a planet.", ["gravitation"], "/experiment/orbital-speed"),
  c("density", "Density", "Mass in each cubic metre.", [], "/experiment/buoyancy"),
  c("pressure", "Pressure in a fluid", "Why depth matters.", ["density"], "/experiment/pressure"),
  c("buoyancy", "Buoyancy", "Why things float.", ["density", "pressure"], "/learn/fluids/buoyancy"),
];

export const conceptById = (id: ConceptId) => CONCEPTS.find((item) => item.id === id)!;
