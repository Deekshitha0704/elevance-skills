// Device, OS, and Browser Detection Helper

export const parseUserAgent = (userAgentString = "", clientDeviceHint = "") => {
  const ua = userAgentString.toLowerCase();

  // Browser detection (check Edge before Chrome since Edge user agent contains Chrome)
  let browser = "Other";
  if (ua.includes("edg/") || ua.includes("edge")) {
    browser = "Microsoft Edge";
  } else if (ua.includes("chrome") || ua.includes("crios")) {
    browser = "Google Chrome";
  } else if (ua.includes("safari") && !ua.includes("chrome")) {
    browser = "Safari";
  } else if (ua.includes("firefox") || ua.includes("fxios")) {
    browser = "Firefox";
  } else if (ua.includes("opr/") || ua.includes("opera")) {
    browser = "Opera";
  }

  // OS detection
  let os = "Other";
  if (ua.includes("windows nt 10.0") || ua.includes("windows")) {
    os = "Windows";
  } else if (ua.includes("android")) {
    os = "Android";
  } else if (ua.includes("iphone") || ua.includes("ipad") || ua.includes("ipod")) {
    os = "iOS";
  } else if (ua.includes("mac os") || ua.includes("macintosh")) {
    os = "macOS";
  } else if (ua.includes("linux")) {
    os = "Linux";
  }

  // Device Type detection
  let deviceType = "Desktop";
  if (clientDeviceHint && ["Desktop", "Laptop", "Mobile"].includes(clientDeviceHint)) {
    deviceType = clientDeviceHint;
  } else if (
    ua.includes("mobile") ||
    ua.includes("android") ||
    ua.includes("iphone") ||
    ua.includes("ipod")
  ) {
    deviceType = "Mobile";
  } else if (ua.includes("tablet") || ua.includes("ipad")) {
    deviceType = "Mobile";
  } else {
    // If desktop/laptop, default to Desktop (or Laptop if battery/portable hint)
    deviceType = "Desktop";
  }

  return { browser, os, deviceType };
};

// Check if mobile login is currently allowed (Permitted only between 10:00 AM and 1:00 PM server time)
export const isMobileLoginPermitted = (date = new Date()) => {
  const hour = date.getHours(); // 0 - 23
  // 10:00 AM to 1:00 PM means hour 10, 11, 12 (up to 12:59:59)
  return hour >= 10 && hour < 13;
};
