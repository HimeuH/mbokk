import { ApiError, api, errorText, setApiExpired, setApiToken } from "@/lib/api";

const reply = (status: number, body: unknown) =>
  jest.fn().mockResolvedValue({ ok: status < 400, status, json: async () => body });
const t = (key: string) => key;

afterEach(() => {
  setApiToken(null);
  setApiExpired(null);
});

test("returns the data inside the envelope and sends the token", async () => {
  globalThis.fetch = reply(200, { success: true, data: [1] });
  setApiToken("abc");
  await expect(api("/trees")).resolves.toEqual([1]);
  expect(globalThis.fetch).toHaveBeenCalledWith(
    "https://api.test/api/trees",
    expect.objectContaining({ headers: expect.objectContaining({ Authorization: "Bearer abc" }) }),
  );
});

test("a refused session signs out, a wrong login does not", async () => {
  const expired = jest.fn();
  setApiExpired(expired);
  globalThis.fetch = reply(401, { success: false, message: "Non authentifié." });
  await expect(api("/auth/login", { method: "POST" })).rejects.toBeInstanceOf(ApiError);
  expect(expired).not.toHaveBeenCalled();
  setApiToken("old");
  await expect(api("/trees")).rejects.toBeInstanceOf(ApiError);
  expect(expired).toHaveBeenCalledTimes(1);
});

test("explains the problem in words", async () => {
  expect(errorText(new ApiError("Données invalides", 422, { pin: ["Code PIN incorrect."] }), t)).toBe("Code PIN incorrect.");
  expect(errorText(new ApiError("Server Error", 500), t)).toBe("failed");
  globalThis.fetch = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
  const error = await api("/trees").catch((e: unknown) => e);
  expect(errorText(error, t)).toBe("offline");
});
