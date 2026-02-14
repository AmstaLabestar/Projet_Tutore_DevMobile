const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || "").replace(/\/+$/, "");

const getBaseUrl = (req) => {
  if (PUBLIC_BASE_URL) return PUBLIC_BASE_URL;

  const forwardedProtoHeader = req.headers["x-forwarded-proto"];
  const forwardedProto = Array.isArray(forwardedProtoHeader)
    ? forwardedProtoHeader[0]
    : forwardedProtoHeader;
  const protocol = (forwardedProto || req.protocol || "https").toString().split(",")[0].trim();

  return `${protocol}://${req.get("host")}`;
};

const toAbsoluteUrl = (req, value) => {
  if (!value || typeof value !== "string") return value;
  if (/^https?:\/\//i.test(value)) return value;

  const normalizedPath = value.replace(/\\/g, "/");
  const path = normalizedPath.startsWith("/") ? normalizedPath : `/${normalizedPath}`;
  return `${getBaseUrl(req)}${path}`;
};

module.exports = {
  getBaseUrl,
  toAbsoluteUrl
};
