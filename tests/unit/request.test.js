import { describe, it, expect } from "vitest";
import { z, ZodError } from "zod";

import { parseBody } from "@/server/http/request";

const schema = z.strictObject({
  title: z.string().min(1),
});

function createRequest(body) {
  return new Request("http://localhost:3000/api/issues", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body,
  });
}

describe("Request body parsing", () => {
  it("parses and validates a valid JSON body", async () => {
    const request = createRequest(
      JSON.stringify({ title: "Fix login" })
    );

    await expect(
      parseBody(request, schema)
    ).resolves.toEqual({
      title: "Fix login",
    });
  });

  it("rejects malformed JSON with status 400", async () => {
    const request = createRequest("{invalid-json");

    await expect(
      parseBody(request, schema)
    ).rejects.toMatchObject({
      status: 400,
      code: "BAD_REQUEST",
    });
  });

  it("rejects invalid request data", async () => {
    const request = createRequest(
      JSON.stringify({ title: "" })
    );

    await expect(
      parseBody(request, schema)
    ).rejects.toBeInstanceOf(ZodError);
  });
});