import { describe, expect, it } from "vitest";
import { acaoDoErroDeEnvio } from "./erro-do-envio";

describe("acaoDoErroDeEnvio", () => {
  it("pede outra gravação quando o servidor recusa o áudio", () => {
    expect(acaoDoErroDeEnvio(400)).toBe("regravar");
    expect(acaoDoErroDeEnvio(413)).toBe("regravar");
    expect(acaoDoErroDeEnvio(415)).toBe("regravar");
  });

  it("reenvia o mesmo áudio quando a falha pode passar", () => {
    expect(acaoDoErroDeEnvio(undefined)).toBe("enviar");
    expect(acaoDoErroDeEnvio(429)).toBe("enviar");
    expect(acaoDoErroDeEnvio(500)).toBe("enviar");
    expect(acaoDoErroDeEnvio(503)).toBe("enviar");
  });
});
