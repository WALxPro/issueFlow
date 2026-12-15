import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import { apiRequest } from "@/lib/api-client";

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("API client", () => {
  it("returns successful JSON responses", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ user: { id: "user-1" } })
    );

    expect(await apiRequest("/api/auth/current-user"))
      .toEqual({ user: { id: "user-1" } });
  });

  it("sends JSON request bodies", async () => {
    fetchMock.mockResolvedValue(
      Response.json({ success: true })
    );

    await apiRequest("/api/auth/register", {
      method: "POST",
      body: { name: "Ali" },
    });

    expect(fetchMock).toHaveBeenCalledWith(
      "/api/auth/register",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "Ali" }),
        credentials: "same-origin",
      })
    );
  });

  it("preserves backend error information", async () => {
    fetchMock.mockResolvedValue(
      Response.json(
        {
          error: {
            code: "EMAIL_ALREADY_EXISTS",
            message: "Email already exists",
          },
        },
        { status: 409 }
      )
    );

    await expect(
      apiRequest("/api/auth/register")
    ).rejects.toMatchObject({
      status: 409,
      code: "EMAIL_ALREADY_EXISTS",
      message: "Email already exists",
    });
  });

  it("handles network failures", async () => {
    fetchMock.mockRejectedValue(
      new TypeError("Failed to fetch")
    );

    await expect(
      apiRequest("/api/auth/register")
    ).rejects.toMatchObject({
      code: "NETWORK_ERROR",
    });
  });

  it("handles empty successful responses", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 204 })
    );

    expect(await apiRequest("/api/auth/logout"))
      .toBeNull();
  });

  it("handles unexpected non-JSON responses", async () => {
    fetchMock.mockResolvedValue(
      new Response("Invalid response", { status: 502 })
    );

    await expect(
      apiRequest("/api/auth/register")
    ).rejects.toMatchObject({
      status: 502,
      code: "INVALID_RESPONSE",
    });
  });
});