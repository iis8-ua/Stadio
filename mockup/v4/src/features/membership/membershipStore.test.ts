import { describe, expect, it } from "vitest";
import {
  addonForClass,
  addonForFacility,
  addonForSport,
  membershipLabel,
} from "./membershipConfig";
import {
  getClientMembership,
  hasMembershipAddon,
  setClientAddon,
  setMembershipAddons,
} from "./membershipStore";

describe("tipos de socio", () => {
  it("compone la etiqueta del tipo de socio con la base Stadio", () => {
    expect(membershipLabel([])).toBe("Stadio");
    expect(membershipLabel(["padel", "sct"])).toBe("Stadio + SCT + Pádel");
    expect(membershipLabel(["tennis", "padel", "sct"])).toBe("Stadio + SCT + Pádel + Tenis");
    expect(membershipLabel(["pt"])).toBe("Stadio + Personal Trainer (PT)");
  });

  it("asigna complementos a deportes, instalaciones y clases", () => {
    expect(addonForSport("padel")).toBe("padel");
    expect(addonForSport("tennis")).toBe("tennis");
    expect(addonForFacility("padel")).toBe("padel");
    expect(addonForFacility("tennis")).toBe("tennis");
    expect(addonForFacility("pool")).toBeNull();
    expect(addonForClass("CrossFit")).toBe("sct");
    expect(addonForClass("Hyrox")).toBe("sct");
    expect(addonForClass("Spinning")).toBeNull();
  });

  it("activa y desactiva complementos de un cliente", () => {
    const clientId = "test-membership-client";
    setMembershipAddons(clientId, []);
    expect(getClientMembership(clientId).addons).toEqual([]);

    setClientAddon(clientId, "padel", true);
    expect(hasMembershipAddon(clientId, "padel")).toBe(true);
    expect(getClientMembership(clientId).addons).toEqual(["padel"]);

    setClientAddon(clientId, "sct", true);
    setClientAddon(clientId, "padel", false);
    expect(getClientMembership(clientId).addons).toEqual(["sct"]);
  });

  it("normaliza duplicados y valores no válidos", () => {
    const clientId = "test-membership-normalize";
    setMembershipAddons(clientId, [
      "tennis",
      "tennis",
      "padel",
      "invalid" as never,
    ]);
    expect(getClientMembership(clientId).addons).toEqual(["padel", "tennis"]);
  });

  it("el cliente demo principal mantiene todos los accesos", () => {
    expect(getClientMembership("c1").addons).toEqual(["sct", "padel", "tennis"]);
  });

  it("los clientes con entrenador asignado tienen el complemento PT activo", () => {
    expect(getClientMembership("c2").addons).toContain("pt");
    expect(getClientMembership("c7").addons).toContain("pt");
  });
});
