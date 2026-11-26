// Business Rule: Payment gateway accepts transactions ONLY between 5:00 AM and 11:00 AM IST.

export const isPaymentWindowOpen = (overrideDate = null) => {
  const now = overrideDate || new Date();
  
  // Calculate IST time (UTC + 5 hours 30 minutes)
  const utcTime = now.getTime() + now.getTimezoneOffset() * 60000;
  const istOffset = 5.5 * 60 * 60000;
  const istDate = new Date(utcTime + istOffset);

  const hours = istDate.getHours();
  const minutes = istDate.getMinutes();

  // Permitted between 5:00 AM and 11:00 AM IST
  // From 05:00 to 11:00 (exact 11:00:00)
  if (hours >= 5 && hours < 11) {
    return {
      allowed: true,
      currentIST: istDate.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }),
    };
  } else if (hours === 11 && minutes === 0 && istDate.getSeconds() === 0) {
    return {
      allowed: true,
      currentIST: istDate.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }),
    };
  }

  return {
    allowed: false,
    currentIST: istDate.toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata" }),
    message: "Payments are currently unavailable. Transactions are accepted only between 5:00 AM and 11:00 AM IST.",
  };
};
